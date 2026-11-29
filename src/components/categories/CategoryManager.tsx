import { useState, useMemo, useEffect, type CSSProperties } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { CategoryModal } from './CategoryModal';
import { CATEGORY_KIND_INFO, CATEGORY_KIND_ORDER } from './categoryKinds';
import { ConfirmDialog } from '../ui/ConfirmDialog';
import {
  useBulkDeleteCategories,
  useCategories,
  useCreateCategory,
  useDeleteCategory,
  useUpdateCategory,
} from '../../hooks/queries/useCategoryQueries';
import type { Category, CategoryInput } from '../../types/domain';

type ConfirmState =
  | { type: 'single'; id: string; name: string }
  | { type: 'bulk'; ids: string[] }
  | null;

export default function CategoryManager() {
  const { data: categories = [], isPending: loadingCategories, isError } = useCategories();
  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const deleteMutation = useDeleteCategory();
  const bulkDeleteMutation = useBulkDeleteCategories();

  /** 'new' = creating; a Category = editing it; null = modal closed. */
  const [modalTarget, setModalTarget] = useState<Category | 'new' | null>(null);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmState>(null);

  useEffect(() => {
    if (isError) {
      toast.error('Erro ao carregar categorias.');
    }
  }, [isError]);

  const saving = createMutation.isPending || updateMutation.isPending;
  const deleting = deleteMutation.isPending || bulkDeleteMutation.isPending;

  const handleSaveCategory = async (dto: CategoryInput) => {
    try {
      if (modalTarget && modalTarget !== 'new') {
        await updateMutation.mutateAsync({ id: modalTarget.id, dto });
        toast.success('Categoria atualizada!');
      } else {
        await createMutation.mutateAsync(dto);
        toast.success('Categoria criada!');
      }
      setModalTarget(null);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao salvar categoria.';
      toast.error(message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmState) return;
    try {
      if (confirmState.type === 'single') {
        await deleteMutation.mutateAsync(confirmState.id);
        toast.success(`Categoria "${confirmState.name}" excluída.`);
        setSelectedCategoryIds((prev) => prev.filter((id) => id !== confirmState.id));
      } else {
        await bulkDeleteMutation.mutateAsync(confirmState.ids);
        toast.success(`${confirmState.ids.length} categorias excluídas.`);
        setSelectedCategoryIds([]);
      }
      setConfirmState(null);
    } catch {
      toast.error(
        confirmState.type === 'single' ? 'Erro ao excluir categoria.' : 'Erro ao excluir categorias.'
      );
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((catId) => catId !== id) : [...prev, id]
    );
  };

  const groupedCategories = useMemo(
    () =>
      CATEGORY_KIND_ORDER.map((kind) => ({
        id: kind,
        name: CATEGORY_KIND_INFO[kind].groupTitle,
        icon: CATEGORY_KIND_INFO[kind].groupIcon,
        items: categories.filter((c) => c.kind === kind),
      })).filter((g) => g.items.length > 0),
    [categories]
  );

  return (
    <div className="settings-layout">
      <div className="card">
        <div
          className="card-header"
          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <h3 className="card-title">Categorias ({categories.length})</h3>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
            {selectedCategoryIds.length > 0 && (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }} className="mobile-hidden">
                  {selectedCategoryIds.length} selecionadas
                </span>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => setConfirmState({ type: 'bulk', ids: selectedCategoryIds })}
                >
                  <Trash2 size={14} /> <span className="mobile-hidden">Excluir</span>
                </button>
              </div>
            )}
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => setModalTarget('new')}
            >
              <Plus size={16} /> Nova
            </button>
          </div>
        </div>
        {loadingCategories ? (
          <div className="loading-page">
            <span className="spinner" />
          </div>
        ) : categories.length === 0 ? (
          <div className="table-empty" style={{ padding: '40px 0' }}>
            <div className="empty-icon">🏷️</div>
            <p>Nenhuma categoria criada.</p>
            <span>Clique em "Nova" para adicionar uma categoria.</span>
          </div>
        ) : (
          <div className="entity-group-grid">
            {groupedCategories.map((group) => (
              <div key={group.id} className="entity-group-card">
                <h4 className="entity-group-title">
                  <span style={{ fontSize: 16 }} aria-hidden="true">
                    {group.icon}
                  </span>
                  {group.name}
                </h4>
                <div className="entity-chip-list">
                  {group.items.map((c) => {
                    const catColor = c.color || '#6366f1';
                    const isSelected = selectedCategoryIds.includes(c.id);
                    return (
                      <div
                        key={c.id}
                        className={`entity-chip ${isSelected ? 'selected' : ''}`}
                        style={{ '--chip-color': catColor } as CSSProperties}
                      >
                        <div className="entity-chip-check">
                          <input
                            type="checkbox"
                            className="custom-checkbox"
                            checked={isSelected}
                            onChange={() => handleToggleSelect(c.id)}
                            aria-label={`Selecionar categoria ${c.name}`}
                            style={{ '--checkbox-color': catColor } as CSSProperties}
                          />
                        </div>
                        <button
                          type="button"
                          className="entity-chip-body"
                          onClick={() => setModalTarget(c)}
                          title="Clique para editar"
                        >
                          <span className="category-dot" style={{ background: catColor }} />
                          <span>{c.name}</span>
                        </button>
                        <button
                          type="button"
                          className="entity-chip-remove"
                          onClick={() => setConfirmState({ type: 'single', id: c.id, name: c.name })}
                          title="Excluir Categoria"
                          aria-label={`Excluir categoria ${c.name}`}
                        >
                          <X size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {modalTarget && (
        <CategoryModal
          key={modalTarget === 'new' ? 'new' : modalTarget.id}
          isOpen
          category={modalTarget === 'new' ? null : modalTarget}
          saving={saving}
          onSubmit={(dto) => void handleSaveCategory(dto)}
          onClose={() => setModalTarget(null)}
        />
      )}

      <ConfirmDialog
        isOpen={confirmState !== null}
        title={
          confirmState?.type === 'bulk' ? 'Excluir categorias selecionadas?' : 'Excluir categoria?'
        }
        message={
          confirmState?.type === 'bulk'
            ? `Excluir as ${confirmState.ids.length} categorias selecionadas? Transações vinculadas voltarão para Pendentes.`
            : confirmState?.type === 'single'
              ? `Excluir a categoria "${confirmState.name}"? Transações vinculadas voltarão para Pendentes.`
              : ''
        }
        confirmLabel="Excluir"
        loading={deleting}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
