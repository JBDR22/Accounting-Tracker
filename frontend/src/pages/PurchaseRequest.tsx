import React, { useState, useEffect } from 'react';
import { Plus, Search, Eye, Edit, Trash2, Database, Download, Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import PRModal from '../components/purchase-request/PRModal';
import PRImportModal from '../components/purchase-request/PRImportModal';
import TransactionViewModal from '../components/common/TransactionViewModal';
import type { PurchaseRequest as PRType } from '../types';
import {
  bulkDeletePurchaseRequests,
  getPurchaseRequests,
  deletePurchaseRequest,
  downloadPurchaseRequestXlsx,
  downloadPRPdf,
} from '../services/purchaseRequestService';
import { downloadBlobAsFile } from '../utils/blob';

function sanitizeFilenamePart(value: string): string {
  return Array.from(value.trim(), (character) => {
    const code = character.charCodeAt(0);
    return code <= 31 || code > 126 ? '-' : character;
  })
    .join('')
    .replace(/[<>:"/\\|?*]/g, '-')
    .replace(/[. ]+$/g, '')
    .replace(/-+/g, '-')
    .slice(0, 100);
}

export default function PurchaseRequest() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [viewingPR, setViewingPR] = useState<PRType | null>(null);
  const [editingPR, setEditingPR] = useState<PRType | null>(null);
  const [purchaseRequests, setPurchaseRequests] = useState<PRType[]>([]);
  const [selectedPRIds, setSelectedPRIds] = useState<Set<string>>(new Set());
  const [prToDelete, setPrToDelete] = useState<string | null>(null);
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [downloadingPRId, setDownloadingPRId] = useState<string | null>(null);
  const [downloadingPdfPRId, setDownloadingPdfPRId] = useState<string | null>(null);

  useEffect(() => {
    const loadPRs = async () => {
      try {
        const data = await getPurchaseRequests();
        setPurchaseRequests(data);
        const availableIds = new Set(data.map((pr) => pr.id));
        setSelectedPRIds((selected) => new Set(
          [...selected].filter((id) => availableIds.has(id)),
        ));
      } catch (error) {
        console.error("Failed to fetch PRs:", error);
      }
    };

    loadPRs();
    window.addEventListener('pr_saved', loadPRs);
    return () => window.removeEventListener('pr_saved', loadPRs);
  }, []);

  const confirmDelete = async () => {
    if (!prToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await deletePurchaseRequest(prToDelete);
      setPurchaseRequests(prev => prev.filter(pr => pr.id !== prToDelete));
      setSelectedPRIds((selected) => {
        const next = new Set(selected);
        next.delete(prToDelete);
        return next;
      });
      toast.success("Purchase Request deleted successfully.");
    } catch (error: any) {
      console.error("Failed to delete PR:", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete Purchase Request.");
    } finally {
      setIsDeleting(false);
      setPrToDelete(null);
    }
  };

  const toggleSelectedPR = (id: string) => {
    setSelectedPRIds((selected) => {
      const next = new Set(selected);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allRowsSelected = purchaseRequests.length > 0
    && purchaseRequests.every((pr) => selectedPRIds.has(pr.id));

  const toggleSelectAll = () => {
    setSelectedPRIds(
      allRowsSelected
        ? new Set()
        : new Set(purchaseRequests.map((pr) => pr.id)),
    );
  };

  const confirmBulkDelete = async () => {
    const ids = [...selectedPRIds];
    if (ids.length === 0 || isBulkDeleting) return;

    setIsBulkDeleting(true);
    try {
      const result = await bulkDeletePurchaseRequests(ids);
      const notFound = new Set(result.notFoundIds);
      const deletedIds = new Set(ids.filter((id) => !notFound.has(id)));
      setPurchaseRequests((current) => current.filter((pr) => !deletedIds.has(pr.id)));
      setSelectedPRIds(new Set());
      setIsBulkDeleteOpen(false);

      if (result.deletedCount > 0) {
        toast.success(
          `${result.deletedCount} Purchase Request record${result.deletedCount === 1 ? '' : 's'} deleted successfully.`,
        );
      }
      if (result.notFoundIds.length > 0) {
        toast.warning(
          `${result.notFoundIds.length} selected record${result.notFoundIds.length === 1 ? ' was' : 's were'} already missing and could not be deleted.`,
        );
      }
    } catch (error: unknown) {
      console.error('Failed to bulk delete Purchase Requests:', error);
      toast.error(
        error instanceof Error
          ? error.message
          : 'Failed to delete the selected Purchase Requests. No records were deleted.',
      );
    } finally {
      setIsBulkDeleting(false);
    }
  };

  const downloadXlsx = async (pr: PRType) => {
    if (downloadingPRId) return;
    setDownloadingPRId(pr.id);

    try {
      const blob = await downloadPurchaseRequestXlsx(pr.id);
      const prPart = sanitizeFilenamePart(pr.prNumber);
      downloadBlobAsFile(
        blob,
        prPart ? `PR-${prPart}.xlsx` : `Purchase-Request-${pr.id}.xlsx`,
      );
      toast.success('Purchase Request XLSX downloaded.');
    } catch (error: unknown) {
      console.error('Failed to download Purchase Request XLSX:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to download Purchase Request XLSX.');
    } finally {
      setDownloadingPRId(null);
    }
  };

  const downloadPdf = async (pr: PRType) => {
    if (downloadingPdfPRId) return;
    setDownloadingPdfPRId(pr.id);

    try {
      const blob = await downloadPRPdf(pr.id);
      const prPart = sanitizeFilenamePart(pr.prNumber);
      downloadBlobAsFile(
        blob,
        prPart ? `PR-${prPart}.pdf` : `Purchase-Request-${pr.id}.pdf`,
      );
      toast.success('Purchase Request PDF downloaded.');
    } catch (error: unknown) {
      console.error('Failed to download Purchase Request PDF:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to download Purchase Request PDF.');
    } finally {
      setDownloadingPdfPRId(null);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Purchase Request</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center space-x-2 rounded-lg border border-[#0F2D52] bg-white px-5 py-2.5 font-semibold text-[#0F2D52] shadow-sm transition-all duration-300 hover:bg-[#0F2D52] hover:text-white"
          >
            <Upload className="w-5 h-5" />
            <span>Import Excel</span>
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center space-x-2 bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-2.5 px-5 rounded-lg transition-all duration-300 shadow-sm"
          >
            <Plus className="w-5 h-5" />
            <span>New Purchase Request</span>
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex flex-col xl:flex-row gap-4 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search PR Number or Purpose..." 
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all"
          />
        </div>
        <div className="flex flex-wrap gap-4">
          <input 
            type="date" 
            className="px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333]"
          />
          <select className="px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333] bg-white">
            <option value="">Filter by Status</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
          <select className="px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333] bg-white">
            <option value="">Filter by Division</option>
            <option value="admin">Administrative</option>
            <option value="finance">Finance</option>
            <option value="operations">Operations</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white px-4 py-3 shadow-sm">
        <p className="text-sm font-medium text-gray-600">
          <span className="font-bold text-[#0F2D52]">{selectedPRIds.size}</span> selected
        </p>
        <button
          type="button"
          onClick={() => setIsBulkDeleteOpen(true)}
          disabled={selectedPRIds.size === 0 || isDeleting || isBulkDeleting}
          className="inline-flex items-center gap-2 rounded-lg bg-[#C62828] px-4 py-2 font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Trash2 className="h-4 w-4" />
          Bulk Delete
        </button>
      </div>

      {/* Data Table */}
      <div className="flex-1 overflow-auto border border-gray-100 rounded-xl shadow-sm min-h-[300px] flex flex-col bg-white">
        {purchaseRequests.length > 0 ? (
          <table className="w-full text-left border-collapse min-w-[950px]">
            <thead className="bg-[#F5F7FA] sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="w-12 border-b border-gray-200 p-4 text-center">
                  <input
                    type="checkbox"
                    checked={allRowsSelected}
                    onChange={toggleSelectAll}
                    disabled={isDeleting || isBulkDeleting}
                    aria-label="Select all Purchase Requests"
                    className="h-4 w-4 rounded border-gray-300 text-[#0F2D52] focus:ring-[#0F2D52]"
                  />
                </th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">PR Number</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Date</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Division / Office</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200">Purpose</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 text-center whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {purchaseRequests.map((pr) => (
                <tr
                  key={pr.id}
                  className={`border-b border-gray-100 transition-colors last:border-0 ${
                    selectedPRIds.has(pr.id) ? 'bg-[#0F2D52]/5' : 'hover:bg-gray-50'
                  }`}
                >
                  <td className="p-4 text-center">
                    <input
                      type="checkbox"
                      checked={selectedPRIds.has(pr.id)}
                      onChange={() => toggleSelectedPR(pr.id)}
                      disabled={isDeleting || isBulkDeleting}
                      aria-label={`Select Purchase Request ${pr.prNumber}`}
                      className="h-4 w-4 rounded border-gray-300 text-[#0F2D52] focus:ring-[#0F2D52]"
                    />
                  </td>
                  <td className="p-4 font-medium text-[#0F2D52]">{pr.prNumber}</td>
                  <td className="p-4 text-[#333333]">{pr.date}</td>
                  <td className="p-4 text-[#333333]">
                    <div className="font-medium">{pr.division}</div>
                    <div className="text-xs text-gray-500">{pr.office}</div>
                  </td>
                  <td className="p-4 text-[#333333]">{pr.purpose}</td>
                  <td className="p-4 flex justify-center gap-2">
                    <button onClick={() => setViewingPR(pr)} className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="View">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => setEditingPR(pr)} className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="Edit">
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => downloadPdf(pr)}
                      disabled={downloadingPdfPRId !== null}
                      className="p-2 bg-[#F4C542] text-[#0F2D52] hover:bg-[#0F2D52] hover:text-white rounded transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      title={downloadingPdfPRId === pr.id ? 'Downloading PDF...' : 'Download PDF'}
                      aria-label={downloadingPdfPRId === pr.id ? 'Downloading Purchase Request PDF' : 'Download Purchase Request PDF'}
                    >
                      {downloadingPdfPRId === pr.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <span className="text-[10px] font-bold leading-4">PDF</span>}
                    </button>
                    <button
                      onClick={() => downloadXlsx(pr)}
                      disabled={downloadingPRId !== null}
                      className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title={downloadingPRId === pr.id ? 'Downloading XLSX...' : 'Download XLSX'}
                      aria-label={downloadingPRId === pr.id ? 'Downloading Purchase Request XLSX' : 'Download Purchase Request XLSX'}
                    >
                      {downloadingPRId === pr.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Download className="w-4 h-4" />}
                    </button>
                    <button onClick={() => setPrToDelete(pr.id)} className="p-2 text-[#C62828] hover:bg-red-50 rounded transition-colors" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-gray-50/50">
            <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
              <Database className="w-8 h-8 text-gray-300" />
            </div>
            <p className="text-lg font-medium text-gray-500">No Purchase Requests Found</p>
            <p className="text-sm text-gray-400 mt-1">Create a new Purchase Request to see it here.</p>
          </div>
        )}
      </div>

      {/* Modals */}
      {isModalOpen && <PRModal onClose={() => setIsModalOpen(false)} />}
      {isImportModalOpen && <PRImportModal onClose={() => setIsImportModalOpen(false)} />}
      {editingPR && <PRModal prToEdit={editingPR} onClose={() => setEditingPR(null)} />}
      {viewingPR && <TransactionViewModal transaction={viewingPR} onClose={() => setViewingPR(null)} />}

      {isBulkDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => !isBulkDeleting && setIsBulkDeleteOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-lg animate-in fade-in zoom-in-95 duration-200"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 className="mb-2 text-xl font-bold text-[#0F2D52]">
              Delete Selected Purchase Requests
            </h3>
            <p className="mb-6 leading-relaxed text-[#333333]">
              Are you sure you want to delete {selectedPRIds.size} selected Purchase Request
              {selectedPRIds.size === 1 ? ' record' : ' records'}? This action cannot be undone
              and will permanently remove their related RIS, PCV, IAR, OR, and item records.
            </p>
            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setIsBulkDeleteOpen(false)}
                disabled={isBulkDeleting}
                className="rounded-lg px-4 py-2 font-medium text-[#333333] transition-colors hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmBulkDelete}
                disabled={isBulkDeleting || selectedPRIds.size === 0}
                className="rounded-lg bg-[#C62828] px-4 py-2 font-medium text-white shadow-sm transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isBulkDeleting ? 'Deleting...' : `Delete ${selectedPRIds.size} Record${selectedPRIds.size === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Delete Confirmation Modal */}
      {prToDelete && (
        <div 
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
          onClick={() => !isDeleting && setPrToDelete(null)}
        >
          <div 
            className="bg-white rounded-xl shadow-lg w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-bold text-[#0F2D52] mb-2">Delete Purchase Request</h3>
            <p className="text-[#333333] mb-6 leading-relaxed">
              Are you sure you want to delete this Purchase Request?
              This action cannot be undone and will permanently remove all related documents (RIS, PCV, IAR, OR).
            </p>
            <div className="flex justify-end space-x-3">
              <button 
                onClick={() => setPrToDelete(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-[#333333] hover:bg-gray-100 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Cancel
              </button>
              <button 
                onClick={confirmDelete}
                disabled={isDeleting}
                className="px-4 py-2 bg-[#C62828] hover:bg-red-700 text-white font-medium rounded-lg transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
