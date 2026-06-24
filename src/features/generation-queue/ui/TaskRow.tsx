import React from 'react'
import {
	AudioLines,
	Download,
	FileText,
	Flame,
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

export type TaskStatus = 'IN_QUEUE' | 'IN_PROGRESS' | 'FINISHED' | 'ERROR' | 'CANCELED'
export type TaskType = 'text' | 'image' | 'video' | 'audio'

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

export interface TaskRowProps {
	id?: string
	type?: TaskType
	prompt?: string
	modelName?: string
	status?: TaskStatus
	/** 0–100, used when status is IN_PROGRESS */
	progress?: number
	credits?: number
	/** human-readable estimate, e.g. "2 мин" — shown while IN_PROGRESS */
	eta?: string
	/** clip length, e.g. "5 сек" — shown when finished */
	duration?: string
	/** 1-based position, shown while IN_QUEUE */
	queuePosition?: number
	/** shown when status is ERROR */
	errorMessage?: string
	/** CSS background for the image/video placeholder preview */
	gradient?: string
	onCancel?: (id: string) => void
	onRetry?: (id: string) => void
	onDownload?: (id: string) => void
	onDelete?: (id: string) => void
}

// Default sample mirrors the reference design (running video clip).
function TaskRow({
	id = 'sample',
	type = 'video',
	prompt = 'Дрон-облёт горного озера на рассвете, 5 сек',
	modelName = 'Kling 3.0',
	status = 'IN_PROGRESS',
	progress = 28,
	credits = 150,
	eta = '2 мин',
	duration = '5 сек',
	queuePosition,
	errorMessage = 'Не удалось обработать запрос. Попробуйте ещё раз.',
	gradient = 'radial-gradient(110% 80% at 50% 110%, rgba(255,122,61,0.6) 0%, rgba(80,30,20,0.75) 50%, #0e0b0a 100%)',
	onCancel,
	onRetry,
	onDownload,
	onDelete,
}: TaskRowProps) {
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
		<div className='flex items-center gap-[16px] rounded-[16px] border border-solid border-form-border bg-secondary p-[16px]'>
			{/* preview / type icon */}
			<div
				className='flex h-[52px] w-[52px] shrink-0 items-center justify-center overflow-hidden rounded-[12px] bg-muted'
				style={isVisualPlaceholder ? { background: gradient } : undefined}
			>
				<TypeIcon className='size-5 text-white/90' />
			</div>

			{/* main column */}
			<div className='flex min-w-0 flex-1 flex-col gap-[6px]'>
				<p className='truncate text-[15px] font-medium'>{prompt}</p>

				<div className='flex items-center gap-[8px] text-[12px] text-muted-foreground'>
					<span className='inline-flex items-center gap-[4px] rounded-full border border-solid border-form-border px-[8px] py-[2px]'>
						<Flame className='size-3 text-primary' />
						<span className='text-foreground'>{modelName}</span>
					</span>
					<span className='truncate'>{meta.join(' · ')}</span>
				</div>

				{status === 'IN_PROGRESS' && (
					<Progress value={progress} className='mt-[2px] h-[6px]' />
				)}

				{status === 'ERROR' && errorMessage && (
					<p className='text-[12px] text-destructive'>{errorMessage}</p>
				)}
			</div>

			{/* status + actions */}
			<div className='flex shrink-0 items-center gap-[8px]'>
				{status === 'IN_PROGRESS' && (
					<span className='text-[12px] tabular-nums text-muted-foreground'>{progress}%</span>
				)}

				<span
					className='rounded-full px-[10px] py-[3px] text-[12px] font-medium'
					style={{ backgroundColor: `${statusConfig.color}26`, color: statusConfig.color }}
				>
					{statusConfig.title}
				</span>

				{(status === 'IN_PROGRESS' || status === 'IN_QUEUE') && (
					<Button
						variant='ghost'
						size='icon'
						className='size-8'
						aria-label='Отмена'
						title='Отмена'
						onClick={() => onCancel?.(id)}
					>
						<X />
					</Button>
				)}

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

				<DropdownMenu>
					<DropdownMenuTrigger asChild>
						<Button variant='ghost' size='icon' className='size-8' aria-label='Ещё'>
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
	)
}

export default TaskRow
