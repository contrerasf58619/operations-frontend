'use client'

import React, { useMemo, useState } from 'react'
import {
    ColumnDef,
    flexRender,
    getCoreRowModel,
    getFilteredRowModel,
    getPaginationRowModel,
    getSortedRowModel,
    SortingState,
    useReactTable,
} from '@tanstack/react-table'
import {
    LuCircleAlert,
    LuEye,
    LuHistory,
    LuLoaderCircle,
    LuPencil,
    LuPlus,
    LuRefreshCw,
    LuSearch,
    LuTrash2,
    LuX,
} from 'react-icons/lu'
import { Policy, PolicyVersion } from '@/api/policies.api'
import { formatPolicyDate, getLatestVersion, parseKeywords } from '../utils/policy.utils'

interface AdminPoliciesTableProps {
    data: Policy[]
    loading: boolean
    error: string | null
    onRetry: () => void
    onCreate: () => void
    onViewLatestPdf: (policy: Policy, version: PolicyVersion) => void
    onManageVersions: (policy: Policy) => void
    onEditMetadata: (policy: Policy) => void
    onDeletePolicy: (policy: Policy) => void
}

export const AdminPoliciesTable: React.FC<AdminPoliciesTableProps> = ({
    data,
    loading,
    error,
    onRetry,
    onCreate,
    onViewLatestPdf,
    onManageVersions,
    onEditMetadata,
    onDeletePolicy,
}) => {
    const [sorting, setSorting] = useState<SortingState>([])
    const [globalFilter, setGlobalFilter] = useState('')
    const [selectedCategory, setSelectedCategory] = useState<string>('Todas')

    const categories = useMemo(() => {
        const cats = Array.from(new Set(data.map(item => item.category).filter(Boolean)))
        return ['Todas', ...cats.sort()]
    }, [data])

    const activeCategory = categories.includes(selectedCategory) ? selectedCategory : 'Todas'

    const filteredData = useMemo(() => {
        if (activeCategory === 'Todas') return data
        return data.filter(item => item.category === activeCategory)
    }, [data, activeCategory])

    const columns = useMemo<ColumnDef<Policy>[]>(
        () => [
            {
                accessorKey: 'name',
                header: 'Política',
                size: 260,
                cell: ({ row }) => {
                    const policy = row.original
                    const latest = getLatestVersion(policy.paths)
                    return (
                        <div className='flex items-center gap-2 py-1 min-w-0'>
                            <button
                                type='button'
                                onClick={() => onManageVersions(policy)}
                                className='font-semibold text-gray-900 text-sm leading-tight hover:text-blue-600 transition-colors cursor-pointer text-left truncate'
                                title='Ver detalle y versiones'
                            >
                                {policy.name}
                            </button>
                            {latest && (
                                <span
                                    className='px-1.5 py-0.5 rounded text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0'
                                    title={`Secuencia v${latest.version}`}
                                >
                                    {latest.manual_version
                                        ? `${latest.manual_version}`
                                        : `v${latest.version}`}
                                </span>
                            )}
                        </div>
                    )
                },
            },
            {
                accessorKey: 'category',
                header: 'Categoría',
                size: 180,
                cell: ({ getValue }) => {
                    const category = getValue<string>()
                    return (
                        <span className='inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200'>
                            {category}
                        </span>
                    )
                },
            },
            {
                accessorKey: 'description',
                header: 'Descripción',
                size: 260,
                cell: ({ getValue }) => {
                    const description = getValue<string | null>()
                    if (!description) {
                        return <span className='text-xs italic text-gray-400'>Sin descripción</span>
                    }
                    return (
                        <p className='text-sm text-gray-600 line-clamp-2 leading-relaxed'>
                            {description}
                        </p>
                    )
                },
            },
            {
                accessorKey: 'keywords',
                header: 'Palabras Clave',
                size: 210,
                cell: ({ getValue }) => {
                    const tags = parseKeywords(getValue<string | null>())
                    if (tags.length === 0) {
                        return <span className='text-xs italic text-gray-400'>—</span>
                    }
                    return (
                        <div className='flex flex-wrap gap-1 py-1'>
                            {tags.slice(0, 3).map((tag, idx) => (
                                <span
                                    key={`${tag}-${idx}`}
                                    className='px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs font-medium'
                                >
                                    {tag}
                                </span>
                            ))}
                            {tags.length > 3 && (
                                <span
                                    className='px-1.5 py-0.5 bg-gray-100 text-gray-500 rounded text-xs font-medium'
                                    title={tags.slice(3).join(', ')}
                                >
                                    +{tags.length - 3}
                                </span>
                            )}
                        </div>
                    )
                },
            },
            {
                id: 'versionsCount',
                accessorFn: row => row.paths?.length ?? 0,
                header: 'Versiones',
                size: 140,
                cell: ({ row }) => {
                    const policy = row.original
                    const count = policy.paths?.length ?? 0
                    return (
                        <button
                            type='button'
                            onClick={() => onManageVersions(policy)}
                            className='inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-gray-100 hover:bg-blue-50 text-gray-700 hover:text-blue-700 transition-colors cursor-pointer'
                            title='Administrar versiones'
                        >
                            <LuHistory className='w-3.5 h-3.5' />
                            {count} {count === 1 ? 'versión' : 'versiones'}
                        </button>
                    )
                },
            },
            {
                accessorKey: 'modified_at',
                header: 'Última modificación',
                size: 165,
                cell: ({ row }) => {
                    const policy = row.original
                    return (
                        <div className='text-xs text-gray-600 leading-snug'>
                            <p className='font-medium text-gray-800'>
                                {formatPolicyDate(policy.modified_at)}
                            </p>
                            <p className='text-gray-400'>Por: {policy.modified_by}</p>
                        </div>
                    )
                },
            },
            {
                id: 'actions',
                header: 'Acciones',
                enableSorting: false,
                size: 160,
                cell: ({ row }) => {
                    const policy = row.original
                    const latest = getLatestVersion(policy.paths)

                    return (
                        <div className='flex items-center gap-1.5'>
                            <button
                                type='button'
                                disabled={!latest}
                                onClick={() => latest && onViewLatestPdf(policy, latest)}
                                className='p-1.5 bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white rounded-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed'
                                title={
                                    latest
                                        ? `Ver PDF vigente (${
                                              latest.manual_version
                                                  ? `${latest.manual_version}`
                                                  : `v${latest.version}`
                                          })`
                                        : 'Sin archivo PDF'
                                }
                                aria-label={`Ver PDF de ${policy.name}`}
                            >
                                <LuEye className='w-4 h-4' />
                            </button>
                            <button
                                type='button'
                                onClick={() => onManageVersions(policy)}
                                className='p-1.5 bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white rounded-lg transition-colors cursor-pointer'
                                title='Gestionar versiones y detalle'
                                aria-label={`Gestionar versiones de ${policy.name}`}
                            >
                                <LuHistory className='w-4 h-4' />
                            </button>
                            <button
                                type='button'
                                onClick={() => onEditMetadata(policy)}
                                className='p-1.5 bg-amber-50 hover:bg-amber-600 text-amber-700 hover:text-white rounded-lg transition-colors cursor-pointer'
                                title='Editar metadatos'
                                aria-label={`Editar ${policy.name}`}
                            >
                                <LuPencil className='w-4 h-4' />
                            </button>
                            <button
                                type='button'
                                onClick={() => onDeletePolicy(policy)}
                                className='p-1.5 bg-red-50 hover:bg-red-600 text-red-600 hover:text-white rounded-lg transition-colors cursor-pointer'
                                title='Eliminar política completa'
                                aria-label={`Eliminar ${policy.name}`}
                            >
                                <LuTrash2 className='w-4 h-4' />
                            </button>
                        </div>
                    )
                },
            },
        ],
        [onViewLatestPdf, onManageVersions, onEditMetadata, onDeletePolicy],
    )

    const table = useReactTable({
        data: filteredData,
        columns,
        state: {
            sorting,
            globalFilter,
        },
        onSortingChange: setSorting,
        onGlobalFilterChange: setGlobalFilter,
        globalFilterFn: (row, columnId, filterValue) => {
            void columnId
            const term = String(filterValue ?? '')
                .toLowerCase()
                .trim()
            if (!term) return true
            const { name, category, description, keywords, paths } = row.original
            const latestManualVersion = getLatestVersion(paths)?.manual_version ?? ''
            return [name, category, description ?? '', keywords ?? '', latestManualVersion].some(
                field => field.toLowerCase().includes(term),
            )
        },
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
        getFilteredRowModel: getFilteredRowModel(),
        getPaginationRowModel: getPaginationRowModel(),
        initialState: {
            pagination: { pageSize: 10 },
        },
    })

    const renderBodyContent = () => {
        if (loading) {
            return (
                <tr>
                    <td
                        colSpan={columns.length}
                        className='px-6 py-14 text-center text-sm text-gray-500'
                    >
                        <div className='flex flex-col items-center gap-3'>
                            <LuLoaderCircle className='w-8 h-8 text-blue-600 animate-spin' />
                            <p className='font-medium text-gray-600'>Cargando políticas...</p>
                        </div>
                    </td>
                </tr>
            )
        }

        if (error) {
            return (
                <tr>
                    <td
                        colSpan={columns.length}
                        className='px-6 py-14 text-center text-sm text-gray-500'
                    >
                        <div className='flex flex-col items-center gap-3 max-w-md mx-auto'>
                            <div className='p-2.5 bg-red-100 text-red-600 rounded-full'>
                                <LuCircleAlert className='w-6 h-6' />
                            </div>
                            <p className='font-semibold text-gray-700'>
                                Error al cargar las políticas
                            </p>
                            <p className='text-gray-500 text-xs'>{error}</p>
                            <button
                                type='button'
                                onClick={onRetry}
                                className='mt-1 inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-xs font-medium transition-colors cursor-pointer'
                            >
                                <LuRefreshCw className='w-3.5 h-3.5' />
                                Reintentar
                            </button>
                        </div>
                    </td>
                </tr>
            )
        }

        if (table.getRowModel().rows.length > 0) {
            return table.getRowModel().rows.map(row => (
                <tr
                    key={row.id}
                    className='hover:bg-blue-50/40 transition-colors border-b border-gray-100'
                >
                    {row.getVisibleCells().map(cell => (
                        <td
                            key={cell.id}
                            className='px-4 py-3 text-sm text-gray-700 border border-gray-100 align-middle'
                        >
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                    ))}
                </tr>
            ))
        }

        const hasFilters = Boolean(globalFilter) || activeCategory !== 'Todas'

        return (
            <tr>
                <td
                    colSpan={columns.length}
                    className='px-6 py-14 text-center text-sm text-gray-500'
                >
                    <div className='flex flex-col items-center gap-2'>
                        <LuSearch className='w-8 h-8 text-gray-300' />
                        <p className='font-semibold text-gray-600'>No se encontraron políticas</p>
                        <p className='text-gray-400 text-xs'>
                            {hasFilters
                                ? 'Intenta con otros términos de búsqueda o selecciona otra categoría'
                                : 'Aún no hay políticas registradas. Crea la primera política para comenzar.'}
                        </p>
                        {hasFilters ? (
                            <button
                                type='button'
                                onClick={() => {
                                    setGlobalFilter('')
                                    setSelectedCategory('Todas')
                                }}
                                className='mt-2 px-3 py-1.5 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-xs font-medium cursor-pointer'
                            >
                                Limpiar filtros
                            </button>
                        ) : (
                            <button
                                type='button'
                                onClick={onCreate}
                                className='mt-2 inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-xs font-semibold cursor-pointer'
                            >
                                <LuPlus className='w-4 h-4' />
                                Nueva política
                            </button>
                        )}
                    </div>
                </td>
            </tr>
        )
    }

    return (
        <div className='bg-white'>
            <div className='flex flex-col lg:flex-row gap-4 items-stretch lg:items-end justify-between'>
                <div>
                    <h1 className='text-3xl font-bold text-gray-900'>
                        Administración de Políticas
                    </h1>
                    <p className='text-gray-500 text-sm mt-1'>
                        Crea, actualiza y gestiona las versiones de las políticas registradas en el
                        sistema
                    </p>
                </div>

                <div className='flex flex-col sm:flex-row items-stretch sm:items-center gap-3'>
                    <div className='relative flex-1 sm:w-80'>
                        <div className='absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none'>
                            <LuSearch className='w-4 h-4 text-gray-400' />
                        </div>
                        <input
                            type='text'
                            value={globalFilter ?? ''}
                            onChange={e => setGlobalFilter(e.target.value)}
                            placeholder='Buscar por nombre, categoría o palabras clave...'
                            className='w-full pl-10 pr-10 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all'
                        />
                        {globalFilter && (
                            <button
                                type='button'
                                onClick={() => setGlobalFilter('')}
                                aria-label='Limpiar búsqueda'
                                className='absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer'
                            >
                                <LuX className='w-4 h-4' />
                            </button>
                        )}
                    </div>

                    <button
                        type='button'
                        onClick={onCreate}
                        className='inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-colors cursor-pointer shadow-xs shrink-0'
                    >
                        <LuPlus className='w-4 h-4' />
                        Nueva política
                    </button>
                </div>
            </div>

            <div className='py-4 flex items-center gap-2 flex-wrap'>
                <div className='flex items-center gap-1.5 flex-wrap'>
                    {categories.map(category => (
                        <button
                            type='button'
                            key={category}
                            onClick={() => setSelectedCategory(category)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                                activeCategory === category
                                    ? 'bg-blue-600 text-white shadow-xs'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                            }`}
                        >
                            {category}
                        </button>
                    ))}
                </div>

                <div className='hidden sm:block h-6 w-px bg-gray-200 mx-1' />

                <div className='px-3 py-1.5 bg-gray-50 border border-gray-200 rounded-lg text-xs text-gray-600 font-medium flex items-center gap-1.5 whitespace-nowrap'>
                    <span className='text-gray-400'>Total:</span>
                    <span className='font-bold text-gray-900'>
                        {table.getFilteredRowModel().rows.length}
                    </span>
                </div>
            </div>

            <div className='overflow-x-auto'>
                <table className='w-full border-collapse'>
                    <thead>
                        {table.getHeaderGroups().map(headerGroup => (
                            <tr
                                key={headerGroup.id}
                                className='border-b border-gray-200 bg-gray-50/75'
                            >
                                {headerGroup.headers.map(header => {
                                    const canSort = header.column.getCanSort()
                                    return (
                                        <th
                                            key={header.id}
                                            className={`text-xs font-semibold text-gray-600 px-4 py-3 select-none transition-colors border border-gray-200 whitespace-nowrap text-left ${
                                                canSort ? 'cursor-pointer hover:bg-gray-100/75' : ''
                                            }`}
                                            style={{ minWidth: header.column.columnDef.size }}
                                            onClick={
                                                canSort
                                                    ? header.column.getToggleSortingHandler()
                                                    : undefined
                                            }
                                        >
                                            <div className='flex items-center gap-2'>
                                                {flexRender(
                                                    header.column.columnDef.header,
                                                    header.getContext(),
                                                )}
                                                {canSort && (
                                                    <span className='text-gray-400 font-bold'>
                                                        {{
                                                            asc: '↑',
                                                            desc: '↓',
                                                        }[header.column.getIsSorted() as string] ??
                                                            null}
                                                    </span>
                                                )}
                                            </div>
                                        </th>
                                    )
                                })}
                            </tr>
                        ))}
                    </thead>
                    <tbody className='divide-y divide-gray-100'>{renderBodyContent()}</tbody>
                </table>
            </div>

            {!loading && !error && table.getFilteredRowModel().rows.length > 0 && (
                <div className='flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-white'>
                    <div className='flex flex-1 justify-between sm:hidden'>
                        <button
                            type='button'
                            onClick={() => table.previousPage()}
                            disabled={!table.getCanPreviousPage()}
                            className='px-3 py-1 border border-gray-200 rounded text-sm disabled:opacity-50'
                        >
                            Anterior
                        </button>
                        <button
                            type='button'
                            onClick={() => table.nextPage()}
                            disabled={!table.getCanNextPage()}
                            className='px-3 py-1 border border-gray-200 rounded text-sm disabled:opacity-50'
                        >
                            Siguiente
                        </button>
                    </div>
                    <div className='hidden sm:flex flex-1 items-center justify-end gap-6 text-sm text-gray-500'>
                        <div className='flex items-center gap-2'>
                            <span>Filas por página:</span>
                            <select
                                value={table.getState().pagination.pageSize}
                                onChange={e => table.setPageSize(Number(e.target.value))}
                                className='border-none bg-transparent focus:outline-none focus:ring-0 text-gray-700 font-medium cursor-pointer'
                            >
                                {[10, 25, 50, 100].map(pageSize => (
                                    <option key={pageSize} value={pageSize}>
                                        {pageSize}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className='text-gray-700 font-medium'>
                            {table.getState().pagination.pageIndex *
                                table.getState().pagination.pageSize +
                                1}
                            -
                            {Math.min(
                                (table.getState().pagination.pageIndex + 1) *
                                    table.getState().pagination.pageSize,
                                table.getFilteredRowModel().rows.length,
                            )}{' '}
                            de {table.getFilteredRowModel().rows.length}
                        </div>

                        <div className='flex items-center gap-1.5'>
                            <button
                                type='button'
                                onClick={() => table.setPageIndex(0)}
                                disabled={!table.getCanPreviousPage()}
                                className='p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer'
                                title='Primera página'
                                aria-label='Primera página'
                            >
                                <svg
                                    className='w-4 h-4'
                                    fill='none'
                                    stroke='currentColor'
                                    viewBox='0 0 24 24'
                                >
                                    <path
                                        strokeLinecap='round'
                                        strokeLinejoin='round'
                                        strokeWidth='2'
                                        d='M11 19l-7-7 7-7m8 14l-7-7 7-7'
                                    />
                                </svg>
                            </button>
                            <button
                                type='button'
                                onClick={() => table.previousPage()}
                                disabled={!table.getCanPreviousPage()}
                                className='p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer'
                                title='Página anterior'
                                aria-label='Página anterior'
                            >
                                <svg
                                    className='w-4 h-4'
                                    fill='none'
                                    stroke='currentColor'
                                    viewBox='0 0 24 24'
                                >
                                    <path
                                        strokeLinecap='round'
                                        strokeLinejoin='round'
                                        strokeWidth='2'
                                        d='M15 19l-7-7 7-7'
                                    />
                                </svg>
                            </button>
                            <button
                                type='button'
                                onClick={() => table.nextPage()}
                                disabled={!table.getCanNextPage()}
                                className='p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer'
                                title='Página siguiente'
                                aria-label='Página siguiente'
                            >
                                <svg
                                    className='w-4 h-4'
                                    fill='none'
                                    stroke='currentColor'
                                    viewBox='0 0 24 24'
                                >
                                    <path
                                        strokeLinecap='round'
                                        strokeLinejoin='round'
                                        strokeWidth='2'
                                        d='M9 5l7 7-7 7'
                                    />
                                </svg>
                            </button>
                            <button
                                type='button'
                                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                                disabled={!table.getCanNextPage()}
                                className='p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer'
                                title='Última página'
                                aria-label='Última página'
                            >
                                <svg
                                    className='w-4 h-4'
                                    fill='none'
                                    stroke='currentColor'
                                    viewBox='0 0 24 24'
                                >
                                    <path
                                        strokeLinecap='round'
                                        strokeLinejoin='round'
                                        strokeWidth='2'
                                        d='M13 5l7 7-7 7M5 5l7 7-7 7'
                                    />
                                </svg>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
