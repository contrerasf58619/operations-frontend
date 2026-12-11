'use client'

import React, { useEffect, useRef, useState } from 'react'
import { LuFileText, LuLoaderCircle, LuUpload, LuX } from 'react-icons/lu'
import { CreatePolicyPayload, Policy, UpdatePolicyMetadataPayload } from '@/api/policies.api'
import {
    formatFileSize,
    MAX_PDF_SIZE_MB,
    parseKeywords,
    validatePdfFile,
} from '../utils/policy.utils'

interface PolicyFormModalProps {
    mode: 'create' | 'edit'
    initialPolicy?: Policy | null
    existingCategories: string[]
    onClose: () => void
    onCreate: (payload: CreatePolicyPayload) => Promise<Policy | null>
    onUpdate: (id: number, payload: UpdatePolicyMetadataPayload) => Promise<Policy | null>
}

interface FormErrors {
    name?: string
    category?: string
    file?: string
    manualVersion?: string
}

export const PolicyFormModal: React.FC<PolicyFormModalProps> = ({
    mode,
    initialPolicy,
    existingCategories,
    onClose,
    onCreate,
    onUpdate,
}) => {
    const isEdit = mode === 'edit' && Boolean(initialPolicy)
    const fileInputRef = useRef<HTMLInputElement | null>(null)

    const [name, setName] = useState(initialPolicy?.name ?? '')
    const [category, setCategory] = useState(initialPolicy?.category ?? '')
    const [description, setDescription] = useState(initialPolicy?.description ?? '')
    const [keywords, setKeywords] = useState(initialPolicy?.keywords ?? '')
    const [manualVersion, setManualVersion] = useState('')
    const [file, setFile] = useState<File | null>(null)
    const [errors, setErrors] = useState<FormErrors>({})
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        const previousOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
        return () => {
            document.body.style.overflow = previousOverflow
        }
    }, [])

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !submitting) onClose()
        }
        window.addEventListener('keydown', handleKeyDown)
        return () => window.removeEventListener('keydown', handleKeyDown)
    }, [submitting, onClose])

    const handleFileChange = (selectedFile: File | null) => {
        if (!selectedFile) {
            setFile(null)
            return
        }

        const validationError = validatePdfFile(selectedFile)
        if (validationError) {
            setFile(null)
            setErrors(prev => ({ ...prev, file: validationError }))
            if (fileInputRef.current) {
                fileInputRef.current.value = ''
            }
            return
        }

        setFile(selectedFile)
        setErrors(prev => ({ ...prev, file: undefined }))
    }

    const validateForm = (): boolean => {
        const nextErrors: FormErrors = {}

        if (!name.trim()) {
            nextErrors.name = 'El nombre de la política es obligatorio.'
        }

        if (!category.trim()) {
            nextErrors.category = 'La categoría es obligatoria.'
        }

        if (!isEdit) {
            const fileError = validatePdfFile(file)
            if (fileError) {
                nextErrors.file = fileError
            }

            if (!manualVersion.trim()) {
                nextErrors.manualVersion = 'La versión del documento es obligatoria.'
            }
        }

        setErrors(nextErrors)
        return Object.keys(nextErrors).length === 0
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!validateForm()) return

        setSubmitting(true)
        try {
            if (isEdit && initialPolicy) {
                const updated = await onUpdate(initialPolicy.id, {
                    name,
                    category,
                    description,
                    keywords,
                })
                if (updated) onClose()
            } else if (file) {
                const created = await onCreate({
                    name,
                    category,
                    description,
                    keywords,
                    manual_version: manualVersion.trim(),
                    file,
                })
                if (created) onClose()
            }
        } finally {
            setSubmitting(false)
        }
    }

    const keywordPreview = parseKeywords(keywords)

    return (
        <div className='fixed inset-0 z-[55] flex items-center justify-center p-4'>
            <button
                type='button'
                aria-label='Cerrar modal'
                disabled={submitting}
                onClick={onClose}
                className='absolute inset-0 bg-black/55 backdrop-blur-xs w-full h-full border-0 cursor-default'
            />

            <div className='relative z-10 w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[92vh]'>
                <div className='px-6 py-4 border-b border-gray-100 flex items-center justify-between gap-4 shrink-0'>
                    <div>
                        <h2 className='text-lg font-bold text-gray-900'>
                            {isEdit ? 'Editar metadatos de política' : 'Nueva política'}
                        </h2>
                        <p className='text-xs text-gray-500 mt-0.5'>
                            {isEdit
                                ? 'Actualiza la información general sin modificar las versiones ni el archivo PDF.'
                                : 'Completa los datos, indica la versión del documento y adjunta el archivo PDF inicial.'}
                        </p>
                    </div>
                    <button
                        type='button'
                        disabled={submitting}
                        onClick={onClose}
                        aria-label='Cerrar'
                        className='p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer disabled:opacity-40'
                    >
                        <LuX className='w-5 h-5' />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className='flex flex-col flex-1 overflow-hidden'>
                    <div className='px-6 py-5 space-y-4 overflow-y-auto'>
                        <div>
                            <label
                                htmlFor='policy-name'
                                className='block text-xs font-semibold text-gray-700 mb-1.5'
                            >
                                Nombre <span className='text-red-500'>*</span>
                            </label>
                            <input
                                id='policy-name'
                                type='text'
                                value={name}
                                onChange={e => {
                                    setName(e.target.value)
                                    if (errors.name)
                                        setErrors(prev => ({ ...prev, name: undefined }))
                                }}
                                placeholder='Ej. Política de Clasificación de la Información'
                                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 transition-all ${
                                    errors.name
                                        ? 'border-red-300 focus:ring-red-200 focus:border-red-500'
                                        : 'border-gray-200 focus:ring-blue-100 focus:border-blue-500'
                                }`}
                                disabled={submitting}
                            />
                            {errors.name && (
                                <p className='text-xs text-red-600 mt-1'>{errors.name}</p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor='policy-category'
                                className='block text-xs font-semibold text-gray-700 mb-1.5'
                            >
                                Categoría <span className='text-red-500'>*</span>
                            </label>
                            <input
                                id='policy-category'
                                type='text'
                                list='policy-categories-suggestions'
                                value={category}
                                onChange={e => {
                                    setCategory(e.target.value)
                                    if (errors.category)
                                        setErrors(prev => ({ ...prev, category: undefined }))
                                }}
                                placeholder='Ej. Seguridad, Recursos Humanos, Operaciones'
                                className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 transition-all ${
                                    errors.category
                                        ? 'border-red-300 focus:ring-red-200 focus:border-red-500'
                                        : 'border-gray-200 focus:ring-blue-100 focus:border-blue-500'
                                }`}
                                disabled={submitting}
                            />
                            <datalist id='policy-categories-suggestions'>
                                {existingCategories.map(cat => (
                                    <option key={cat} value={cat} />
                                ))}
                            </datalist>
                            {errors.category && (
                                <p className='text-xs text-red-600 mt-1'>{errors.category}</p>
                            )}
                        </div>

                        <div>
                            <label
                                htmlFor='policy-description'
                                className='block text-xs font-semibold text-gray-700 mb-1.5'
                            >
                                Descripción{' '}
                                <span className='text-gray-400 font-normal'>(opcional)</span>
                            </label>
                            <textarea
                                id='policy-description'
                                rows={3}
                                value={description}
                                onChange={e => setDescription(e.target.value)}
                                placeholder='Describe brevemente el objetivo o alcance de esta política...'
                                className='w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all resize-none'
                                disabled={submitting}
                            />
                        </div>

                        <div>
                            <label
                                htmlFor='policy-keywords'
                                className='block text-xs font-semibold text-gray-700 mb-1.5'
                            >
                                Palabras clave{' '}
                                <span className='text-gray-400 font-normal'>
                                    (opcional, separadas por comas)
                                </span>
                            </label>
                            <input
                                id='policy-keywords'
                                type='text'
                                value={keywords}
                                onChange={e => setKeywords(e.target.value)}
                                placeholder='Ej. seguridad, datos, cumplimiento, iso'
                                className='w-full px-3.5 py-2.5 text-sm rounded-lg border border-gray-200 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all'
                                disabled={submitting}
                            />
                            {keywordPreview.length > 0 && (
                                <div className='flex flex-wrap gap-1.5 mt-2'>
                                    {keywordPreview.map((tag, idx) => (
                                        <span
                                            key={`${tag}-${idx}`}
                                            className='px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs font-medium'
                                        >
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>

                        {!isEdit && (
                            <div className='grid grid-cols-1 sm:grid-cols-2 gap-4 items-start'>
                                <div>
                                    <label
                                        htmlFor='policy-pdf-file'
                                        className='block text-xs font-semibold text-gray-700 mb-1.5'
                                    >
                                        Archivo PDF <span className='text-red-500'>*</span>
                                    </label>

                                    <input
                                        ref={fileInputRef}
                                        id='policy-pdf-file'
                                        type='file'
                                        accept='application/pdf,.pdf'
                                        onChange={e =>
                                            handleFileChange(e.target.files?.[0] ?? null)
                                        }
                                        className='hidden'
                                        disabled={submitting}
                                    />

                                    {!file ? (
                                        <button
                                            type='button'
                                            onClick={() => fileInputRef.current?.click()}
                                            disabled={submitting}
                                            className={`w-full px-4 py-6 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer ${
                                                errors.file
                                                    ? 'border-red-300 bg-red-50/40 hover:bg-red-50/70'
                                                    : 'border-gray-200 bg-gray-50/60 hover:bg-blue-50/40 hover:border-blue-300'
                                            }`}
                                        >
                                            <div className='p-2.5 rounded-full bg-white shadow-xs border border-gray-100 text-blue-600'>
                                                <LuUpload className='w-5 h-5' />
                                            </div>
                                            <div className='text-center'>
                                                <p className='text-sm font-medium text-gray-700'>
                                                    Haz clic para seleccionar un archivo PDF
                                                </p>
                                                <p className='text-xs text-gray-400 mt-0.5'>
                                                    Solo formato .pdf · Máximo {MAX_PDF_SIZE_MB} MB
                                                </p>
                                            </div>
                                        </button>
                                    ) : (
                                        <div className='flex items-center justify-between gap-3 p-3.5 rounded-xl border border-blue-200 bg-blue-50/50'>
                                            <div className='flex items-center gap-3 min-w-0'>
                                                <div className='p-2 rounded-lg bg-blue-100 text-blue-700 shrink-0'>
                                                    <LuFileText className='w-5 h-5' />
                                                </div>
                                                <div className='min-w-0'>
                                                    <p className='text-sm font-semibold text-gray-900 truncate'>
                                                        {file.name}
                                                    </p>
                                                    <p className='text-xs text-gray-500'>
                                                        {formatFileSize(file.size)}
                                                        {manualVersion.trim()
                                                            ? ` · ${manualVersion.trim()}`
                                                            : ''}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                type='button'
                                                disabled={submitting}
                                                onClick={() => {
                                                    setFile(null)
                                                    if (fileInputRef.current) {
                                                        fileInputRef.current.value = ''
                                                    }
                                                }}
                                                aria-label='Quitar archivo seleccionado'
                                                className='p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer shrink-0'
                                            >
                                                <LuX className='w-4 h-4' />
                                            </button>
                                        </div>
                                    )}

                                    {errors.file && (
                                        <p className='text-xs text-red-600 mt-1'>{errors.file}</p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor='policy-manual-version'
                                        className='block text-xs font-semibold text-gray-700 mb-1.5'
                                    >
                                        Versión del documento{' '}
                                        <span className='text-red-500'>*</span>
                                    </label>
                                    <input
                                        id='policy-manual-version'
                                        type='text'
                                        value={manualVersion}
                                        onChange={e => {
                                            setManualVersion(e.target.value)
                                            if (errors.manualVersion)
                                                setErrors(prev => ({
                                                    ...prev,
                                                    manualVersion: undefined,
                                                }))
                                        }}
                                        placeholder='Ej. v1.0, 2026-01'
                                        className={`w-full px-3.5 py-2.5 text-sm rounded-lg border bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 transition-all ${
                                            errors.manualVersion
                                                ? 'border-red-300 focus:ring-red-200 focus:border-red-500'
                                                : 'border-gray-200 focus:ring-blue-100 focus:border-blue-500'
                                        }`}
                                        disabled={submitting}
                                    />
                                    {errors.manualVersion && (
                                        <p className='text-xs text-red-600 mt-1'>
                                            {errors.manualVersion}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className='px-6 py-4 bg-gray-50 border-t border-gray-100 flex items-center justify-end gap-2.5 shrink-0'>
                        <button
                            type='button'
                            disabled={submitting}
                            onClick={onClose}
                            className='px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors cursor-pointer disabled:opacity-50'
                        >
                            Cancelar
                        </button>
                        <button
                            type='submit'
                            disabled={submitting}
                            className='inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-60'
                        >
                            {submitting && <LuLoaderCircle className='w-4 h-4 animate-spin' />}
                            {isEdit ? 'Guardar cambios' : 'Crear política'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
