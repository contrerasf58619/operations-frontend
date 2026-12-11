import axios from 'axios'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import { PolicyVersion } from '@/api/policies.api'

dayjs.extend(utc)

export const MAX_PDF_SIZE_MB = 5
export const MAX_PDF_SIZE_BYTES = MAX_PDF_SIZE_MB * 1024 * 1024

export const validatePdfFile = (file: File | null): string | null => {
    if (!file) {
        return 'Debes seleccionar un archivo PDF.'
    }

    const isPdfMime = file.type === 'application/pdf'
    const isPdfExtension = file.name.toLowerCase().endsWith('.pdf')

    if (!isPdfMime && !isPdfExtension) {
        return 'Solo se permiten archivos en formato PDF (.pdf).'
    }

    if (file.size > MAX_PDF_SIZE_BYTES) {
        return `El archivo supera el tamaño máximo permitido de ${MAX_PDF_SIZE_MB} MB.`
    }

    return null
}

export const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export const getSortedVersionsDesc = (paths: PolicyVersion[] = []): PolicyVersion[] => {
    return [...paths].sort((a, b) => b.version - a.version)
}

export const getLatestVersion = (paths: PolicyVersion[] = []): PolicyVersion | null => {
    const sorted = getSortedVersionsDesc(paths)
    return sorted[0] ?? null
}

export const getFileNameFromPath = (path: string): string => {
    const segments = path.split('/')
    return segments[segments.length - 1] || path
}

export const formatPolicyDate = (dateStr?: string | null): string => {
    if (!dateStr) return '—'
    const parsed = dayjs.utc(dateStr)
    return parsed.isValid() ? parsed.local().format('DD/MM/YYYY HH:mm') : dateStr
}

export const parseKeywords = (keywords?: string | null): string[] => {
    if (!keywords) return []
    return keywords
        .split(',')
        .map(tag => tag.trim())
        .filter(Boolean)
}

export const extractErrorMessage = (err: unknown, fallback: string): string => {
    if (axios.isAxiosError(err)) {
        const responseMessage = err.response?.data?.message
        if (Array.isArray(responseMessage)) {
            return responseMessage.join(', ')
        }
        if (typeof responseMessage === 'string' && responseMessage.trim()) {
            return responseMessage
        }
        if (err.message) {
            return err.message
        }
    }

    if (err instanceof Error && err.message) {
        return err.message
    }

    return fallback
}
