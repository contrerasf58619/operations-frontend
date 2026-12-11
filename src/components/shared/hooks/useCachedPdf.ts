import { useState, useEffect, useCallback, useRef } from 'react'
import { rrhhApi } from '@/api/rrhh.api'
import { pdfCache } from '../utils/pdfCache'

interface UseCachedPdfReturn {
    pdfUrl: string | null
    loading: boolean
    error: string | null
    isCached: boolean
    reload: () => Promise<void>
}

export const useCachedPdf = (s3Key: string | undefined): UseCachedPdfReturn => {
    const [pdfUrl, setPdfUrl] = useState<string | null>(null)
    const [loading, setLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)
    const [isCached, setIsCached] = useState<boolean>(false)
    const currentObjectUrlRef = useRef<string | null>(null)

    const cleanupCurrentUrl = () => {
        if (currentObjectUrlRef.current && currentObjectUrlRef.current.startsWith('blob:')) {
            URL.revokeObjectURL(currentObjectUrlRef.current)
            currentObjectUrlRef.current = null
        }
    }

    const loadPdf = useCallback(
        async (forceRefresh = false) => {
            if (!s3Key) {
                setLoading(false)
                return
            }

            setLoading(true)
            setError(null)

            try {
                if (!forceRefresh) {
                    const cachedBlob = await pdfCache.get(s3Key)
                    if (cachedBlob && cachedBlob.size > 0) {
                        cleanupCurrentUrl()
                        const blobUrl = URL.createObjectURL(cachedBlob)
                        currentObjectUrlRef.current = blobUrl
                        setPdfUrl(blobUrl)
                        setIsCached(true)
                        setLoading(false)
                        return
                    }
                }

                const res = await rrhhApi.getSignedUrl(s3Key)
                const signedUrl = res?.data?.data

                if (!signedUrl) {
                    throw new Error('No se pudo generar el enlace de acceso al documento.')
                }

                const proxyUrl = `/api/manuales/download?url=${encodeURIComponent(signedUrl)}`
                const proxyResponse = await fetch(proxyUrl)
                if (!proxyResponse.ok) {
                    throw new Error(`Error en la descarga del documento (${proxyResponse.status})`)
                }

                const blob = await proxyResponse.blob()
                const pdfBlob =
                    blob.type === 'application/pdf'
                        ? blob
                        : new Blob([blob], { type: 'application/pdf' })

                await pdfCache.set(s3Key, pdfBlob)

                cleanupCurrentUrl()
                const blobUrl = URL.createObjectURL(pdfBlob)
                currentObjectUrlRef.current = blobUrl
                setPdfUrl(blobUrl)
                setIsCached(true)
            } catch (err: unknown) {
                console.error('Error al procesar el documento PDF:', err)
                const message =
                    err instanceof Error ? err.message : 'Ocurrió un error al cargar el documento'
                setError(message)
            } finally {
                setLoading(false)
            }
        },
        [s3Key],
    )

    useEffect(() => {
        loadPdf()

        return () => {
            cleanupCurrentUrl()
        }
    }, [loadPdf])

    const reload = async () => {
        if (s3Key) {
            await pdfCache.delete(s3Key)
        }
        await loadPdf(true)
    }

    return {
        pdfUrl,
        loading,
        error,
        isCached,
        reload,
    }
}
