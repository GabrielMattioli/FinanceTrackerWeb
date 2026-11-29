interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}

/** Zero-based pagination; renders nothing when everything fits on one page. */
export function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav className="pagination" aria-label="Paginação">
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={page === 0}
        onClick={() => onPageChange(page - 1)}
      >
        ← Anterior
      </button>
      <span className="page-info" aria-live="polite">
        Página {page + 1} de {totalPages}
      </span>
      <button
        type="button"
        className="btn btn-secondary btn-sm"
        disabled={page >= totalPages - 1}
        onClick={() => onPageChange(page + 1)}
      >
        Próxima →
      </button>
    </nav>
  );
}
