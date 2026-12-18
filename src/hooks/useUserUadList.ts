'use client'
import { uadApi } from '@/api/uad.api'
import { useEffect, useState } from 'react'

type UadOption = {
    value: number
    name: string
}

export function useUserUadList(employeeCode: number, mode?: number) {
    const [options, setOptions] = useState<UadOption[]>([])
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!employeeCode) {
            return
        }
        const fetchUads = async () => {
            setLoading(true)
            const response = await uadApi.getUADByEmployeeCode(Number(employeeCode), mode)
            setOptions(response.data.data)
            setLoading(false)
        }

        fetchUads()
    }, [employeeCode, mode])

    return { options, loading }
}
