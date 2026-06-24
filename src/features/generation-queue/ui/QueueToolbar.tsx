import React from 'react'
import { ArrowDownUp } from 'lucide-react'

import { Button } from '@/shared/ui/button'
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuRadioGroup,
	DropdownMenuRadioItem,
	DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

export type QueueFilter = 'ALL' | 'IN_QUEUE' | 'IN_PROGRESS' | 'FINISHED' | 'ERROR'
export type QueueSort = 'newest' | 'oldest'

const FILTERS: { value: QueueFilter; title: string }[] = [
	{ value: 'ALL', title: 'Все' },
	{ value: 'IN_QUEUE', title: 'В очереди' },
	{ value: 'IN_PROGRESS', title: 'Идёт' },
	{ value: 'FINISHED', title: 'Готово' },
	{ value: 'ERROR', title: 'Ошибка' },
]

const SORTS: { value: QueueSort; title: string }[] = [
	{ value: 'newest', title: 'Сначала новые' },
	{ value: 'oldest', title: 'Сначала старые' },
]

// paddingX-14px paddingY-8.5px, height auto so the custom padding wins over the size variant
const CONTROL_CLASS = 'h-auto px-[14px] py-[8.5px] text-sm'

interface QueueToolbarProps {
	filter?: QueueFilter
	sort?: QueueSort
	onFilterChange?: (filter: QueueFilter) => void
	onSortChange?: (sort: QueueSort) => void
}

function QueueToolbar({ filter, sort, onFilterChange, onSortChange }: QueueToolbarProps) {
	const [internalFilter, setInternalFilter] = React.useState<QueueFilter>('ALL')
	const [internalSort, setInternalSort] = React.useState<QueueSort>('newest')

	const activeFilter = filter ?? internalFilter
	const activeSort = sort ?? internalSort

	const handleFilter = (next: QueueFilter) => {
		setInternalFilter(next)
		onFilterChange?.(next)
	}

	const handleSort = (next: QueueSort) => {
		setInternalSort(next)
		onSortChange?.(next)
	}

	const activeSortTitle = SORTS.find((s) => s.value === activeSort)?.title

	return (
		<div className='flex w-full items-center gap-[8px] md:gap-[34px] overflow-auto'>
			<div className='flex items-center gap-[8px]'>
				{FILTERS.map(({ value, title }) => (
					<Button
						key={value}
						variant={activeFilter === value ? 'default' : 'outline'}
						className={CONTROL_CLASS}
						onClick={() => handleFilter(value)}
					>
						{title}
					</Button>
				))}
			</div>

			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant='outline' className={CONTROL_CLASS}>
						<ArrowDownUp />
						{activeSortTitle}
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align='end'>
					<DropdownMenuRadioGroup
						value={activeSort}
						onValueChange={(value) => handleSort(value as QueueSort)}
					>
						{SORTS.map(({ value, title }) => (
							<DropdownMenuRadioItem key={value} value={value}>
								{title}
							</DropdownMenuRadioItem>
						))}
					</DropdownMenuRadioGroup>
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	)
}

export default QueueToolbar
