import axios from 'axios'
import { getHeaders } from '@/utils'
import { baseURL } from './baseURL'

const getOperationsApiUrl = (): string => {
    const api = process.env.NEXT_PUBLIC_URL_OPERATIONS
    if (!api) {
        throw new Error('Please define NEXT_PUBLIC_URL_OPERATIONS in your .env file')
    }
    return api
}

export interface PolicyVersion {
    path: string
    version: number
    manual_version?: string | null
    updated_at: string
    updated_by: string
    signed_url: string
}

export interface Policy {
    id: number
    name: string
    description: string | null
    keywords: string | null
    category: string
    created_at: string
    modified_at: string
    created_by: string
    modified_by: string
    paths: PolicyVersion[]
}

export interface PolicyApiResponse<T> {
    status: number
    message: string
    data: T
}

export interface CreatePolicyPayload {
    name: string
    category: string
    description?: string
    keywords?: string
    manual_version: string
    file: File
}

export interface UpdatePolicyMetadataPayload {
    name: string
    category: string
    description?: string | null
    keywords?: string | null
}

export const policiesApi = {
    getPolicies() {
        const route = baseURL(getOperationsApiUrl(), 'policies')
        return axios.get<PolicyApiResponse<Policy[]>>(route, {
            headers: getHeaders(),
        })
    },

    getPolicyById(id: number) {
        const route = baseURL(getOperationsApiUrl(), `policies/${id}`)
        return axios.get<PolicyApiResponse<Policy>>(route, {
            headers: getHeaders(),
        })
    },

    createPolicy(payload: CreatePolicyPayload) {
        const route = baseURL(getOperationsApiUrl(), 'policies')
        const formData = new FormData()
        formData.append('name', payload.name.trim())
        formData.append('category', payload.category.trim())

        const description = payload.description?.trim()
        if (description) {
            formData.append('description', description)
        }

        const keywords = payload.keywords?.trim()
        if (keywords) {
            formData.append('keywords', keywords)
        }

        formData.append('manual_version', payload.manual_version.trim())
        formData.append('file', payload.file)

        return axios.post<PolicyApiResponse<Policy>>(route, formData, {
            headers: {
                ...getHeaders(),
                'Content-Type': 'multipart/form-data',
            },
        })
    },

    updatePolicyMetadata(id: number, payload: UpdatePolicyMetadataPayload) {
        const route = baseURL(getOperationsApiUrl(), `policies/${id}`)
        const body: UpdatePolicyMetadataPayload = {
            name: payload.name.trim(),
            category: payload.category.trim(),
            description: payload.description?.trim() || null,
            keywords: payload.keywords?.trim() || null,
        }

        return axios.patch<PolicyApiResponse<Policy>>(route, body, {
            headers: getHeaders(),
        })
    },

    uploadPolicyVersion(id: number, file: File, manualVersion: string) {
        const route = baseURL(getOperationsApiUrl(), `policies/${id}/versions`)
        const formData = new FormData()
        formData.append('file', file)
        formData.append('manual_version', manualVersion.trim())

        return axios.patch<PolicyApiResponse<Policy>>(route, formData, {
            headers: {
                ...getHeaders(),
                'Content-Type': 'multipart/form-data',
            },
        })
    },

    deletePolicy(id: number) {
        const route = baseURL(getOperationsApiUrl(), `policies/${id}`)
        return axios.delete<PolicyApiResponse<unknown>>(route, {
            headers: getHeaders(),
        })
    },

    deletePolicyVersion(id: number, version: number) {
        const route = baseURL(getOperationsApiUrl(), `policies/${id}/versions/${version}`)
        return axios.delete<PolicyApiResponse<Policy | null>>(route, {
            headers: getHeaders(),
        })
    },
}
