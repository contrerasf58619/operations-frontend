import { useCallback, useEffect, useState } from 'react'
import { policiesApi } from '@/api/policies.api'
import { Politica } from '../interfaces/politica.interface'

interface UsePoliticasReturn {
    politicas: Politica[]
    loading: boolean
    error: string | null
    retry: () => Promise<void>
}

export const usePoliticas = (): UsePoliticasReturn => {
    const [politicas, setPoliticas] = useState<Politica[]>([])
    const [loading, setLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)

    const fetchPoliticas = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const response = await policiesApi.getPolicies()
            const items = response?.data?.data

            if (!Array.isArray(items)) {
                throw new Error('Formato de respuesta inválido al obtener las políticas.')
            }

            const itemsMap = items.map(item => {
                return {
                    name: item.name,
                    path: item.paths[item.paths.length - 1].path,
                    manual_version: item.paths[item.paths.length - 1].manual_version,
                    description: item.description,
                    keywords: item.keywords,
                    category: item.category,
                } as Politica
            })

            setPoliticas(itemsMap)
        } catch (err: unknown) {
            console.error('Error al obtener las políticas:', err)
            const message =
                err instanceof Error
                    ? err.message
                    : 'No se pudieron cargar las políticas. Intenta nuevamente.'
            setError(message)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchPoliticas()
    }, [fetchPoliticas])

    return {
        politicas,
        loading,
        error,
        retry: fetchPoliticas,
    }
}
