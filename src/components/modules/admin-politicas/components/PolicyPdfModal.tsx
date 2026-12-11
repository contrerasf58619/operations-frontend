'use client'

import React, { useEffect } from 'react'
import { LuArrowLeft, LuExternalLink, LuX } from 'react-icons/lu'
import { Policy, PolicyVersion } from '@/api/policies.api'
import { formatPolicyDate } from '../utils/policy.utils'

interface PolicyPdfModalProps {
    policy: Policy
    version: PolicyVersion
    onClose: () => void
}

export const PolicyPdfModal: React.FC<PolicyPdfModalProps> = ({ policy, version, onClose }) => {
    useEffect(() => {
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = previousOverflow
        }
    }, [])

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [onClose])

    return (
        <div
            className='fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4'
            style={{ animation: 'policyPdfFadeIn 0.2s ease-out' }}
        >
            <button
                type='button'
                aria-label='Cerrar visualizador'
                className='absolute inset-0 bg-black/60 backdrop-blur-sm w-full h-full border-0 cursor-default'
                onClick={onClose}
            />

            <div
                className='relative z-10 bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col w-full h-full max-w-[98vw] max-h-[96vh]'
                style={{ animation: 'policyPdfSlideUp 0.25s ease-out' }}
            >
                <div className='bg-gradient-to-r from-gray-900 to-gray-800 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4 shrink-0'>
                    <div className='flex items-center gap-3 sm:gap-4 min-w-0'>
                        <button
                            type='button'
                            onClick={onClose}
                            className='flex items-center gap-2 text-gray-300 hover:text-white transition-colors text-sm font-medium cursor-pointer shrink-0'
                        >
                            <LuArrowLeft className='w-4 h-4' />
                            <span className='hidden sm:inline'>Volver</span>
                        </button>
                        <div className='w-px h-6 bg-gray-600 shrink-0' />
                        <div className='min-w-0'>
                            <div className='flex items-center gap-2 flex-wrap'>
                                <h2 className='text-white font-bold text-sm sm:text-base truncate'>
                                    {policy.name}
                                </h2>
                                {version.manual_version && (
                                    <span className='inline-flex items-center px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'>
                                        {version.manual_version}
                                    </span>
                                )}
                            </div>
                            <span className='text-gray-400 text-xs block truncate'>
                                {policy.category} · Actualizado{' '}
                                {formatPolicyDate(version.updated_at)}
                            </span>
                        </div>
                    </div>

                    <div className='flex items-center gap-2 shrink-0'>
                        <a
                            href={version.signed_url}
                            target='_blank'
                            rel='noopener noreferrer'
                            className='inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-200 hover:text-white bg-gray-700/70 hover:bg-gray-700 rounded-lg transition-colors'
                            title='Abrir PDF en una nueva pestaña'
                        >
                            <LuExternalLink className='w-3.5 h-3.5' />
                            <span className='hidden sm:inline'>Abrir en pestaña</span>
                        </a>
                        <button
                            type='button'
                            onClick={onClose}
                            className='p-1.5 text-gray-400 hover:text-white hover:bg-gray-700 rounded-lg transition-all cursor-pointer'
                            title='Cerrar'
                            aria-label='Cerrar'
                        >
                            <LuX className='w-5 h-5' />
                        </button>
                    </div>
                </div>

                <div className='flex-1 bg-gray-100 relative overflow-hidden flex items-center justify-center'>
                    <iframe
                        src={`${version.signed_url}#toolbar=0&navpanes=0&scrollbar=0`}
                        title={`${policy.name} - ${
                            version.manual_version
                                ? `${version.manual_version}`
                                : `v${version.version}`
                        }`}
                        className='w-full h-full border-0'
                    />
                </div>
            </div>

            <style>{`
                @keyframes policyPdfFadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                @keyframes policyPdfSlideUp {
                    from { opacity: 0; transform: scale(0.97) translateY(10px); }
                    to { opacity: 1; transform: scale(1) translateY(0); }
                }
            `}</style>
        </div>
    )
}
