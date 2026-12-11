'use client'

import React, { useState } from 'react'
import { DocumentTable } from '@/components/shared/components/DocumentTable'
import { PdfViewer } from '@/components/shared/components/PdfViewer'
import { Manual } from './interfaces/manual.interface'
import { MANUALES_DATA } from './data/manuales.data'

const Manuales: React.FC = () => {
    const [selectedManual, setSelectedManual] = useState<Manual | null>(null)

    const handleViewManual = (manual: Manual) => {
        setSelectedManual(manual)
    }

    const handleCloseViewer = () => {
        setSelectedManual(null)
    }

    return (
        <div className='min-h-screen'>
            <div className='max-w-full mx-auto space-y-6'>
                <DocumentTable
                    data={MANUALES_DATA}
                    onView={handleViewManual}
                    title='Manuales'
                    subtitle='Consulta y visualiza los manuales de procedimientos operativos'
                    emptyTitle='No se encontraron manuales'
                />
            </div>

            {selectedManual && (
                <PdfViewer
                    document={selectedManual}
                    onClose={handleCloseViewer}
                    documentLabel='manual'
                />
            )}
        </div>
    )
}

export default Manuales
