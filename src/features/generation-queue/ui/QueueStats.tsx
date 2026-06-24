const STATUS_COLORS: Record<'FINISHED' | 'ERROR' | 'IN_PROGRESS' | 'IN_QUEUE', { color: string, title: string }> = {
	FINISHED: {
		color: '#34D399',
		title: 'Готово'
	},
	ERROR: {
		color: '#FF6B6B',
		title: 'Ошибка'
	},
	IN_PROGRESS: {
		color: '#E85420',
		title: 'Идёт'
	},
	IN_QUEUE: {
		color: '#8A7F78',
		title: 'В очереди'
	},
}

function QueueStatsCard({ counter, status }: { counter: number, status: 'FINISHED' | 'ERROR' | 'IN_PROGRESS' | 'IN_QUEUE' }) {
	return (
		<div className='w-[calc(50%-10px)] md:flex-1 px-[16px] py-[18px] border border-solid border-form-border rounded-[16px] bg-secondary' >
			<div className='flex items-center gap-[8px]'>
				<span
					className='inline-block w-[8px] h-[8px] rounded-full'
					style={{ backgroundColor: STATUS_COLORS[status].color }}
				/>
				<p>{STATUS_COLORS[status].title}</p>
			</div>

			<span className='text-[28px] font-bold'>{counter}</span>
		</div>
	)
}

interface QueueStatsProps {
	counts: Record<'FINISHED' | 'ERROR' | 'IN_PROGRESS' | 'IN_QUEUE', number>
}

function QueueStats({ counts }: QueueStatsProps) {
	return (
		<div className="flex flex-wrap justify-between gap-[12px]" >
			<QueueStatsCard counter={counts.IN_QUEUE} status='IN_QUEUE' />
			<QueueStatsCard counter={counts.IN_PROGRESS} status='IN_PROGRESS' />
			<QueueStatsCard counter={counts.FINISHED} status='FINISHED' />
			<QueueStatsCard counter={counts.ERROR} status='ERROR' />
		</div>
	)
}

export default QueueStats