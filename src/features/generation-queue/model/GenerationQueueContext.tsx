import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { MOCK_GENERATIONS, type GenStatus } from "@/entities/generation";
import type { QueueFilter, QueueSort } from "../ui/QueueToolbar";
import {
  loadQueue,
  MAX_CONCURRENT,
  nextQueued,
  nextTickDelay,
  planRun,
  progressStep,
  runningCount,
  saveQueue,
  type QueueTask,
  type RunPlan,
} from "./engine";

// ─── reducer ───

type Action =
  | { type: "PROMOTE"; id: string }
  | { type: "SET_PROGRESS"; id: string; progress: number }
  | { type: "FINISH"; id: string }
  | { type: "FAIL"; id: string; message: string }
  | { type: "CANCEL"; id: string }
  | { type: "RETRY"; id: string }
  | { type: "DELETE"; id: string }
  | { type: "CLEAR_FINISHED" };

function patch(
  list: QueueTask[],
  id: string,
  next: Partial<QueueTask>,
): QueueTask[] {
  return list.map((g) => (g.id === id ? { ...g, ...next } : g));
}

function reducer(state: QueueTask[], action: Action): QueueTask[] {
  switch (action.type) {
    case "PROMOTE":
      return patch(state, action.id, { status: "IN_PROGRESS" });
    case "SET_PROGRESS":
      return patch(state, action.id, { progress: action.progress });
    case "FINISH":
      return patch(state, action.id, { status: "FINISHED", progress: 100 });
    case "FAIL":
      return patch(state, action.id, {
        status: "ERROR",
        error: action.message,
      });
    case "CANCEL":
      return patch(state, action.id, { status: "CANCELED" });
    case "RETRY":
      // back of the FIFO queue: fresh createdAt, cleared progress/error
      return patch(state, action.id, {
        status: "IN_QUEUE",
        progress: 0,
        error: undefined,
        createdAt: new Date(),
      });
    case "DELETE":
      return state.filter((g) => g.id !== action.id);
    case "CLEAR_FINISHED":
      return state.filter((g) => g.status !== "FINISHED");
    default:
      return state;
  }
}

function seedQueue(): QueueTask[] {
  // clone (never mutate the shared mock) and guarantee status/progress
  return MOCK_GENERATIONS.map((g) => ({
    ...g,
    status: g.status ?? "IN_QUEUE",
    progress: g.progress ?? 0,
  }));
}

// ─── context ───

export type StatusCounts = Record<GenStatus, number>;

interface GenerationQueueValue {
  /** filtered + sorted for display */
  tasks: QueueTask[];
  /** counts per status across the whole queue (ignores filter) */
  counts: StatusCounts;
  filter: QueueFilter;
  sort: QueueSort;
  setFilter: (f: QueueFilter) => void;
  setSort: (s: QueueSort) => void;
  cancel: (id: string) => void;
  retry: (id: string) => void;
  remove: (id: string) => void;
  clearFinished: () => void;
}

const GenerationQueueContext = createContext<GenerationQueueValue | undefined>(
  undefined,
);

export function GenerationQueueProvider({ children }: { children: ReactNode }) {
  const [generations, dispatch] = useReducer(
    reducer,
    undefined,
    () => loadQueue() ?? seedQueue(),
  );

  const [filter, setFilter] = useState<QueueFilter>("ALL");
  const [sort, setSort] = useState<QueueSort>("newest");

  // active tick timers and the fate-plan for each running task
  const timers = useRef<Map<string, number>>(new Map());
  const plans = useRef<Map<string, RunPlan>>(new Map());

  const clearRun = useRef((id: string) => {
    const t = timers.current.get(id);
    if (t !== undefined) {
      window.clearTimeout(t);
      timers.current.delete(id);
    }
    plans.current.delete(id);
  }).current;

  // Start a self-contained tick loop for a running task. Progress lives in the
  // closure so the loop never reads stale reducer state; the reducer only
  // mirrors it for rendering + persistence.
  const startRun = useRef(
    (id: string, type: QueueTask["type"], from: number) => {
      const plan = planRun();
      plans.current.set(id, plan);
      let progress = from;

      const loop = () => {
        progress += progressStep(type);

        if (plan.willFail && progress >= plan.failAt) {
          clearRun(id);
          dispatch({ type: "FAIL", id, message: plan.message });
          return;
        }
        if (progress >= 100) {
          clearRun(id);
          dispatch({ type: "FINISH", id });
          return;
        }
        dispatch({ type: "SET_PROGRESS", id, progress });
        timers.current.set(id, window.setTimeout(loop, nextTickDelay()));
      };

      timers.current.set(id, window.setTimeout(loop, nextTickDelay()));
    },
  ).current;

  // Scheduler: keep running tasks ticking and fill free slots FIFO.
  useEffect(() => {
    // 1. ensure every running task (incl. ones restored from storage) ticks
    generations.forEach((g) => {
      if (g.status === "IN_PROGRESS" && !timers.current.has(g.id)) {
        startRun(g.id, g.type, g.progress);
      }
    });

    // 2. promote the next queued task while a slot is free (one per pass;
    //    each promote re-runs this effect until the queue is saturated)
    if (runningCount(generations) < MAX_CONCURRENT) {
      const next = nextQueued(generations);
      if (next) dispatch({ type: "PROMOTE", id: next.id });
    }
  }, [generations, startRun]);

  // Persist on every change.
  useEffect(() => {
    saveQueue(generations);
  }, [generations]);

  // Clean up every timer on unmount.
  useEffect(() => {
    const map = timers.current;
    return () => {
      map.forEach((t) => window.clearTimeout(t));
      map.clear();
    };
  }, []);

  const cancel = (id: string) => {
    clearRun(id); // stop immediately — no extra ticks
    dispatch({ type: "CANCEL", id });
  };
  const retry = (id: string) => {
    clearRun(id);
    dispatch({ type: "RETRY", id });
  };
  const remove = (id: string) => {
    clearRun(id);
    dispatch({ type: "DELETE", id });
  };
  const clearFinished = () => dispatch({ type: "CLEAR_FINISHED" });

  const counts = useMemo<StatusCounts>(() => {
    const base: StatusCounts = {
      IN_QUEUE: 0,
      IN_PROGRESS: 0,
      FINISHED: 0,
      ERROR: 0,
      CANCELED: 0,
    };
    for (const g of generations) base[g.status] += 1;
    return base;
  }, [generations]);

  const tasks = useMemo(() => {
    const filtered =
      filter === "ALL"
        ? generations
        : generations.filter((g) => g.status === filter);
    return [...filtered].sort((a, b) =>
      sort === "newest"
        ? b.createdAt.getTime() - a.createdAt.getTime()
        : a.createdAt.getTime() - b.createdAt.getTime(),
    );
  }, [generations, filter, sort]);

  const value: GenerationQueueValue = {
    tasks,
    counts,
    filter,
    sort,
    setFilter,
    setSort,
    cancel,
    retry,
    remove,
    clearFinished,
  };

  return (
    <GenerationQueueContext.Provider value={value}>
      {children}
    </GenerationQueueContext.Provider>
  );
}

export function useGenerationQueue() {
  const ctx = useContext(GenerationQueueContext);
  if (!ctx)
    throw new Error(
      "useGenerationQueue must be used within GenerationQueueProvider",
    );
  return ctx;
}
