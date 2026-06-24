import {
	GenerationQueueProvider,
	QueueStats,
	QueueToolbar,
	TaskCard,
	TaskRow,
	useGenerationQueue,
} from '@/features/generation-queue'
import type { Generation, GenStatus } from '@/entities/generation'

import { Button } from '@/shared/ui/button'

// rough mid-point progress step per type, for ETA estimates only
const AVG_STEP: Record<Generation['type'], number> = {
	text: 13.5,
	image: 11,
	video: 1.5,
	audio: 2.5,
}
const AVG_TICK_SEC = 0.55

function estimateEta(type: Generation['type'], progress: number): string {
	const remainingTicks = Math.max(0, (100 - progress) / AVG_STEP[type])
	const seconds = Math.round(remainingTicks * AVG_TICK_SEC)
	if (seconds <= 1) return 'почти готово'
	if (seconds < 60) return `${seconds} сек`
	return `${Math.round(seconds / 60)} мин`
}

function QueueBody() {
	const { tasks, counts, filter, sort, setFilter, setSort, cancel, retry, remove, clearFinished } =
		useGenerationQueue()

	// FIFO position among the queued tasks currently in view (1-based)
	const queuePositions = new Map<string, number>()
	tasks
		.filter((t) => t.status === 'IN_QUEUE')
		.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
		.forEach((t, i) => queuePositions.set(t.id, i + 1))

	// pin active tasks to the top: running first, then queued, then the rest;
	// within every group, sort newest → oldest by createdAt
	const STATUS_ORDER: Record<GenStatus, number> = {
		IN_PROGRESS: 0,
		IN_QUEUE: 1,
		ERROR: 2,
		FINISHED: 2,
		CANCELED: 2,
	}
	const orderedTasks = [...tasks].sort(
		(a, b) =>
			STATUS_ORDER[a.status] - STATUS_ORDER[b.status] ||
			b.createdAt.getTime() - a.createdAt.getTime(),
	)

	const isMobile = window.innerWidth <= 460

	return (
		<div className='py-[24px] px-[16px] md:py-[40px] md:px-[32px] lg:px-[160px] flex flex-col gap-[24px]'>
			{/* title block */}
			<div className='flex justify-between items-center'>
				<div>
					<h2 className='text-[30px]'>Очередь генераций</h2>
					<p className='text-[15px] text-muted-foreground'>Все ваши задачи в реальном времени</p>
				</div>

				{!isMobile && <Button variant='outline' onClick={clearFinished} disabled={counts.FINISHED === 0}>
					Очистить готовые
				</Button>}
			</div>

			<QueueStats counts={counts} />

			<QueueToolbar filter={filter} sort={sort} onFilterChange={setFilter} onSortChange={setSort} />

			<div className='flex flex-col gap-[12px]'>
				{tasks.length === 0 && (
					<p className='py-[40px] text-center text-[15px] text-muted-foreground'>
						Здесь пока пусто
					</p>
				)}

				{orderedTasks.map((task) => {
					const Item = isMobile ? TaskCard : TaskRow
					return (
						<Item
							key={task.id}
							id={task.id}
							type={task.type}
							prompt={task.prompt}
							modelName={task.modelName}
							status={task.status}
							progress={Math.round(task.progress)}
							credits={task.credits}
							duration={task.duration ?? ''}
							eta={
								task.status === 'IN_PROGRESS'
									? estimateEta(task.type, task.progress)
									: undefined
							}
							queuePosition={queuePositions.get(task.id)}
							errorMessage={task.error}
							gradient={task.gradient}
							onCancel={cancel}
							onRetry={retry}
							onDelete={remove}
						/>
					)
				})}
			</div>
		</div>
	)
}

function GenerationQueue() {
	return (
		<GenerationQueueProvider>
			<QueueBody />
		</GenerationQueueProvider>
	)
}

export default GenerationQueue
