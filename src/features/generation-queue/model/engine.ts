import type { Generation, GenType } from "@/entities/generation";

/**
 * A generation actively tracked by the queue: `status` and `progress` are
 * guaranteed present (the engine normalizes the seed / persisted data).
 */
export type QueueTask = Generation &
  Required<Pick<Generation, "status" | "progress">>;

/** No more than this many tasks may be IN_PROGRESS at once. */
export const MAX_CONCURRENT = 2;

/** Probability a running task fails somewhere mid-flight. */
export const FAILURE_RATE = 0.15;

/** localStorage key — mirrors the `era2-*` convention used elsewhere. */
export const STORAGE_KEY = "era2-generation-queue";

/** Human-readable failure reasons, picked at random when a task fails. */
export const FAILURE_MESSAGES = [
  "Недостаточно кредитов",
  "Превышено время ожидания",
  "Модель временно недоступна",
] as const;

/**
 * Per-type tick profile. `step` is the progress (%) added each tick.
 * video/audio use smaller steps so they "generate" noticeably longer than
 * text/image even though every type ticks on the same 400–700 ms cadence.
 */
const TICK_PROFILE: Record<GenType, { stepMin: number; stepMax: number }> = {
  text: { stepMin: 9, stepMax: 18 },
  image: { stepMin: 7, stepMax: 15 },
  video: { stepMin: 2, stepMax: 5 },
  audio: { stepMin: 3, stepMax: 6 },
};

const TICK_DELAY_MIN = 400;
const TICK_DELAY_MAX = 700;

const randBetween = (min: number, max: number) => min + Math.random() * (max - min);

/** Random delay until the next progress tick, in ms (~400–700). */
export function nextTickDelay(): number {
  return Math.round(randBetween(TICK_DELAY_MIN, TICK_DELAY_MAX));
}

/** Random progress increment for the given type. */
export function progressStep(type: GenType): number {
  const { stepMin, stepMax } = TICK_PROFILE[type];
  return randBetween(stepMin, stepMax);
}

/** Pick a random failure reason. */
export function randomFailureMessage(): string {
  return FAILURE_MESSAGES[Math.floor(Math.random() * FAILURE_MESSAGES.length)];
}

export interface RunPlan {
  /** Whether this run is destined to fail. */
  willFail: boolean;
  /** Progress (%) at which it flips to ERROR (only when willFail). */
  failAt: number;
  /** Reason shown on failure (only when willFail). */
  message: string;
}

/**
 * Decide a run's fate once, when it starts. ~15% of runs fail at a random
 * point between 20% and 90% progress.
 */
export function planRun(): RunPlan {
  const willFail = Math.random() < FAILURE_RATE;
  return {
    willFail,
    failAt: Math.round(randBetween(20, 90)),
    message: randomFailureMessage(),
  };
}

/**
 * FIFO pick: the oldest queued task by createdAt, or undefined if none.
 */
export function nextQueued(list: QueueTask[]): QueueTask | undefined {
  return list
    .filter((g) => g.status === "IN_QUEUE")
    .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0];
}

/** How many tasks are currently running. */
export function runningCount(list: QueueTask[]): number {
  return list.filter((g) => g.status === "IN_PROGRESS").length;
}

// ─── persistence ───

/** Load the persisted queue, reviving `createdAt` into Date. Null if absent. */
export function loadQueue(): QueueTask[] | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as (Omit<QueueTask, "createdAt"> & {
      createdAt: string;
    })[];
    return parsed.map((g) => ({ ...g, createdAt: new Date(g.createdAt) }));
  } catch {
    return null;
  }
}

/** Persist the queue to localStorage. */
export function saveQueue(list: QueueTask[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {
    /* quota / serialization errors are non-fatal for a mock engine */
  }
}
