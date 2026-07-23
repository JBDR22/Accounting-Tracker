import React, { useState, useEffect } from 'react';
import { Plus, Search, Eye, Edit, Trash2, Printer, Database, Download, Loader2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import PRModal from '../components/purchase-request/PRModal';
import PRImportModal from '../components/purchase-request/PRImportModal';
import TransactionViewModal from '../components/common/TransactionViewModal';
import type { PurchaseRequest as PRType } from '../types';
import {
  getPurchaseRequests,
  deletePurchaseRequest,
  downloadPurchaseRequestXlsx,
  downloadPRPdf,
} from '../services/purchaseRequestService';
import {
  downloadBlobAsFile,
  openPdfPreviewWindow,
  showPdfBlobInPreview,
} from '../utils/blob';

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
  const [prToDelete, setPrToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [downloadingPRId, setDownloadingPRId] = useState<string | null>(null);
  const [downloadingPdfPRId, setDownloadingPdfPRId] = useState<string | null>(null);
  const [printingPdfPRId, setPrintingPdfPRId] = useState<string | null>(null);

  useEffect(() => {
    const loadPRs = async () => {
      try {
        const data = await getPurchaseRequests();
        setPurchaseRequests(data);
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
      toast.success("Purchase Request deleted successfully.");
    } catch (error: any) {
      console.error("Failed to delete PR:", error);
      toast.error(error instanceof Error ? error.message : "Failed to delete Purchase Request.");
    } finally {
      setIsDeleting(false);
      setPrToDelete(null);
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

  const printOfficialPdf = async (pr: PRType) => {
    if (printingPdfPRId || downloadingPdfPRId) return;

    const previewWindow = openPdfPreviewWindow();
    if (!previewWindow) {
      toast.error('Allow pop-ups to open the official PDF for printing.');
      return;
    }

    setPrintingPdfPRId(pr.id);
    try {
      const blob = await downloadPRPdf(pr.id);
      if (!showPdfBlobInPreview(previewWindow, blob)) {
        throw new Error('The PDF preview window was closed before the document opened.');
      }
      toast.success('Official Purchase Request PDF opened for printing.');
    } catch (error: unknown) {
      previewWindow.close();
      console.error('Failed to open Purchase Request PDF:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to open Purchase Request PDF.');
    } finally {
      setPrintingPdfPRId(null);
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

      {/* Data Table */}
      <div className="flex-1 overflow-auto border border-gray-100 rounded-xl shadow-sm min-h-[300px] flex flex-col bg-white">
        {purchaseRequests.length > 0 ? (
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead className="bg-[#F5F7FA] sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">PR Number</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Date</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Division / Office</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200">Purpose</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 text-center whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {purchaseRequests.map((pr) => (
                <tr key={pr.id} className="hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0">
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
                      disabled={downloadingPdfPRId !== null || printingPdfPRId !== null}
                      className="p-2 bg-[#F4C542] text-[#0F2D52] hover:bg-[#0F2D52] hover:text-white rounded transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      title={downloadingPdfPRId === pr.id ? 'Downloading PDF...' : 'Download PDF'}
                      aria-label={downloadingPdfPRId === pr.id ? 'Downloading Purchase Request PDF' : 'Download Purchase Request PDF'}
                    >
                      {downloadingPdfPRId === pr.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <span className="text-[10px] font-bold leading-4">PDF</span>}
                    </button>
                    <button
                      onClick={() => printOfficialPdf(pr)}
                      disabled={printingPdfPRId !== null || downloadingPdfPRId !== null}
                      className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                      title={printingPdfPRId === pr.id ? 'Opening official PDF...' : 'Print Official PDF'}
                      aria-label={printingPdfPRId === pr.id ? 'Opening official Purchase Request PDF' : 'Print Official Purchase Request PDF'}
                    >
                      {printingPdfPRId === pr.id
                        ? <Loader2 className="w-4 h-4 animate-spin" />
                        : <Printer className="w-4 h-4" />}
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
