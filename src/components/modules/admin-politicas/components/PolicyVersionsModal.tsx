'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
    LuCalendar,
    LuEye,
    LuFileText,
    LuHistory,
    LuLoaderCircle,
    LuPencil,
    LuRefreshCw,
    LuTrash2,
    LuUpload,
    LuUser,
    LuX,
} from 'react-icons/lu'
import { Policy, PolicyVersion } from '@/api/policies.api'
import {
    formatFileSize,
    formatPolicyDate,
    getFileNameFromPath,
    getSortedVersionsDesc,
    MAX_PDF_SIZE_MB,
    parseKeywords,
    validatePdfFile,
} from '../utils/policy.utils'
import { ConfirmDeleteModal } from './ConfirmDeleteModal'

interface PolicyVersionsModalProps {
    policyId: number
    initialPolicy: Policy
    onClose: () => void
    onFetchDetail: (id: number) => Promise<Policy | null>
    onUploadVersion: (
        id: number,
        file: File,
        manualVersion: string,
    ) => Promise<Policy | null>
    onDeleteVersion: (
        id: number,
        version: number,
    ) => Promise<{ success: boolean; policyDeleted: boolean }>
    onEditMetadata: (policy: Policy) => void
    onPreviewPdf: (policy: Policy, version: PolicyVersion) => void
    disableEscapeClose?: boolean
}

