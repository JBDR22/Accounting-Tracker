import React, { useState, useEffect } from 'react';
import { Save, Printer, Search, Download, Loader2 } from 'lucide-react';
import {
  getPurchaseRequests,
  updatePurchaseRequest,
  downloadRISXlsx,
  downloadRISPdf,
} from '../services/purchaseRequestService';
import type { PurchaseRequest, RISData, RISItemData } from '../types';
import { notify } from '../utils/notify';
import PRSearchableSelect from '../components/common/PRSearchableSelect';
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

export default function RequisitionIssueSlip() {
  const [selectedPRId, setSelectedPRId] = useState<string>('');
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([]);
  const [printingPdf, setPrintingPdf] = useState<boolean>(false);
  const [downloadingXlsx, setDownloadingXlsx] = useState<boolean>(false);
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

  const [risForm, setRisForm] = useState<RISData | null>(null);

  useEffect(() => {
    if (selectedPR) {
      if (selectedPR.ris) {
        setRisForm(selectedPR.ris);
      } else {
        const initialItems: Record<string, RISItemData> = {};
        selectedPR.items.forEach(item => {
          initialItems[item.id] = { stockAvailableYes: true, stockAvailableNo: false, issueQty: item.quantity, remarks: '' };
        });
        setRisForm({
          risNumber: '',
          requestedBy: '',
          requestedDate: '',
          approvedBy: '',
          approvedDate: '',
          issuedBy: '',
          issuedDate: '',
          receivedBy: '',
          receivedDate: '',
          entityName: 'Department of Information and Communications Technology Regional Office No. V',
          fundCluster: '',
          responsibilityCenterCode: '',
          requestedDesignation: '',
          approvedDesignation: '',
          issuedDesignation: '',
          receivedDesignation: '',
          items: initialItems
        });
      }
    } else {
      setRisForm(null);
    }
  }, [selectedPR]);

  const handleRisChange = (field: keyof RISData, value: string) => {
    if (risForm) {
      setRisForm({ ...risForm, [field]: value });
    }
  };

  const handleRisItemChange = (itemId: string, field: keyof RISItemData, value: string | number | boolean) => {
    if (risForm) {
      setRisForm({
        ...risForm,
        items: {
          ...risForm.items,
          [itemId]: {
            ...risForm.items[itemId],
            [field]: value
          }
        }
      });
    }
  };

  const handleSave = async () => {
    if (!selectedPR || !risForm) return;
    
    if (!risForm.risNumber.trim()) {
      notify.warning('RIS Number is required.');
      return;
    }

    const updatedPR = {
      ...selectedPR,
      ris: risForm
    };

    try {
      await updatePurchaseRequest(selectedPR.id, updatedPR);
      notify.success('RIS saved successfully!');
    } catch (error: any) {
      notify.error(error.message || 'Failed to save RIS.');
    }
  };

  const handleDownloadXlsx = async () => {
    if (!selectedPR?.ris || downloadingXlsx) return;
    setDownloadingXlsx(true);

    try {
      const blob = await downloadRISXlsx(selectedPR.id);
      const risPart = sanitizeFilenamePart(selectedPR.ris.risNumber);
      const prPart = sanitizeFilenamePart(selectedPR.prNumber) || selectedPR.id;
      downloadBlobAsFile(
        blob,
        risPart ? `RIS-${risPart}.xlsx` : `RIS-PR-${prPart}.xlsx`,
      );
      notify.success('RIS XLSX downloaded successfully!');
    } catch (error: unknown) {
      notify.error(error instanceof Error ? error.message : 'Failed to download RIS XLSX.');
    } finally {
      setDownloadingXlsx(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!selectedPR?.ris || downloadingPdf || printingPdf) return;
    setDownloadingPdf(true);

    try {
      const blob = await downloadRISPdf(selectedPR.id);
      const risPart = sanitizeFilenamePart(selectedPR.ris.risNumber);
      const prPart = sanitizeFilenamePart(selectedPR.prNumber) || selectedPR.id;
      downloadBlobAsFile(
        blob,
        risPart ? `RIS-${risPart}.pdf` : `RIS-PR-${prPart}.pdf`,
      );
      notify.success('RIS PDF downloaded successfully!');
    } catch (error: unknown) {
      notify.error(error instanceof Error ? error.message : 'Failed to download RIS PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintOfficialPdf = async () => {
    if (!selectedPR?.ris || printingPdf || downloadingPdf) return;

    const previewWindow = openPdfPreviewWindow();
    if (!previewWindow) {
      notify.error('Allow pop-ups to open the official PDF for printing.');
      return;
    }

    setPrintingPdf(true);
    try {
      const blob = await downloadRISPdf(selectedPR.id);
      if (!showPdfBlobInPreview(previewWindow, blob)) {
        throw new Error('The PDF preview window was closed before the document opened.');
      }
      notify.success('Official RIS PDF opened for printing.');
    } catch (error: unknown) {
      previewWindow.close();
      notify.error(error instanceof Error ? error.message : 'Failed to open RIS PDF.');
    } finally {
      setPrintingPdf(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Requisition & Issue Slip</h2>
        {selectedPR && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={!selectedPR?.ris || downloadingPdf || printingPdf}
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
              disabled={!selectedPR?.ris || printingPdf || downloadingPdf}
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
              disabled={!selectedPR?.ris || downloadingXlsx}
              className="flex items-center space-x-2 bg-white border border-gray-200 hover:border-[#0F2D52] text-[#333333] hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:text-[#333333]"
            >
              {downloadingXlsx
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Download className="w-4 h-4" />}
              <span>{downloadingXlsx ? 'Downloading...' : 'Download XLSX'}</span>
            </button>
            <button onClick={handleSave} className="flex items-center space-x-2 bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all duration-300 shadow-sm">
              <Save className="w-4 h-4" />
              <span>Save RIS</span>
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
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Purpose</label>
                <input type="text" value={selectedPR.purpose} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Amount</label>
                <input type="text" value={`₱${selectedPR.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}`} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none font-medium" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-4 border-b border-gray-100 pb-2">RIS Specific Details</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Entity Name</label>
                <input type="text" value={risForm?.entityName || ''} onChange={(e) => handleRisChange('entityName', e.target.value)} placeholder="Entity Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Fund Cluster</label>
                <input type="text" value={risForm?.fundCluster || ''} onChange={(e) => handleRisChange('fundCluster', e.target.value)} placeholder="Fund Cluster" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Responsibility Center Code</label>
                <input type="text" value={risForm?.responsibilityCenterCode || ''} onChange={(e) => handleRisChange('responsibilityCenterCode', e.target.value)} placeholder="Responsibility Center Code" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">RIS No.</label>
                <input type="text" value={risForm?.risNumber || ''} onChange={(e) => handleRisChange('risNumber', e.target.value)} placeholder="Enter RIS Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
            </div>

            <h4 className="font-semibold text-[#0F2D52] mb-3">Signatories</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 border-b border-gray-100 pb-6 mb-6">
              
              {/* Requested By */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h5 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Requested by:</h5>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Signature</label>
                  <input type="text" readOnly placeholder="Digital Signature / Signed on Print" className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 outline-none text-gray-500 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Printed Name</label>
                  <input type="text" value={risForm?.requestedBy || ''} onChange={(e) => handleRisChange('requestedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Designation</label>
                  <input type="text" value={risForm?.requestedDesignation || ''} onChange={(e) => handleRisChange('requestedDesignation', e.target.value)} placeholder="Designation" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date</label>
                  <input type="date" value={risForm?.requestedDate || ''} onChange={(e) => handleRisChange('requestedDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
              </div>

              {/* Approved By */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h5 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Approved by:</h5>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Signature</label>
                  <input type="text" readOnly placeholder="Digital Signature / Signed on Print" className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 outline-none text-gray-500 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Printed Name</label>
                  <input type="text" value={risForm?.approvedBy || ''} onChange={(e) => handleRisChange('approvedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Designation</label>
                  <input type="text" value={risForm?.approvedDesignation || ''} onChange={(e) => handleRisChange('approvedDesignation', e.target.value)} placeholder="Designation" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date</label>
                  <input type="date" value={risForm?.approvedDate || ''} onChange={(e) => handleRisChange('approvedDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
              </div>

              {/* Issued By */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h5 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Issued by:</h5>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Signature</label>
                  <input type="text" readOnly placeholder="Digital Signature / Signed on Print" className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 outline-none text-gray-500 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Printed Name</label>
                  <input type="text" value={risForm?.issuedBy || ''} onChange={(e) => handleRisChange('issuedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Designation</label>
                  <input type="text" value={risForm?.issuedDesignation || ''} onChange={(e) => handleRisChange('issuedDesignation', e.target.value)} placeholder="Designation" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date</label>
                  <input type="date" value={risForm?.issuedDate || ''} onChange={(e) => handleRisChange('issuedDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
              </div>

              {/* Received By */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h5 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Received by:</h5>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Signature</label>
                  <input type="text" readOnly placeholder="Digital Signature / Signed on Print" className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 outline-none text-gray-500 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Printed Name</label>
                  <input type="text" value={risForm?.receivedBy || ''} onChange={(e) => handleRisChange('receivedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Designation</label>
                  <input type="text" value={risForm?.receivedDesignation || ''} onChange={(e) => handleRisChange('receivedDesignation', e.target.value)} placeholder="Designation" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date</label>
                  <input type="date" value={risForm?.receivedDate || ''} onChange={(e) => handleRisChange('receivedDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
              </div>
            </div>

            <h4 className="font-semibold text-[#0F2D52] mt-8 mb-3">Item List</h4>
            <div className="overflow-x-auto border border-gray-200 rounded-lg">
              <table className="w-full text-left min-w-[800px]">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="p-3 text-xs font-semibold text-gray-600 border-b">Stock No.</th>
                    <th className="p-3 text-xs font-semibold text-gray-600 border-b">Unit</th>
                    <th className="p-3 text-xs font-semibold text-gray-600 border-b">Description</th>
                    <th className="p-3 text-xs font-semibold text-gray-600 border-b text-center">Req. Qty</th>
                    <th className="p-3 text-xs font-semibold text-[#0F2D52] border-b text-center bg-[#F4C542]/10">Stock Available</th>
                    <th className="p-3 text-xs font-semibold text-[#0F2D52] border-b text-center bg-[#F4C542]/10">Issue Qty</th>
                    <th className="p-3 text-xs font-semibold text-[#0F2D52] border-b bg-[#F4C542]/10">Remarks</th>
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
                        <div className="flex items-center justify-center space-x-3">
                          <label className="flex items-center space-x-1 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={risForm?.items?.[item.id]?.stockAvailableYes || false}
                              onChange={(e) => {
                                handleRisItemChange(item.id, 'stockAvailableYes', e.target.checked);
                                if (e.target.checked) handleRisItemChange(item.id, 'stockAvailableNo', false);
                              }}
                              className="w-4 h-4 text-[#0F2D52] border-gray-300 rounded focus:ring-[#0F2D52]"
                            />
                            <span className="text-sm text-gray-700">Yes</span>
                          </label>
                          <label className="flex items-center space-x-1 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={risForm?.items?.[item.id]?.stockAvailableNo || false}
                              onChange={(e) => {
                                handleRisItemChange(item.id, 'stockAvailableNo', e.target.checked);
                                if (e.target.checked) handleRisItemChange(item.id, 'stockAvailableYes', false);
                              }}
                              className="w-4 h-4 text-[#0F2D52] border-gray-300 rounded focus:ring-[#0F2D52]"
                            />
                            <span className="text-sm text-gray-700">No</span>
                          </label>
                        </div>
                      </td>
                      <td className="p-3 text-center bg-[#F4C542]/5">
                        <input type="number" value={risForm?.items?.[item.id]?.issueQty ?? item.quantity} onChange={(e) => handleRisItemChange(item.id, 'issueQty', Number(e.target.value))} className="w-20 px-2 py-1 border border-gray-200 rounded text-center focus:border-[#0F2D52] outline-none" />
                      </td>
                      <td className="p-3 bg-[#F4C542]/5">
                        <input type="text" value={risForm?.items?.[item.id]?.remarks || ''} onChange={(e) => handleRisItemChange(item.id, 'remarks', e.target.value)} className="w-full px-2 py-1 border border-gray-200 rounded focus:border-[#0F2D52] outline-none" placeholder="Remarks..." />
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
