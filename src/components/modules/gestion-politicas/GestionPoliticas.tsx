'use client'

import React, { useMemo, useState } from 'react'
import { Policy, PolicyVersion } from '@/api/policies.api'
import { AdminPoliciesTable } from './components/GestionPoliciesTable'
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal'
import { PolicyFormModal } from './components/PolicyFormModal'
import { PolicyPdfModal } from './components/PolicyPdfModal'
import { PolicyVersionsModal } from './components/PolicyVersionsModal'
import { useAdminPolicies } from './hooks/useAdminPolicies'

interface PdfPreviewState {
    policy: Policy
    version: PolicyVersion
}

const GestionPoliticas: React.FC = () => {
    const {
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
    } = useAdminPolicies()

    const [formModalState, setFormModalState] = useState<
        | { open: false }
        | { open: true; mode: 'create' }
        | { open: true; mode: 'edit'; policy: Policy }
    >({ open: false })

    const [versionsModalPolicy, setVersionsModalPolicy] = useState<Policy | null>(null)
    const [pdfPreview, setPdfPreview] = useState<PdfPreviewState | null>(null)
    const [policyToDelete, setPolicyToDelete] = useState<Policy | null>(null)
    const [deletingPolicy, setDeletingPolicy] = useState<boolean>(false)

    const existingCategories = useMemo(() => {
        return Array.from(new Set(policies.map(p => p.category).filter(Boolean))).sort()
    }, [policies])

    const handleConfirmDeletePolicy = async () => {
        if (!policyToDelete) return

        setDeletingPolicy(true)
        try {
            const deleted = await deletePolicy(policyToDelete.id)
            if (deleted) {
                if (versionsModalPolicy?.id === policyToDelete.id) {
                    setVersionsModalPolicy(null)
                }
                setPolicyToDelete(null)
            }
        } finally {
            setDeletingPolicy(false)
        }
    }

    const handleUpdateMetadata = async (
        id: number,
        payload: Parameters<typeof updatePolicyMetadata>[1],
    ) => {
        const updated = await updatePolicyMetadata(id, payload)
        if (updated && versionsModalPolicy?.id === id) {
            setVersionsModalPolicy(updated)
        }
        return updated
    }

    return (
        <div className='min-h-screen'>
            <div className='max-w-full mx-auto space-y-6'>
                <AdminPoliciesTable
                    data={policies}
                    loading={loading}
                    error={error}
                    onRetry={fetchPolicies}
                    onCreate={() => setFormModalState({ open: true, mode: 'create' })}
                    onViewLatestPdf={(policy, version) => setPdfPreview({ policy, version })}
                    onManageVersions={policy => setVersionsModalPolicy(policy)}
                    onEditMetadata={policy =>
                        setFormModalState({ open: true, mode: 'edit', policy })
                    }
                    onDeletePolicy={policy => setPolicyToDelete(policy)}
                />
            </div>

            {versionsModalPolicy && (
                <PolicyVersionsModal
                    key={`${versionsModalPolicy.id}-${versionsModalPolicy.modified_at}`}
                    policyId={versionsModalPolicy.id}
                    initialPolicy={versionsModalPolicy}
                    onClose={() => setVersionsModalPolicy(null)}
                    onFetchDetail={getPolicyDetail}
                    onUploadVersion={uploadPolicyVersion}
                    onDeleteVersion={deletePolicyVersion}
                    onEditMetadata={policy =>
                        setFormModalState({ open: true, mode: 'edit', policy })
                    }
                    onPreviewPdf={(policy, version) => setPdfPreview({ policy, version })}
                    disableEscapeClose={formModalState.open || Boolean(pdfPreview)}
                />
            )}

            {formModalState.open && (
                <PolicyFormModal
                    mode={formModalState.mode}
                    initialPolicy={formModalState.mode === 'edit' ? formModalState.policy : null}
                    existingCategories={existingCategories}
                    onClose={() => setFormModalState({ open: false })}
                    onCreate={createPolicy}
                    onUpdate={handleUpdateMetadata}
                />
            )}

            {pdfPreview && (
                <PolicyPdfModal
                    policy={pdfPreview.policy}
                    version={pdfPreview.version}
                    onClose={() => setPdfPreview(null)}
                />
            )}

            {policyToDelete && (
                <ConfirmDeleteModal
                    title='Eliminar política'
                    description={`¿Estás seguro de que deseas eliminar la política "${policyToDelete.name}"?`}
                    warningMessage={`Se eliminarán físicamente la política y todas sus versiones (${policyToDelete.paths?.length ?? 0}) almacenadas en S3. Esta acción no se puede deshacer.`}
                    confirmLabel='Eliminar política'
                    loading={deletingPolicy}
                    onConfirm={handleConfirmDeletePolicy}
                    onCancel={() => setPolicyToDelete(null)}
                />
            )}
        </div>
    )
}

export default GestionPoliticas
