import { useCallback, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import {
    CreatePolicyPayload,
    policiesApi,
    Policy,
    UpdatePolicyMetadataPayload,
} from '@/api/policies.api'
import { extractErrorMessage } from '../utils/policy.utils'

interface UseAdminPoliciesReturn {
    policies: Policy[]
    loading: boolean
    error: string | null
    fetchPolicies: () => Promise<void>
    getPolicyDetail: (id: number) => Promise<Policy | null>
    createPolicy: (payload: CreatePolicyPayload) => Promise<Policy | null>
    updatePolicyMetadata: (
        id: number,
        payload: UpdatePolicyMetadataPayload,
    ) => Promise<Policy | null>
    uploadPolicyVersion: (
        id: number,
        file: File,
        manualVersion: string,
    ) => Promise<Policy | null>
    deletePolicy: (id: number) => Promise<boolean>
    deletePolicyVersion: (
        id: number,
        version: number,
    ) => Promise<{ success: boolean; policyDeleted: boolean }>
}

export const useAdminPolicies = (): UseAdminPoliciesReturn => {
    const [policies, setPolicies] = useState<Policy[]>([])
    const [loading, setLoading] = useState<boolean>(true)
    const [error, setError] = useState<string | null>(null)

    const fetchPolicies = useCallback(async () => {
        setLoading(true)
        setError(null)

        try {
            const response = await policiesApi.getPolicies()
            const items = response?.data?.data

            if (!Array.isArray(items)) {
                throw new Error('Formato de respuesta inválido al obtener las políticas.')
            }

            setPolicies(items)
        } catch (err: unknown) {
            const message = extractErrorMessage(
                err,
                'No se pudieron cargar las políticas. Intenta nuevamente.',
            )
            setError(message)
        } finally {
            setLoading(false)
        }
    }, [])

    useEffect(() => {
        fetchPolicies()
    }, [fetchPolicies])

    const getPolicyDetail = useCallback(async (id: number): Promise<Policy | null> => {
        try {
            const response = await policiesApi.getPolicyById(id)
            const detail = response?.data?.data
            if (!detail) {
                throw new Error('No se encontró el detalle de la política.')
            }
            return detail
        } catch (err: unknown) {
            const message = extractErrorMessage(
                err,
                'No se pudo obtener el detalle de la política.',
            )
            toast.error(message)
            return null
        }
    }, [])

    const createPolicy = useCallback(
        async (payload: CreatePolicyPayload): Promise<Policy | null> => {
            try {
                const response = await policiesApi.createPolicy(payload)
                toast.success('Política creada correctamente.')
                await fetchPolicies()
                return response?.data?.data ?? null
            } catch (err: unknown) {
                const message = extractErrorMessage(err, 'No se pudo crear la política.')
                toast.error(message)
                return null
            }
        },
        [fetchPolicies],
    )

    const updatePolicyMetadata = useCallback(
        async (id: number, payload: UpdatePolicyMetadataPayload): Promise<Policy | null> => {
            try {
                const response = await policiesApi.updatePolicyMetadata(id, payload)
                toast.success('Metadatos de la política actualizados correctamente.')
                await fetchPolicies()
                return response?.data?.data ?? null
            } catch (err: unknown) {
                const message = extractErrorMessage(
                    err,
                    'No se pudieron actualizar los metadatos de la política.',
                )
                toast.error(message)
                return null
            }
        },
        [fetchPolicies],
    )

    const uploadPolicyVersion = useCallback(
        async (id: number, file: File, manualVersion: string): Promise<Policy | null> => {
            try {
                const response = await policiesApi.uploadPolicyVersion(id, file, manualVersion)
                toast.success('Nueva versión subida correctamente.')
                await fetchPolicies()
                return response?.data?.data ?? null
            } catch (err: unknown) {
                const message = extractErrorMessage(
                    err,
                    'No se pudo subir la nueva versión de la política.',
                )
                toast.error(message)
                return null
            }
        },
        [fetchPolicies],
    )

    const deletePolicy = useCallback(
        async (id: number): Promise<boolean> => {
            try {
                await policiesApi.deletePolicy(id)
                toast.success('Política eliminada correctamente.')
                await fetchPolicies()
                return true
            } catch (err: unknown) {
                const message = extractErrorMessage(err, 'No se pudo eliminar la política.')
                toast.error(message)
                return false
            }
        },
        [fetchPolicies],
    )

    const deletePolicyVersion = useCallback(
        async (
            id: number,
            version: number,
        ): Promise<{ success: boolean; policyDeleted: boolean }> => {
            try {
                const response = await policiesApi.deletePolicyVersion(id, version)
                const updatedPolicy = response?.data?.data
                const policyDeleted =
                    !updatedPolicy ||
                    !Array.isArray(updatedPolicy.paths) ||
                    updatedPolicy.paths.length === 0

                toast.success(
                    policyDeleted
                        ? 'Se eliminó la única versión y la política fue eliminada por completo.'
                        : `Versión v${version} eliminada correctamente.`,
                )
                await fetchPolicies()
                return { success: true, policyDeleted }
            } catch (err: unknown) {
                const message = extractErrorMessage(
                    err,
                    `No se pudo eliminar la versión v${version}.`,
                )
                toast.error(message)
                return { success: false, policyDeleted: false }
            }
        },
        [fetchPolicies],
    )

    return {
        policies,
        loading,
        error,
        fetchPolicies,
        getPolicyDetail,
        createPolicy,
        updatePolicyMetadata,
        uploadPolicyVersion,
        deletePolicy,
        deletePolicyVersion,
    }
}
