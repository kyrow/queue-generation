import React from 'react'
import {
	AudioLines,
	Download,
	FileText,
	Image as ImageIcon,
	MoreHorizontal,
	Play,
	RotateCcw,
	Trash2,
	X,
} from 'lucide-react'

import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Progress } from '@/shared/ui/progress'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

import type { TaskRowProps, TaskStatus, TaskType } from './TaskRow'

const STATUS_CONFIG: Record<TaskStatus, { title: string; color: string }> = {
	IN_QUEUE: { title: 'В очереди', color: '#8A7F78' },
	IN_PROGRESS: { title: 'Идёт', color: '#E85420' },
	FINISHED: { title: 'Готово', color: '#34D399' },
	ERROR: { title: 'Ошибка', color: '#FF6B6B' },
	CANCELED: { title: 'Отменено', color: '#8A7F78' },
}

const TYPE_ICON: Record<TaskType, React.ComponentType<{ className?: string }>> = {
	text: FileText,
	image: ImageIcon,
	video: Play,
	audio: AudioLines,
}

export type TaskCardProps = TaskRowProps

// Mobile-friendly card variant of TaskRow.
function TaskCard({
	id = 'sample',
	type = 'image',
	prompt = 'Неоновый киберпанк-город под дождём',
	modelName = 'Midjourney v6',
	status = 'IN_PROGRESS',
	progress = 64,
	credits = 80,
	eta = '30 сек',
	duration = '5 сек',
	queuePosition,
	errorMessage = 'Не удалось обработать запрос. Попробуйте ещё раз.',
	gradient = 'radial-gradient(110% 80% at 50% 110%, rgba(255,122,61,0.6) 0%, rgba(80,30,20,0.75) 50%, #0e0b0a 100%)',
	onCancel,
	onRetry,
	onDownload,
	onDelete,
}: TaskCardProps) {
	const statusConfig = STATUS_CONFIG[status]
	const TypeIcon = TYPE_ICON[type]
	const isVisualPlaceholder = type === 'image' || type === 'video'

	// meta parts after the model pill, joined with a middot
	const meta: string[] = []
	if (status === 'IN_QUEUE' && queuePosition) meta.push(`№${queuePosition} в очереди`)
	if (status === 'IN_PROGRESS' && eta) meta.push(`≈ ${eta}`)
	if (status !== 'IN_PROGRESS' && status !== 'IN_QUEUE' && duration) meta.push(duration)
	meta.push(`${credits} ст`)

	return (
		<div className='flex flex-col gap-[14px] rounded-[16px] border border-solid border-form-border bg-secondary p-[16px]'>
			{/* header: preview + title */}
			<div className='flex items-start gap-[12px]'>
				<div
					className='flex h-[44px] w-[44px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-muted'
					style={isVisualPlaceholder ? { background: gradient } : undefined}
				>
					<TypeIcon className='size-5 text-white/90' />
				</div>

				<p className='min-w-0 flex-1 text-[16px] font-medium leading-snug line-clamp-2'>{prompt}</p>
			</div>

			{/* meta row */}
			<div className='flex flex-wrap items-center gap-x-[8px] gap-y-[4px] text-[13px] text-muted-foreground'>
				<span className='inline-flex items-center gap-[6px]'>
					<span className='size-[7px] rounded-full' style={{ backgroundColor: statusConfig.color }} />
					<span className='text-foreground'>{modelName}</span>
				</span>
				<span>{meta.join(' · ')}</span>
			</div>

			{status === 'IN_PROGRESS' && <Progress value={progress} className='h-[6px]' />}

			{status === 'ERROR' && errorMessage && (
				<p className='text-[13px] text-destructive'>{errorMessage}</p>
			)}

			{/* footer: status + actions */}
			<div className='flex items-center justify-between gap-[8px]'>
				<div className='flex min-w-0 items-center gap-[10px]'>
					<span
						className='rounded-[8px] px-[10px] py-[4px] text-[13px] font-medium'
						style={{ backgroundColor: `${statusConfig.color}26`, color: statusConfig.color }}
					>
						{statusConfig.title}
					</span>

					{status === 'IN_PROGRESS' && (
						<span
							className='text-[15px] font-medium tabular-nums'
							style={{ color: statusConfig.color }}
						>
							{progress}%
						</span>
					)}
				</div>

				<div className='flex shrink-0 items-center gap-[8px]'>
					{(status === 'ERROR' || status === 'CANCELED') && (
						<Button variant='outline' size='sm' onClick={() => onRetry?.(id)}>
							<RotateCcw />
							Повторить
						</Button>
					)}

					{status === 'FINISHED' && (
						<Button variant='outline' size='sm' onClick={() => onDownload?.(id)}>
							<Download />
							Скачать
						</Button>
					)}

					{(status === 'IN_PROGRESS' || status === 'IN_QUEUE') && (
						<Button
							variant='outline'
							size='icon'
							className='size-9 rounded-[10px]'
							aria-label='Отмена'
							title='Отмена'
							onClick={() => onCancel?.(id)}
						>
							<X />
						</Button>
					)}

					<DropdownMenu>
						<DropdownMenuTrigger asChild>
							<Button
								variant='outline'
								size='icon'
								className='size-9 rounded-[10px]'
								aria-label='Ещё'
							>
								<MoreHorizontal />
							</Button>
						</DropdownMenuTrigger>
						<DropdownMenuContent align='end'>
							<DropdownMenuItem
								className={cn('text-destructive focus:text-destructive')}
								onSelect={() => onDelete?.(id)}
							>
								<Trash2 />
								Удалить
							</DropdownMenuItem>
						</DropdownMenuContent>
					</DropdownMenu>
				</div>
			</div>
		</div>
	)
}

export default TaskCard