export const PolicyVersionsModal: React.FC<PolicyVersionsModalProps> = ({
    policyId,
    initialPolicy,
    onClose,
    onFetchDetail,
    onUploadVersion,
    onDeleteVersion,
    onEditMetadata,
    onPreviewPdf,
    disableEscapeClose = false,
}) => {
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    const [policy, setPolicy] = useState<Policy>(initialPolicy)
    const [loadingDetail, setLoadingDetail] = useState<boolean>(true)
    const [newVersionFile, setNewVersionFile] = useState<File | null>(null)
    const [manualVersion, setManualVersion] = useState<string>('')
    const [fileError, setFileError] = useState<string | null>(null)
    const [manualVersionError, setManualVersionError] = useState<string | null>(null)
    const [uploading, setUploading] = useState<boolean>(false)
    const [versionToDelete, setVersionToDelete] = useState<PolicyVersion | null>(null)
    const [deletingVersion, setDeletingVersion] = useState<boolean>(false)

    const loadDetail = useCallback(async () => {
        setLoadingDetail(true)
        try {
            const detail = await onFetchDetail(policyId)
            if (detail) {
                setPolicy(detail)
            }
        } finally {
            setLoadingDetail(false)
        }
    }, [policyId, onFetchDetail])

    useEffect(() => {
        loadDetail()
    }, [loadDetail])

    useEffect(() => {
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = previousOverflow
        }
    }, [])

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (
                e.key === 'Escape' &&
                !uploading &&
                !deletingVersion &&
                !versionToDelete &&
                !disableEscapeClose
            ) {
                onClose()
            }
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [uploading, deletingVersion, versionToDelete, disableEscapeClose, onClose])

    const sortedVersions = getSortedVersionsDesc(policy.paths)
    const maxVersion = sortedVersions[0]?.version ?? 0
    const trimmedManualVersion = manualVersion.trim()
    const keywords = parseKeywords(policy.keywords)

    const handleFileSelect = (selected: File | null) => {
        if (!selected) {
            setNewVersionFile(null)
            setFileError(null)
            return
        }

        const validationError = validatePdfFile(selected)
        if (validationError) {
            setNewVersionFile(null)
            setFileError(validationError)
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
            return
        }

        setNewVersionFile(selected)
        setFileError(null)
    }

    const handleUploadSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        const validationError = validatePdfFile(newVersionFile)
        const nextFileError =
            validationError || !newVersionFile
                ? (validationError ?? 'Debes seleccionar un archivo PDF.')
                : null
        const nextManualVersionError = !trimmedManualVersion
            ? 'La versión del documento es obligatoria.'
            : null

        setFileError(nextFileError)
        setManualVersionError(nextManualVersionError)

        if (nextFileError || nextManualVersionError || !newVersionFile) {
            return
        }

        setUploading(true)
        try {
            const updated = await onUploadVersion(
                policy.id,
                newVersionFile,
                trimmedManualVersion,
            )
            if (updated) {
                setNewVersionFile(null)
                setManualVersion('')
                setFileError(null)
                setManualVersionError(null)
                if (fileInputRef.current) {
                    fileInputRef.current.value = ''
                }
                await loadDetail()
            }
        } finally {
            setUploading(false)
        }
    }

    const handleConfirmDeleteVersion = async () => {
        if (!versionToDelete) return

        setDeletingVersion(true)
        try {
            const result = await onDeleteVersion(policy.id, versionToDelete.version)
            if (result.success) {
                setVersionToDelete(null)
                if (result.policyDeleted) {
                    onClose()
                } else {
                    await loadDetail()
                }
            }
        } finally {
            setDeletingVersion(false)
        }
    }

    const isOnlyVersion = sortedVersions.length === 1

    return (
        <>
            <div className='fixed inset-0 z-50 flex items-center justify-center p-4'>
                <button
                    type='button'
                    aria-label='Cerrar detalle de política'
                    disabled={uploading || deletingVersion}
                    onClick={onClose}
                    className='absolute inset-0 bg-black/55 backdrop-blur-xs w-full h-full border-0 cursor-default'
                />

                <div className='relative z-10 w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[92vh]'>
                    <div className='px-6 py-4 border-b border-gray-100 flex items-start justify-between gap-4 shrink-0'>
                        <div className='min-w-0'>
                            <div className='flex items-center gap-2.5 flex-wrap'>
                                <h2 className='text-lg font-bold text-gray-900 truncate'>
                                    {policy.name}
                                </h2>
                                <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200'>
                                    {policy.category}
                                </span>
                            </div>
                            <p className='text-xs text-gray-500 mt-1'>
                                Creada el {formatPolicyDate(policy.created_at)} por{' '}
                                <span className='font-medium text-gray-700'>
                                    {policy.created_by}
                                </span>{' '}
                                · Última modificación {formatPolicyDate(policy.modified_at)} por{' '}
                                <span className='font-medium text-gray-700'>
                                    {policy.modified_by}
                                </span>
                            </p>
                        </div>

                        <div className='flex items-center gap-1.5 shrink-0'>
                            <button
                                type='button'
                                onClick={loadDetail}
                                disabled={loadingDetail || uploading}
                                title='Recargar detalle y URLs firmadas'
                                aria-label='Recargar detalle'
                                className='p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer disabled:opacity-40'
                            >
                                <LuRefreshCw
                                    className={`w-4 h-4 ${loadingDetail ? 'animate-spin' : ''}`}
                                />
                            </button>
                            <button
                                type='button'
                                onClick={() => onEditMetadata(policy)}
                                disabled={uploading}
                                className='inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors cursor-pointer'
                            >
                                <LuPencil className='w-3.5 h-3.5' />
                                Editar metadatos
                            </button>
                            <button
                                type='button'
                                disabled={uploading || deletingVersion}
                                onClick={onClose}
                                aria-label='Cerrar'
                                className='p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer disabled:opacity-40'
                            >
                                <LuX className='w-5 h-5' />
                            </button>
                        </div>
                    </div>

                    <div className='px-6 py-5 space-y-6 overflow-y-auto flex-1'>
                        <div className='grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-gray-50 border border-gray-100'>
                            <div>
                                <p className='text-xs font-semibold text-gray-500 uppercase tracking-wide'>
                                    Descripción
                                </p>
                                <p className='text-sm text-gray-700 mt-1 leading-relaxed'>
                                    {policy.description || (
                                        <span className='italic text-gray-400'>
                                            Sin descripción registrada
                                        </span>
                                    )}
                                </p>
                            </div>
                            <div>
                                <p className='text-xs font-semibold text-gray-500 uppercase tracking-wide'>
                                    Palabras clave
                                </p>
                                {keywords.length > 0 ? (
                                    <div className='flex flex-wrap gap-1.5 mt-1.5'>
                                        {keywords.map((tag, idx) => (
                                            <span
                                                key={`${tag}-${idx}`}
                                                className='px-2 py-0.5 bg-white border border-gray-200 text-gray-700 rounded text-xs font-medium'
                                            >
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className='text-sm italic text-gray-400 mt-1'>
                                        Sin palabras clave
                                    </p>
                                )}
                            </div>
                        </div>

                        <form
                            onSubmit={handleUploadSubmit}
                            className='p-4 rounded-xl border border-blue-100 bg-blue-50/40 space-y-3'
                        >
                            <div className='flex items-center justify-between gap-2 flex-wrap'>
                                <div>
                                    <h3 className='text-sm font-bold text-gray-900 flex items-center gap-2'>
                                        <LuUpload className='w-4 h-4 text-blue-600' />
                                        Subir nueva versión
                                        {trimmedManualVersion
                                            ? ` (${trimmedManualVersion})`
                                            : ''}
                                    </h3>
                                    <p className='text-xs text-gray-500 mt-0.5'>
                                        Adjunta un archivo PDF (máximo {MAX_PDF_SIZE_MB} MB) para
                                        registrar una nueva versión en el historial.
                                    </p>
                                </div>
                            </div>

                            <input
                                ref={fileInputRef}
                                type='file'
                                accept='application/pdf,.pdf'
                                onChange={e => handleFileSelect(e.target.files?.[0] ?? null)}
                                className='hidden'
                                disabled={uploading}
                            />

                            <div className='flex flex-col sm:flex-row items-stretch sm:items-end gap-2.5'>
                                <div className='flex-1 min-w-0'>
                                    <span className='block text-xs font-semibold text-gray-700 mb-1'>
                                        Archivo PDF <span className='text-red-500'>*</span>
                                    </span>
                                    <div className='flex items-center gap-2'>
                                        <button
                                            type='button'
                                            disabled={uploading}
                                            onClick={() => fileInputRef.current?.click()}
                                            className={`flex-1 flex items-center gap-2.5 px-3.5 py-2.5 bg-white border rounded-lg text-left transition-colors cursor-pointer min-w-0 ${
                                                fileError
                                                    ? 'border-red-300 hover:border-red-400'
                                                    : 'border-gray-200 hover:border-blue-300'
                                            }`}
                                        >
                                            <LuFileText className='w-4 h-4 text-blue-600 shrink-0' />
                                            {newVersionFile ? (
                                                <span className='text-sm text-gray-800 font-medium truncate'>
                                                    {newVersionFile.name}{' '}
                                                    <span className='text-xs text-gray-400 font-normal'>
                                                        ({formatFileSize(newVersionFile.size)})
                                                    </span>
                                                </span>
                                            ) : (
                                                <span className='text-sm text-gray-400 truncate'>
                                                    Seleccionar archivo PDF...
                                                </span>
                                            )}
                                        </button>

                                        {newVersionFile && (
                                            <button
                                                type='button'
                                                disabled={uploading}
                                                onClick={() => {
                                                    setNewVersionFile(null)
                                                    setFileError(null)
                                                    if (fileInputRef.current) {
                                                        fileInputRef.current.value = ''
                                                    }
                                                }}
                                                aria-label='Limpiar archivo seleccionado'
                                                className='p-2.5 text-gray-400 hover:text-red-600 bg-white border border-gray-200 rounded-lg transition-colors cursor-pointer shrink-0'
                                            >
                                                <LuX className='w-4 h-4' />
                                            </button>
                                        )}
                                    </div>
                                </div>

                                <div className='sm:w-52 shrink-0'>
                                    <label
                                        htmlFor='policy-version-manual-version'
                                        className='block text-xs font-semibold text-gray-700 mb-1'
                                    >
                                        Versión del documento{' '}
                                        <span className='text-red-500'>*</span>
                                    </label>
                                    <input
                                        id='policy-version-manual-version'
                                        type='text'
                                        value={manualVersion}
                                        onChange={e => {
                                            setManualVersion(e.target.value)
                                            if (manualVersionError) setManualVersionError(null)
                                        }}
                                        placeholder='Ej. v1.0, 2026-01'
                                        disabled={uploading}
                                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 transition-all ${
                                            manualVersionError
                                                ? 'border-red-300 focus:ring-red-200 focus:border-red-500'
                                                : 'border-gray-200 focus:ring-blue-100 focus:border-blue-500'
                                        }`}
                                    />
                                </div>

                                <button
                                    type='submit'
                                    disabled={uploading || !newVersionFile}
                                    className='inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50 shrink-0'
                                >
                                    {uploading ? (
                                        <LuLoaderCircle className='w-4 h-4 animate-spin' />
                                    ) : (
                                        <LuUpload className='w-4 h-4' />
                                    )}
                                    {trimmedManualVersion
                                        ? `Subir Versión ${trimmedManualVersion}`
                                        : 'Subir versión'}
                                </button>
                            </div>

                            {(fileError || manualVersionError) && (
                                <div className='space-y-1'>
                                    {fileError && (
                                        <p className='text-xs text-red-600'>{fileError}</p>
                                    )}
                                    {manualVersionError && (
                                        <p className='text-xs text-red-600'>
                                            {manualVersionError}
                                        </p>
                                    )}
                                </div>
                            )}
                        </form>

                        <div className='space-y-3'>
                            <div className='flex items-center justify-between'>
                                <h3 className='text-sm font-bold text-gray-900 flex items-center gap-2'>
                                    <LuHistory className='w-4 h-4 text-gray-600' />
                                    Historial de versiones ({sortedVersions.length})
                                </h3>
                                {loadingDetail && (
                                    <span className='inline-flex items-center gap-1.5 text-xs text-gray-500'>
                                        <LuLoaderCircle className='w-3.5 h-3.5 animate-spin text-blue-600' />
                                        Actualizando...
                                    </span>
                                )}
                            </div>

                            {sortedVersions.length === 0 ? (
                                <div className='p-8 text-center rounded-xl border border-dashed border-gray-200 text-sm text-gray-500'>
                                    Esta política no tiene versiones registradas.
                                </div>
                            ) : (
                                <div className='divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden'>
                                    {sortedVersions.map(ver => {
                                        const isLatest = ver.version === maxVersion
                                        const fileName = getFileNameFromPath(ver.path)

                                        return (
                                            <div
                                                key={ver.version}
                                                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                                                    isLatest
                                                        ? 'bg-emerald-50/30 hover:bg-emerald-50/50'
                                                        : 'bg-white hover:bg-gray-50'
                                                }`}
                                            >
                                                <div className='flex items-start gap-3 min-w-0'>
                                                    <div className='min-w-0'>
                                                        <div className='flex items-center gap-2 flex-wrap'>
                                                            <p className='text-sm font-semibold text-gray-900 truncate'>
                                                                {fileName}
                                                            </p>
                                                            {ver.manual_version && (
                                                                <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold  ${
                                                            isLatest
                                                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                                                        }`}>
                                                                    {ver.manual_version}
                                                                </span>
                                                            )}
                                                            {isLatest && (
                                                                <span className='px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700'>
                                                                    Vigente
                                                                </span>
                                                            )}
                                                        </div>
                                                        <div className='flex items-center gap-3 mt-1 text-xs text-gray-500 flex-wrap'>
                                                            <span className='inline-flex items-center gap-1'>
                                                                <LuCalendar className='w-3.5 h-3.5 text-gray-400' />
                                                                {formatPolicyDate(ver.updated_at)}
                                                            </span>
                                                            <span className='inline-flex items-center gap-1'>
                                                                <LuUser className='w-3.5 h-3.5 text-gray-400' />
                                                                {ver.updated_by}
                                                            </span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className='flex items-center gap-2 shrink-0'>
                                                    <button
                                                        type='button'
                                                        onClick={() => onPreviewPdf(policy, ver)}
                                                        className='inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-600 hover:text-white rounded-lg transition-colors cursor-pointer'
                                                    >
                                                        <LuEye className='w-3.5 h-3.5' />
                                                        Ver PDF
                                                    </button>
                                                    <button
                                                        type='button'
                                                        onClick={() => setVersionToDelete(ver)}
                                                        className='inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-red-600 bg-red-50 hover:bg-red-600 hover:text-white rounded-lg transition-colors cursor-pointer'
                                                        title={`Eliminar versión v${ver.version}`}
                                                        aria-label={`Eliminar versión v${ver.version}`}
                                                    >
                                                        <LuTrash2 className='w-3.5 h-3.5' />
                                                    </button>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className='px-6 py-3.5 bg-gray-50 border-t border-gray-100 flex items-center justify-end shrink-0'>
                        <button
                            type='button'
                            disabled={uploading || deletingVersion}
                            onClick={onClose}
                            className='px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer disabled:opacity-50'
                        >
                            Cerrar
                        </button>
                    </div>
                </div>
            </div>

            {versionToDelete && (
                <ConfirmDeleteModal
                    title={`Eliminar versión v${versionToDelete.version}`}
                    description={`¿Estás seguro de que deseas eliminar la versión v${versionToDelete.version} de la política "${policy.name}"? Esta acción eliminará el archivo de S3 de forma permanente.`}
                    warningMessage={
                        isOnlyVersion
                            ? 'Esta es la única versión registrada de la política. Al eliminarla, también se eliminará la política completa del sistema.'
                            : undefined
                    }
                    confirmLabel={isOnlyVersion ? 'Eliminar política completa' : 'Eliminar versión'}
                    loading={deletingVersion}
                    onConfirm={handleConfirmDeleteVersion}
                    onCancel={() => setVersionToDelete(null)}
                />
            )}
        </>
    )
}
