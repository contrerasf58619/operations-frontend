'use client'

import React, { useState } from 'react'
import { DocumentTable } from '@/components/shared/components/DocumentTable'
import { PdfViewer } from '@/components/shared/components/PdfViewer'
import { Politica } from './interfaces/politica.interface'
import { usePoliticas } from './hooks/usePoliticas'

const Politicas: React.FC = () => {
    const { politicas, loading, error, retry } = usePoliticas()
    const [selectedPolitica, setSelectedPolitica] = useState<Politica | null>(null)

    const handleViewPolitica = (politica: Politica) => {
        setSelectedPolitica(politica)
    }

    const handleCloseViewer = () => {
        setSelectedPolitica(null)
    }

    return (
        <div className='min-h-screen'>
            <div className='max-w-full mx-auto space-y-6'>
                <DocumentTable
                    data={politicas}
                    onView={handleViewPolitica}
                    title='Políticas'
                    subtitle='Consulta y visualiza las políticas internas y externas de la organización'
                    emptyTitle='No se encontraron políticas'
                    loading={loading}
                    error={error}
                    onRetry={retry}
                />
            </div>

            {selectedPolitica && (
                <PdfViewer
                    document={selectedPolitica}
                    onClose={handleCloseViewer}
                    documentLabel='política'
                />
            )}
        </div>
    )
}

export default Politicas
