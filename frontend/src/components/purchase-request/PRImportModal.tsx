import { useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import type { PRImportIssue, PRImportPreviewResponse } from '../../types';
import {
  confirmPurchaseRequestImport,
  previewPurchaseRequestImport,
} from '../../services/purchaseRequestService';
import { notify } from '../../utils/notify';

interface PRImportModalProps {
  onClose: () => void;
}

const XLSX_MIME_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const MAX_FILE_SIZE = 5 * 1024 * 1024;

const pesoFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function IssueList({ title, issues, kind }: {
  title: string;
  issues: PRImportIssue[];
  kind: 'error' | 'warning';
}) {
  if (issues.length === 0) return null;
  const isError = kind === 'error';
  return (
    <section className={`rounded-lg border p-4 ${isError ? 'border-red-200 bg-red-50' : 'border-amber-200 bg-amber-50'}`}>
      <div className={`mb-2 flex items-center gap-2 font-semibold ${isError ? 'text-red-800' : 'text-amber-800'}`}>
        {isError ? <AlertCircle className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
        <span>{title}</span>
      </div>
      <ul className={`space-y-1 text-sm ${isError ? 'text-red-700' : 'text-amber-700'}`}>
        {issues.map((issue, index) => (
          <li key={`${issue.cell}-${issue.field}-${index}`}>
            <span className="font-semibold">{issue.cell}:</span> {issue.message}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function PRImportModal({ onClose }: PRImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PRImportPreviewResponse | null>(null);
  const [supplier, setSupplier] = useState('');
  const [requestError, setRequestError] = useState('');
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  const isBusy = isPreviewing || isConfirming;
  const requiredDefaultsComplete = Boolean(
    preview
    && (!preview.missingDefaults.supplier || supplier.trim()),
  );
  const canConfirm = Boolean(
    preview?.valid
    && preview.records.length > 0
    && requiredDefaultsComplete
    && !isBusy,
  );

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0] ?? null;
    setPreview(null);
    setSupplier('');
    setRequestError('');

    if (!selected) {
      setFile(null);
      return;
    }
    if (!selected.name.toLowerCase().endsWith('.xlsx')) {
      setFile(null);
      setRequestError('Select an Excel workbook with the .xlsx extension.');
      event.target.value = '';
      return;
    }
    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setRequestError('The selected workbook exceeds the 5 MB upload limit.');
      event.target.value = '';
      return;
    }
    setFile(selected);
  };

  const handlePreview = async () => {
    if (!file || isBusy) return;
    setIsPreviewing(true);
    setRequestError('');
    setPreview(null);
    try {
      const result = await previewPurchaseRequestImport(file);
      setPreview(result);
      if (result.valid) notify.success(`${result.records.length} Purchase Request record(s) are ready to import.`);
      else notify.warning('No records can be confirmed until the workbook errors are resolved.');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to preview the workbook.';
      setRequestError(message);
      notify.error(message);
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview || !canConfirm) return;
    setIsConfirming(true);
    setRequestError('');
    try {
      const result = await confirmPurchaseRequestImport({
        records: preview.records,
        defaults: {
          supplier: supplier.trim() || undefined,
        },
      });
      notify.success(`${result.importedCount} Purchase Request record(s) imported successfully.`);
      if (result.relatedDocuments.skipped > 0) {
        notify.warning(
          `${result.relatedDocuments.skipped} shared or existing related document reference(s) were not relinked. See the preview warnings for details.`,
        );
      }
      onClose();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to import the Purchase Requests.';
      setRequestError(message);
      notify.error(message);
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-[#0F2D52]/40 backdrop-blur-sm" onClick={() => !isBusy && onClose()} />
      <div className="relative flex max-h-[94vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-gray-100 bg-[#F5F7FA] px-6 py-4">
          <div>
            <h3 className="text-xl font-bold text-[#0F2D52]">Import Purchase Requests from Excel</h3>
            <p className="mt-1 text-sm text-gray-500">Import Purchase Request records from the client’s monitoring Excel workbook.</p>
          </div>
          <button type="button" onClick={onClose} disabled={isBusy} className="rounded-lg p-2 text-gray-400 hover:bg-white hover:text-[#C62828] disabled:opacity-50" aria-label="Close import modal">
            <X className="h-6 w-6" />
          </button>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          <section className="rounded-xl border border-gray-200 p-4">
            <label className="mb-2 block text-sm font-semibold text-[#333333]" htmlFor="pr-import-file">Monitoring workbook (.xlsx)</label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                id="pr-import-file"
                type="file"
                accept={`.xlsx,${XLSX_MIME_TYPE}`}
                onChange={handleFileChange}
                disabled={isBusy}
                className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm file:mr-3 file:rounded-md file:border-0 file:bg-[#0F2D52]/10 file:px-3 file:py-1.5 file:font-semibold file:text-[#0F2D52] hover:file:bg-[#F4C542]/30 disabled:opacity-50"
              />
              <button type="button" onClick={handlePreview} disabled={!file || isBusy} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2D52] px-5 py-2.5 font-semibold text-white hover:bg-[#F4C542] hover:text-[#0F2D52] disabled:cursor-not-allowed disabled:opacity-50">
                {isPreviewing ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
                {isPreviewing ? 'Checking workbook...' : 'Preview Import'}
              </button>
            </div>
            {file && <p className="mt-2 text-xs text-gray-500">Selected: {file.name}</p>}
          </section>

          {requestError && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /><span>{requestError}</span>
            </div>
          )}

          {preview && (
            <>
              <section className="rounded-xl border border-gray-200 p-4">
                <div className="mb-3 flex items-center gap-2">
                  <FileSpreadsheet className="h-5 w-5 text-[#0F2D52]" />
                  <h4 className="font-semibold text-[#0F2D52]">Detected workbook structure</h4>
                </div>
                <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-3 lg:grid-cols-6">
                  <div><dt className="text-gray-500">Format</dt><dd className="font-semibold">{preview.mode === 'master-monitoring' ? 'Monitoring table' : 'Official PR template'}</dd></div>
                  <div><dt className="text-gray-500">Sheet</dt><dd className="font-semibold">{preview.detectedSheetName || 'Not detected'}</dd></div>
                  <div><dt className="text-gray-500">Header row</dt><dd className="font-semibold">{preview.headerRow || '—'}</dd></div>
                  <div><dt className="text-gray-500">PR rows found</dt><dd className="font-semibold">{preview.rowsFound}</dd></div>
                  <div><dt className="text-gray-500">Ready records</dt><dd className="font-semibold text-green-700">{preview.records.length}</dd></div>
                  <div><dt className="text-gray-500">Skipped rows</dt><dd className="font-semibold text-amber-700">{preview.skippedRows.length}</dd></div>
                </dl>
                {preview.headers.length > 0 && (
                  <div className="mt-4">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Detected columns</p>
                    <div className="flex flex-wrap gap-2">
                      {preview.headers.map((header) => <span key={header} className="rounded-full bg-[#0F2D52]/10 px-2.5 py-1 text-xs text-[#0F2D52]">{header}</span>)}
                    </div>
                  </div>
                )}
              </section>

              <IssueList title="Workbook errors" issues={preview.errors} kind="error" />
              <IssueList title="Import warnings" issues={preview.warnings} kind="warning" />

              {preview.duplicates.length > 0 && (
                <section className="rounded-lg border border-red-200 bg-red-50 p-4">
                  <div className="mb-2 flex items-center gap-2 font-semibold text-red-800"><AlertCircle className="h-5 w-5" />Duplicate PR numbers skipped</div>
                  <ul className="space-y-1 text-sm text-red-700">
                    {preview.duplicates.map((duplicate) => (
                      <li key={`${duplicate.source}-${duplicate.sourceRow}-${duplicate.prNumber}`}>
                        Row {duplicate.sourceRow}: {duplicate.message} ({duplicate.source === 'database' ? 'already in system' : 'duplicate in workbook'})
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {(preview.missingDefaults.division || preview.missingDefaults.office) && (
                <section className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <h4 className="font-semibold text-[#0F2D52]">Default Division and Office</h4>
                  <p className="mt-1 text-sm text-blue-800">Division and Office are not included in this workbook. Imported records will use “Administrative and Finance Division” and “DICT Regional Office No. V” by default, but you can still edit them later from the Purchase Request page.</p>
                </section>
              )}

              {preview.missingDefaults.supplier && (
                <section className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                  <label htmlFor="pr-import-supplier" className="mb-1 block text-sm font-semibold">Supplier <span className="text-red-500">*</span></label>
                  <p className="mb-2 text-sm text-blue-800">Supplier is missing from one or more workbook rows and is required before confirmation.</p>
                  <input id="pr-import-supplier" value={supplier} onChange={(event) => setSupplier(event.target.value)} disabled={isBusy} placeholder="Enter supplier" className="w-full rounded-lg border border-blue-200 px-4 py-2.5 outline-none focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52]" />
                </section>
              )}

              <section className="overflow-hidden rounded-xl border border-gray-200">
                <div className="flex items-center justify-between border-b border-gray-200 bg-[#F5F7FA] px-4 py-3">
                  <h4 className="font-semibold text-[#0F2D52]">Purchase Requests ready to import</h4>
                  {preview.valid && preview.records.length > 0 && <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700"><CheckCircle2 className="h-4 w-4" />Validated</span>}
                </div>
                <div className="max-h-80 overflow-auto">
                  <table className="w-full min-w-[1400px] text-left text-sm">
                    <thead className="sticky top-0 bg-gray-50 text-[#333333]"><tr><th className="px-3 py-2">Row</th><th className="px-3 py-2">Date</th><th className="px-3 py-2">PR Number</th><th className="px-3 py-2">Control Number</th><th className="px-3 py-2">RIS Number</th><th className="px-3 py-2">OR Number</th><th className="px-3 py-2">IAR Number</th><th className="px-3 py-2">Requestor</th><th className="px-3 py-2">Particulars / Summary Item</th><th className="px-3 py-2">Supplier</th><th className="px-3 py-2 text-right">Amount</th></tr></thead>
                    <tbody>
                      {preview.records.map((record) => (
                        <tr key={`${record.sourceRow}-${record.prNumber}`} className="border-t border-gray-100 align-top">
                          <td className="px-3 py-2 text-gray-500">{record.sourceRow}</td><td className="px-3 py-2 whitespace-nowrap">{record.date}</td><td className="px-3 py-2 font-semibold text-[#0F2D52]">{record.prNumber}</td><td className="px-3 py-2">{record.controlNumber || '—'}</td><td className="px-3 py-2">{record.risNumber || '—'}</td><td className="px-3 py-2">{record.orNumber || '—'}</td><td className="px-3 py-2">{record.iarNumber || '—'}</td><td className="px-3 py-2">{record.requestor}</td><td className="max-w-md px-3 py-2">{record.purpose}</td><td className="px-3 py-2">{record.supplier || 'Manual value required'}</td><td className="px-3 py-2 text-right font-semibold">{pesoFormatter.format(record.amount)}</td>
                        </tr>
                      ))}
                      {preview.records.length === 0 && <tr><td colSpan={11} className="px-4 py-6 text-center text-gray-500">No eligible Purchase Request records were found.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </section>

              {preview.skippedRows.length > 0 && (
                <section className="overflow-hidden rounded-xl border border-amber-200">
                  <div className="border-b border-amber-200 bg-amber-50 px-4 py-3"><h4 className="font-semibold text-amber-800">Skipped workbook rows</h4></div>
                  <div className="max-h-64 overflow-auto">
                    <table className="w-full min-w-[700px] text-left text-sm"><thead className="sticky top-0 bg-amber-50"><tr><th className="px-3 py-2">Row</th><th className="px-3 py-2">PR Number</th><th className="px-3 py-2">Reason</th></tr></thead><tbody>{preview.skippedRows.map((row, index) => <tr key={`${row.sourceRow}-${row.prNumber}-${index}`} className="border-t border-amber-100"><td className="px-3 py-2">{row.sourceRow}</td><td className="px-3 py-2">{row.prNumber || '—'}</td><td className="px-3 py-2 text-amber-800">{row.reason}</td></tr>)}</tbody></table>
                  </div>
                </section>
              )}
            </>
          )}
        </div>

        <footer className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-[#F5F7FA] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-gray-500">Unique RIS, IAR, and OR numbers create related records with the PR. PCV-only data remains ignored.</p>
          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <button type="button" onClick={onClose} disabled={isBusy} className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 font-semibold text-[#333333] hover:bg-gray-50 disabled:opacity-50">Cancel</button>
            <button type="button" onClick={handleConfirm} disabled={!canConfirm} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2D52] px-5 py-2.5 font-semibold text-white hover:bg-[#F4C542] hover:text-[#0F2D52] disabled:cursor-not-allowed disabled:opacity-50">
              {isConfirming ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />}
              {isConfirming ? 'Importing...' : `Confirm ${preview?.records.length ?? 0} Record(s)`}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
