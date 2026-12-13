import { useId, useRef, useState, type DragEvent, type KeyboardEvent } from 'react';
import { Upload, FileText, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from './ui/Modal';
import { importCsv, type ImportCsvResult } from '../api/import';
import type { ColumnMapping } from '../utils/csvImport';
import { useCountUp, prefersReducedMotion } from '../hooks/useCountUp';

type DoneResult = Extract<ImportCsvResult, { kind: 'done' }>;
type MappingRequest = Extract<ImportCsvResult, { kind: 'needs-mapping' }>;
type MappingKey = 'dateColumn' | 'descColumn' | 'amountColumn';
type ManualColumns = Record<MappingKey, string>;

const MAPPING_FIELDS: { key: MappingKey; label: string }[] = [
  { key: 'dateColumn', label: 'Coluna Data' },
  { key: 'descColumn', label: 'Coluna Descrição' },
  { key: 'amountColumn', label: 'Coluna Valor' },
];

const EMPTY_COLUMNS: ManualColumns = { dateColumn: '', descColumn: '', amountColumn: '' };

interface ImportModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

/** One result number that counts up as the result appears. */
function ResultStat({ value, label, tone, delayMs }: { value: number; label: string; tone: string; delayMs: number }) {
  const [animate] = useState(() => value > 0 && !prefersReducedMotion());
  const shown = Math.round(useCountUp(value, animate, delayMs, 900));
  return (
    <div className={`import-stat ${tone}`} style={{ animationDelay: `${delayMs}ms` }}>
      {/* The live region reads the final number, not every step of the count. */}
      <span className="count" aria-hidden="true">{shown}</span>
      <span className="sr-only">{value}</span>
      <span className="label-text">{label}</span>
    </div>
  );
}

export default function ImportModal({ onClose, onSuccess }: ImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<DoneResult | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [mappingRequest, setMappingRequest] = useState<MappingRequest | null>(null);
  const [manualCols, setManualCols] = useState<ManualColumns>(EMPTY_COLUMNS);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const idPrefix = useId();

  const handleFile = (selected: File | undefined) => {
    if (!selected) return;
    if (!selected.name.toLowerCase().endsWith('.csv')) {
      toast.error('Por favor, selecione um arquivo .csv');
      return;
    }
    setFile(selected);
    setResult(null);
    setMappingRequest(null);
    setManualCols(EMPTY_COLUMNS);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleDropZoneKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fileInputRef.current?.click();
    }
  };

  const manualReady = mappingRequest !== null && MAPPING_FIELDS.every(({ key }) => manualCols[key] !== '');

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const mapping: ColumnMapping | undefined = mappingRequest
        ? {
            dateColumn: Number(manualCols.dateColumn),
            descColumn: Number(manualCols.descColumn),
            amountColumn: Number(manualCols.amountColumn),
          }
        : undefined;

      const res = await importCsv(file, mapping);

      if (res.kind === 'needs-mapping') {
        setMappingRequest(res);
        toast('Selecione as colunas manualmente abaixo.');
        return;
      }

      setResult(res);
      if (res.imported > 0) {
        toast.success(`${res.imported} transações importadas!`);
        onSuccess();
      } else {
        toast('Nenhuma transação nova encontrada.');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido';
      toast.error(`Erro ao importar: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen
      title="Importar Extrato CSV"
      onClose={onClose}
      maxWidth={560}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Fechar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => void handleImport()}
            disabled={!file || loading || (mappingRequest !== null && !manualReady)}
          >
            {loading ? (
              <>
                <span className="spinner" /> Importando...
              </>
            ) : (
              <>
                <Upload size={14} /> Importar
              </>
            )}
          </button>
        </>
      }
    >
      <div
        className={`drop-zone ${dragOver ? 'drag-over' : ''}`}
        role="button"
        tabIndex={0}
        aria-label={file ? `Arquivo selecionado: ${file.name}. Pressione Enter para trocar.` : 'Selecionar arquivo CSV'}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={handleDropZoneKeyDown}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          hidden
          onChange={(e) => {
            handleFile(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        {file ? (
          <>
            <div className="drop-icon">
              <FileText size={36} style={{ color: 'var(--accent)' }} aria-hidden="true" />
            </div>
            <p style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{file.name}</p>
            <span>{(file.size / 1024).toFixed(1)} KB — Clique para trocar</span>
          </>
        ) : (
          <>
            <div className="drop-icon">
              <Upload size={36} aria-hidden="true" />
            </div>
            <p>Arraste o CSV aqui ou clique para selecionar</p>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontWeight: 600 }}>
              <Sparkles size={13} aria-hidden="true" /> Bancos suportados automaticamente:
            </span>
            <span>N26 · Nubank · Sparkasse (Excel CSV-CAMT V2 ou V8)</span>
          </>
        )}
      </div>

      {mappingRequest && (
        <div className="advanced-section">
          <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 10 }}>
            Não foi possível detectar as colunas automaticamente. Selecione abaixo:
          </p>

          <div style={{ overflowX: 'auto', marginBottom: 14 }}>
            <table style={{ width: '100%', fontSize: 12, borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {mappingRequest.headers.map((h, i) => (
                    <th
                      key={i}
                      style={{ padding: '4px 8px', textAlign: 'left', borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}
                    >
                      [{i}] {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {mappingRequest.previewRows.map((row, ri) => (
                  <tr key={ri}>
                    {row.map((cell, ci) => (
                      <td key={ci} style={{ padding: '3px 8px', borderBottom: '1px solid var(--border-light)' }}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="advanced-grid">
            {MAPPING_FIELDS.map(({ key, label }) => (
              <div className="form-group" key={key}>
                <label className="label" htmlFor={`${idPrefix}-${key}`}>
                  {label}
                </label>
                <select
                  id={`${idPrefix}-${key}`}
                  className="select"
                  value={manualCols[key]}
                  onChange={(e) => setManualCols((prev) => ({ ...prev, [key]: e.target.value }))}
                >
                  <option value="">Selecione...</option>
                  {mappingRequest.headers.map((h, i) => (
                    <option key={i} value={i}>
                      [{i}] {h}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {result && (
        <div className="import-result" style={{ marginTop: 16 }} role="status">
          <ResultStat value={result.imported} label="Importadas" tone="success" delayMs={0} />
          <ResultStat value={result.duplicates} label="Já existentes" tone="skipped" delayMs={90} />
          <ResultStat value={result.invalid} label="Linhas inválidas" tone="error" delayMs={180} />
        </div>
      )}
    </Modal>
  );
}
