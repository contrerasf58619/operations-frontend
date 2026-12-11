'use client'

import React, { useEffect } from 'react'
import { LuLoaderCircle, LuTriangleAlert, LuX } from 'react-icons/lu'

interface ConfirmDeleteModalProps {
    title: string
    description: string
    warningMessage?: string
    confirmLabel?: string
    loading?: boolean
    onConfirm: () => Promise<void> | void
    onCancel: () => void
}

export const ConfirmDeleteModal: React.FC<ConfirmDeleteModalProps> = ({
    title,
    description,
    warningMessage,
    confirmLabel = 'Eliminar',
    loading = false,
    onConfirm,
    onCancel,
}) => {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !loading) onCancel()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [loading, onCancel])

    return (
        <div className='fixed inset-0 z-[70] flex items-center justify-center p-4'>
            <button
                type='button'
                aria-label='Cerrar diálogo de confirmación'
                disabled={loading}
                onClick={onCancel}
                className='absolute inset-0 bg-black/55 backdrop-blur-xs w-full h-full border-0 cursor-default'
            />

            <div className='relative z-10 w-full max-w-md bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden'>
                <div className='px-6 pt-6 pb-4 flex items-start justify-between gap-4'>
                    <div className='flex items-start gap-3'>
                        <div className='p-2.5 rounded-xl bg-red-50 text-red-600 shrink-0'>
                            <LuTriangleAlert className='w-5 h-5' />
                        </div>
                        <div>
                            <h3 className='text-base font-bold text-gray-900'>{title}</h3>
                            <p className='text-sm text-gray-600 mt-1 leading-relaxed'>
                                {description}
                            </p>
                        </div>
                    </div>
                    <button
                        type='button'
                        disabled={loading}
                        onClick={onCancel}
                        aria-label='Cerrar'
                        className='p-1 text-gray-400 hover:text-gray-600 rounded-lg transition-colors cursor-pointer disabled:opacity-40'
                    >
                        <LuX className='w-4 h-4' />
                    </button>
                </div>

                {warningMessage && (
                    <div className='mx-6 mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 leading-relaxed'>
                        <span className='font-semibold'>Advertencia:</span> {warningMessage}
                    </div>
                )}

                <div className='px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2.5'>
                    <button
                        type='button'
                        disabled={loading}
                        onClick={onCancel}
                        className='px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer disabled:opacity-50'
                    >
                        Cancelar
                    </button>
                    <button
                        type='button'
                        disabled={loading}
                        onClick={onConfirm}
                        className='inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60'
                    >
                        {loading && <LuLoaderCircle className='w-4 h-4 animate-spin' />}
                        {confirmLabel}
                    </button>
                </div>
            </div>
        </div>
    )
}
