import React, { useState, useEffect } from 'react';
import { Download, Loader2, Save, Printer, Search } from 'lucide-react';
import { downloadIARPdf, downloadIARXlsx, getPurchaseRequests, updatePurchaseRequest } from '../services/purchaseRequestService';
import type { PurchaseRequest, IARData, IARItemData } from '../types';
import { notify } from '../utils/notify';
import PRSearchableSelect from '../components/common/PRSearchableSelect';
import {
  downloadBlobAsFile,
  openPdfPreviewWindow,
  showPdfBlobInPreview,
} from '../utils/blob';

function sanitizeFilenamePart(value: string): string {
  return Array.from(value.trim(), (character) =>
    character.charCodeAt(0) <= 31 ? '-' : character
  )
    .join('')
    .replace(/[<>:"/\\|?*]/g, '-')
    .replace(/[. ]+$/g, '')
    .replace(/-+/g, '-')
    .slice(0, 100);
}

export default function InspectionAcceptanceReport() {
  const [selectedPRId, setSelectedPRId] = useState<string>('');
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([]);
  const [printingPdf, setPrintingPdf] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [downloadingPdf, setDownloadingPdf] = useState<boolean>(false);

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

  const selectedPR = purchaseRequests.find(pr => pr.id === selectedPRId);

  const [iarForm, setIarForm] = useState<IARData | null>(null);

  useEffect(() => {
    if (selectedPR) {
      if (selectedPR.iar) {
        setIarForm(selectedPR.iar);
      } else {
        const initialItems: Record<string, IARItemData> = {};
        selectedPR.items.forEach(item => {
          initialItems[item.id] = { condition: 'Good' };
        });
        setIarForm({
          iarNumber: '',
          supplier: selectedPR.supplier || '',
          invoiceNumber: '',
          invoiceDate: '',
          inspectionDate: '',
          acceptanceDate: '',
          inspectionOfficer: '',
          acceptanceOfficer: '',
          remarks: '',
          dateReceived: '',
          inspectionDetails: '',
          acceptanceDetails: '',
          poNumber: '',
          poDate: '',
          iarDate: '',
          requisitioningOffice: selectedPR.office || '',
          inspectedVerifiedOk: false,
          acceptanceComplete: false,
          acceptancePartial: false,
          items: initialItems
        });
      }
    } else {
      setIarForm(null);
    }
  }, [selectedPR]);

  const handleIarChange = (field: keyof IARData, value: string) => {
    if (iarForm) {
      setIarForm({ ...iarForm, [field]: value });
    }
  };

  const handleIarItemChange = (itemId: string, field: keyof IARItemData, value: string) => {
    if (iarForm) {
      setIarForm({
        ...iarForm,
        items: {
          ...iarForm.items,
          [itemId]: {
            ...iarForm.items[itemId],
            [field]: value
          }
        }
      });
    }
  };

  const handleSave = async () => {
    if (!selectedPR || !iarForm) return;

    if (!iarForm.iarNumber.trim()) {
      notify.warning('IAR Number is required.');
      return;
    }

    const updatedPR = {
      ...selectedPR,
      iar: iarForm
    };

    try {
      await updatePurchaseRequest(selectedPR.id, updatedPR);
      notify.success('IAR saved successfully!');
    } catch (error: any) {
      notify.error(error.message || 'Failed to save IAR.');
    }
  };

  const handleDownloadXlsx = async () => {
    if (!selectedPR?.iar || downloading) return;

    setDownloading(true);
    try {
      const blob = await downloadIARXlsx(selectedPR.id);
      const safeIarNumber = sanitizeFilenamePart(selectedPR.iar.iarNumber);
      const safePrNumber = sanitizeFilenamePart(selectedPR.prNumber) || selectedPR.id;
      downloadBlobAsFile(
        blob,
        safeIarNumber
          ? `IAR-${safeIarNumber}.xlsx`
          : `IAR-PR-${safePrNumber}.xlsx`,
      );
      notify.success('IAR workbook downloaded successfully!');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to download IAR workbook.';
      notify.error(message);
    } finally {
      setDownloading(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!selectedPR?.iar || downloadingPdf || printingPdf) return;

    setDownloadingPdf(true);
    try {
      const blob = await downloadIARPdf(selectedPR.id);
      const safeIarNumber = sanitizeFilenamePart(selectedPR.iar.iarNumber);
      const safePrNumber = sanitizeFilenamePart(selectedPR.prNumber) || selectedPR.id;
      downloadBlobAsFile(
        blob,
        safeIarNumber
          ? `IAR-${safeIarNumber}.pdf`
          : `IAR-PR-${safePrNumber}.pdf`,
      );
      notify.success('IAR PDF downloaded successfully!');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to download IAR PDF.';
      notify.error(message);
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintOfficialPdf = async () => {
    if (!selectedPR?.iar || printingPdf || downloadingPdf) return;

    const previewWindow = openPdfPreviewWindow();
    if (!previewWindow) {
      notify.error('Allow pop-ups to open the official PDF for printing.');
      return;
    }

    setPrintingPdf(true);
    try {
      const blob = await downloadIARPdf(selectedPR.id);
      if (!showPdfBlobInPreview(previewWindow, blob)) {
        throw new Error('The PDF preview window was closed before the document opened.');
      }
      notify.success('Official IAR PDF opened for printing.');
    } catch (error: unknown) {
      previewWindow.close();
      notify.error(error instanceof Error ? error.message : 'Failed to open IAR PDF.');
    } finally {
      setPrintingPdf(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Inspection & Acceptance Report</h2>
        {selectedPR && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={!selectedPR?.iar || downloadingPdf || printingPdf}
              className="flex items-center space-x-2 bg-[#F4C542] border border-[#F4C542] hover:bg-[#0F2D52] hover:border-[#0F2D52] text-[#0F2D52] hover:text-white font-semibold py-2 px-4 rounded-lg transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {downloadingPdf
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Download className="w-4 h-4" />}
              <span>{downloadingPdf ? 'Downloading...' : 'Download PDF'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintOfficialPdf}
              disabled={!selectedPR?.iar || printingPdf || downloadingPdf}
              className="flex items-center space-x-2 bg-white border border-gray-200 hover:border-[#0F2D52] text-[#333333] hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:text-[#333333]"
            >
              {printingPdf
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Printer className="w-4 h-4" />}
              <span>{printingPdf ? 'Opening PDF...' : 'Print Official PDF'}</span>
            </button>
            <button 
              type="button" 
              onClick={handleDownloadXlsx}
              disabled={!selectedPR?.iar || downloading}
              className="flex items-center space-x-2 bg-white border border-gray-200 hover:border-[#0F2D52] text-[#333333] hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:text-[#333333]"
            >
              {downloading
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Download className="w-4 h-4" />}
              <span>{downloading ? 'Downloading...' : 'Download XLSX'}</span>
            </button>
            <button onClick={handleSave} className="flex items-center space-x-2 bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all duration-300 shadow-sm">
              <Save className="w-4 h-4" />
              <span>Save IAR</span>
            </button>
          </div>
        )}
      </div>

      <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm shrink-0">
        <h3 className="text-lg font-bold text-[#0F2D52] mb-4 pb-2 border-b border-gray-100">Select Purchase Request</h3>
        <PRSearchableSelect 
          purchaseRequests={purchaseRequests}
          selectedId={selectedPRId}
          onChange={setSelectedPRId}
          placeholder="-- Select a Purchase Request --"
        />
      </div>

      {selectedPR ? (
        <div className="flex-1 overflow-y-auto custom-scrollbar space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-4 border-b border-gray-100 pb-2">Master Information (Read Only)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">PR Number</label>
                <input type="text" value={selectedPR.prNumber} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Date</label>
                <input type="text" value={selectedPR.date} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Division</label>
                <input type="text" value={selectedPR.division} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Office</label>
                <input type="text" value={selectedPR.office} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Requestor</label>
                <input type="text" value={selectedPR.requestor} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Supplier</label>
                <input type="text" value={selectedPR.supplier} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Purpose / Particulars</label>
                <input type="text" value={selectedPR.purpose} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Amount</label>
                <input type="text" value={`₱${selectedPR.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}`} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none font-medium" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-4 border-b border-gray-100 pb-2">IAR Specific Details</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Supplier</label>
                <input type="text" value={iarForm?.supplier || ''} onChange={(e) => handleIarChange('supplier', e.target.value)} placeholder="Supplier Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">IAR No.</label>
                <input type="text" value={iarForm?.iarNumber || ''} onChange={(e) => handleIarChange('iarNumber', e.target.value)} placeholder="Enter IAR Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">PO No.</label>
                <input type="text" value={iarForm?.poNumber || ''} onChange={(e) => handleIarChange('poNumber', e.target.value)} placeholder="PO Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date</label>
                <input type="date" value={iarForm?.poDate || ''} onChange={(e) => handleIarChange('poDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Invoice No.</label>
                <input type="text" value={iarForm?.invoiceNumber || ''} onChange={(e) => handleIarChange('invoiceNumber', e.target.value)} placeholder="Enter Invoice Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date</label>
                <input type="date" value={iarForm?.iarDate || ''} onChange={(e) => handleIarChange('iarDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Requisitioning Office/Dept.</label>
                <input type="text" value={iarForm?.requisitioningOffice || ''} onChange={(e) => handleIarChange('requisitioningOffice', e.target.value)} placeholder="Office/Dept" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
              {/* Inspection Section */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h4 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">INSPECTION</h4>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date Inspected</label>
                  <input type="date" value={iarForm?.inspectionDate || ''} onChange={(e) => handleIarChange('inspectionDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
                </div>
                <div className="flex items-center space-x-2 py-2">
                  <input type="checkbox" id="inspectedVerifiedOk" checked={iarForm?.inspectedVerifiedOk || false} onChange={(e) => handleIarChange('inspectedVerifiedOk', e.target.checked as any)} className="w-4 h-4 text-[#0F2D52] rounded focus:ring-[#0F2D52]" />
                  <label htmlFor="inspectedVerifiedOk" className="text-sm text-gray-700 font-medium cursor-pointer">Inspected, verified and found OK as to quantity and specifications</label>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Inspection Officer</label>
                  <input type="text" value={iarForm?.inspectionOfficer || ''} onChange={(e) => handleIarChange('inspectionOfficer', e.target.value)} placeholder="Signature over Printed Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" />
                </div>
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Inspection Details (Internal)</label>
                  <select value={iarForm?.inspectionDetails || ''} onChange={(e) => handleIarChange('inspectionDetails', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white text-gray-500">
                    <option value="">-- Select Status --</option>
                    <option value="verified">Inspected, verified and found in order as to quantity and specifications</option>
                    <option value="incomplete">Inspected but incomplete quantity</option>
                    <option value="defective">Inspected with defective specifications</option>
                  </select>
                </div>
              </div>

              {/* Acceptance Section */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h4 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">ACCEPTANCE</h4>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date Received</label>
                  <input type="date" value={iarForm?.dateReceived || ''} onChange={(e) => handleIarChange('dateReceived', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
                </div>
                <div className="flex space-x-6 py-2">
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="acceptanceComplete" checked={iarForm?.acceptanceComplete || false} onChange={(e) => handleIarChange('acceptanceComplete', e.target.checked as any)} className="w-4 h-4 text-[#0F2D52] rounded focus:ring-[#0F2D52]" />
                    <label htmlFor="acceptanceComplete" className="text-sm text-gray-700 font-medium cursor-pointer">Complete</label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <input type="checkbox" id="acceptancePartial" checked={iarForm?.acceptancePartial || false} onChange={(e) => handleIarChange('acceptancePartial', e.target.checked as any)} className="w-4 h-4 text-[#0F2D52] rounded focus:ring-[#0F2D52]" />
                    <label htmlFor="acceptancePartial" className="text-sm text-gray-700 font-medium cursor-pointer">Partial</label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Inspection And Acceptance Lead</label>
                  <input type="text" value={iarForm?.acceptanceOfficer || ''} onChange={(e) => handleIarChange('acceptanceOfficer', e.target.value)} placeholder="Signature over Printed Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" />
                </div>
                <div className="pt-2">
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Acceptance Details (Internal)</label>
                  <select value={iarForm?.acceptanceDetails || ''} onChange={(e) => handleIarChange('acceptanceDetails', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white text-gray-500">
                    <option value="">-- Select Status --</option>
                    <option value="complete">Complete Delivery</option>
                    <option value="partial">Partial Delivery</option>
                  </select>
                </div>
              </div>
            </div>

            <h4 className="font-semibold text-[#0F2D52] mb-3">Inspected Items (From PR)</h4>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-left min-w-[800px]">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-3 text-xs font-semibold text-gray-600 border-b">Item No.</th>
                    <th className="p-3 text-xs font-semibold text-gray-600 border-b">Unit</th>
                    <th className="p-3 text-xs font-semibold text-gray-600 border-b">Description</th>
                    <th className="p-3 text-xs font-semibold text-gray-600 border-b text-center">Quantity</th>
                    <th className="p-3 text-xs font-semibold text-[#0F2D52] border-b text-center bg-[#F4C542]/10">Condition (Editable)</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedPR.items.map(item => (
                    <tr key={item.id} className="border-b last:border-0 hover:bg-gray-50">
                      <td className="p-3 text-sm text-gray-700">{item.stockNo}</td>
                      <td className="p-3 text-sm text-gray-700">{item.unit}</td>
                      <td className="p-3 text-sm text-gray-700">{item.description}</td>
                      <td className="p-3 text-sm text-gray-700 text-center">{item.quantity}</td>
                      <td className="p-3 text-center bg-[#F4C542]/5">
                        <select value={iarForm?.items?.[item.id]?.condition || 'Good'} onChange={(e) => handleIarItemChange(item.id, 'condition', e.target.value)} className="w-full max-w-[150px] px-2 py-1 border border-gray-200 rounded text-center focus:border-[#0F2D52] outline-none bg-white mx-auto block">
                          <option value="Good">Good Condition</option>
                          <option value="Damaged">Damaged</option>
                          <option value="Missing">Missing</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
          <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-4">
            <Search className="w-8 h-8 text-gray-300" />
          </div>
          <p className="text-lg font-medium text-gray-500">Please select a Purchase Request to continue</p>
          <p className="text-sm text-gray-400 mt-1">Master data will be automatically populated.</p>
        </div>
      )}

    </div>
  );
}
