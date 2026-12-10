import { useCallback, useEffect, useState } from 'react'
import { rrhhApi } from '@/api/rrhh.api'
import { Politica } from '../interfaces/politica.interface'
import politicasMock from '../data/politicas.mock.json'

const USE_MOCK_DATA = true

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
            if (USE_MOCK_DATA) {
                setPoliticas(politicasMock as Politica[])
                return
            }

            const response = await rrhhApi.getPoliticas()
            const items = response?.data?.data

            if (!Array.isArray(items)) {
                throw new Error('Formato de respuesta inválido al obtener las políticas.')
            }

            setPoliticas(items)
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
