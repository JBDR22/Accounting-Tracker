import React, { useState, useEffect } from 'react';
import { Download, Loader2, Save, Printer, Search } from 'lucide-react';
import { downloadPCVPdf, downloadPCVXlsx, getPurchaseRequests, updatePurchaseRequest } from '../services/purchaseRequestService';
import type { PurchaseRequest, PCVData } from '../types';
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
    .replace(/-+/g, '-');
}

export default function PettyCashVoucher() {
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

  const [pcvForm, setPcvForm] = useState<PCVData | null>(null);

  useEffect(() => {
    if (selectedPR) {
      if (selectedPR.pcv) {
        setPcvForm(selectedPR.pcv);
      } else {
        setPcvForm({
          controlNumber: '',
          payee: selectedPR.supplier || '',
          particulars: selectedPR.purpose || '',
          amount: selectedPR.amount || 0,
          date: '',
          explanation: '',
          supportingDocuments: '',
          paymentInformation: '',
          responsibilityCenterCode: '',
          preparedBy: '',
          approvedBy: '',
          receivedBy: '',
          entityName: 'DICT',
          fundCluster: '',
          address: '',
          totalAmountGranted: 0,
          totalAmountPaidPerOR: 0,
          amountRefundedReimbursed: 0,
          requestedBy: '',
          paidBy: '',
          cashReceivedBy: '',
          receivedRefund: false,
          reimbursementPaid: false,
          liquidationSubmitted: false,
          pettyCashCustodian: '',
          reimbursementReceivedBy: '',
          dateOfRequest: '',
          dateOfLiquidation: ''
        });
      }
    } else {
      setPcvForm(null);
    }
  }, [selectedPR]);

  const handlePcvChange = (field: keyof PCVData, value: string) => {
    if (pcvForm) {
      setPcvForm({ ...pcvForm, [field]: value });
    }
  };

  const handleSave = async () => {
    if (!selectedPR || !pcvForm) return;

    if (!pcvForm.controlNumber.trim()) {
      notify.warning('Control Number is required.');
      return;
    }

    const updatedPR = {
      ...selectedPR,
      pcv: pcvForm,
      controlNumber: pcvForm.controlNumber
    };

    try {
      await updatePurchaseRequest(selectedPR.id, updatedPR);
      notify.success('PCV saved successfully!');
    } catch (error: any) {
      notify.error(error.message || 'Failed to save PCV.');
    }
  };

  const handleDownloadXlsx = async () => {
    if (!selectedPR?.pcv || downloadingXlsx) return;

    setDownloadingXlsx(true);

    try {
      const blob = await downloadPCVXlsx(selectedPR.id);
      const controlPart = sanitizeFilenamePart(selectedPR.pcv.controlNumber);
      const prPart = sanitizeFilenamePart(selectedPR.prNumber);
      downloadBlobAsFile(
        blob,
        controlPart
          ? `PCV-${controlPart}.xlsx`
          : `PCV-PR-${prPart || selectedPR.id}.xlsx`,
      );
    } catch (error: any) {
      notify.error(error.message || 'Failed to download PCV XLSX.');
    } finally {
      setDownloadingXlsx(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (!selectedPR?.pcv || downloadingPdf || printingPdf) return;

    setDownloadingPdf(true);

    try {
      const blob = await downloadPCVPdf(selectedPR.id);
      const controlPart = sanitizeFilenamePart(selectedPR.pcv.controlNumber);
      const prPart = sanitizeFilenamePart(selectedPR.prNumber);
      downloadBlobAsFile(
        blob,
        controlPart
          ? `PCV-${controlPart}.pdf`
          : `PCV-PR-${prPart || selectedPR.id}.pdf`,
      );
      notify.success('PCV PDF downloaded successfully!');
    } catch (error: unknown) {
      notify.error(error instanceof Error ? error.message : 'Failed to download PCV PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handlePrintOfficialPdf = async () => {
    if (!selectedPR?.pcv || printingPdf || downloadingPdf) return;

    const previewWindow = openPdfPreviewWindow();
    if (!previewWindow) {
      notify.error('Allow pop-ups to open the official PDF for printing.');
      return;
    }

    setPrintingPdf(true);
    try {
      const blob = await downloadPCVPdf(selectedPR.id);
      if (!showPdfBlobInPreview(previewWindow, blob)) {
        throw new Error('The PDF preview window was closed before the document opened.');
      }
      notify.success('Official PCV PDF opened for printing.');
    } catch (error: unknown) {
      previewWindow.close();
      notify.error(error instanceof Error ? error.message : 'Failed to open PCV PDF.');
    } finally {
      setPrintingPdf(false);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Petty Cash Voucher</h2>
        {selectedPR && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={!selectedPR?.pcv || downloadingPdf || printingPdf}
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
              disabled={!selectedPR?.pcv || printingPdf || downloadingPdf}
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
              disabled={!selectedPR?.pcv || downloadingXlsx}
              className="flex items-center space-x-2 bg-white border border-gray-200 hover:border-[#0F2D52] text-[#333333] hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-gray-200 disabled:hover:text-[#333333]"
            >
              {downloadingXlsx
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Download className="w-4 h-4" />}
              <span>{downloadingXlsx ? 'Downloading...' : 'Download XLSX'}</span>
            </button>
            <button onClick={handleSave} className="flex items-center space-x-2 bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all duration-300 shadow-sm">
              <Save className="w-4 h-4" />
              <span>Save PCV</span>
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
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Payee / Supplier</label>
                <input type="text" value={selectedPR.supplier} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Particulars / Purpose</label>
                <input type="text" value={selectedPR.purpose} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Amount</label>
                <input type="text" value={`₱${selectedPR.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}`} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none font-medium" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-4 border-b border-gray-100 pb-2">PCV Specific Details</h3>
            
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">No.</label>
                  <input type="text" value={pcvForm?.controlNumber || ''} onChange={(e) => handlePcvChange('controlNumber', e.target.value)} placeholder="PCV Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date</label>
                  <input type="date" value={pcvForm?.date || ''} onChange={(e) => handlePcvChange('date', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Entity Name</label>
                  <input type="text" value={pcvForm?.entityName || ''} onChange={(e) => handlePcvChange('entityName', e.target.value)} placeholder="Entity Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Fund Cluster</label>
                  <input type="text" value={pcvForm?.fundCluster || ''} onChange={(e) => handlePcvChange('fundCluster', e.target.value)} placeholder="Fund Cluster" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Responsibility Center Code</label>
                  <input type="text" value={pcvForm?.responsibilityCenterCode || ''} onChange={(e) => handlePcvChange('responsibilityCenterCode', e.target.value)} placeholder="Enter Code" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Payee/Office</label>
                  <input type="text" value={pcvForm?.payee || ''} onChange={(e) => handlePcvChange('payee', e.target.value)} placeholder="Payee/Office" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Address</label>
                  <input type="text" value={pcvForm?.address || ''} onChange={(e) => handlePcvChange('address', e.target.value)} placeholder="Address" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                </div>
              </div>

              <div className="border-t border-gray-100 pt-6">
                <h4 className="text-md font-bold text-[#0F2D52] mb-4">I. To be filled out upon request</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">A. Requested by</label>
                    <input type="text" value={pcvForm?.requestedBy || ''} onChange={(e) => handlePcvChange('requestedBy', e.target.value)} placeholder="Name of Requestor" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Approved by</label>
                    <input type="text" value={pcvForm?.approvedBy || ''} onChange={(e) => handlePcvChange('approvedBy', e.target.value)} placeholder="Name of Immediate Supervisor" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">B. Paid by</label>
                    <input type="text" value={pcvForm?.paidBy || ''} onChange={(e) => handlePcvChange('paidBy', e.target.value)} placeholder="Petty Cash Custodian" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Cash Received by</label>
                    <input type="text" value={pcvForm?.cashReceivedBy || ''} onChange={(e) => handlePcvChange('cashReceivedBy', e.target.value)} placeholder="Payee" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date of Request</label>
                    <input type="date" value={pcvForm?.dateOfRequest || ''} onChange={(e) => handlePcvChange('dateOfRequest', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-100 pt-6">
                <h4 className="text-md font-bold text-[#0F2D52] mb-4">II. To be filled out upon liquidation</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Total Amount Granted</label>
                    <input type="number" value={pcvForm?.totalAmountGranted || ''} onChange={(e) => handlePcvChange('totalAmountGranted', e.target.value as any)} placeholder="Amount" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Total Amount Paid per OR/Invoice No.</label>
                    <input type="number" value={pcvForm?.totalAmountPaidPerOR || ''} onChange={(e) => handlePcvChange('totalAmountPaidPerOR', e.target.value as any)} placeholder="Amount" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Amount Refunded / (Reimbursed)</label>
                    <input type="number" value={pcvForm?.amountRefundedReimbursed || ''} onChange={(e) => handlePcvChange('amountRefundedReimbursed', e.target.value as any)} placeholder="Amount" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-6">
                  <div>
                    <h5 className="text-sm font-semibold text-[#333333] mb-3">C.</h5>
                    <div className="flex flex-col space-y-3 mb-4">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input type="checkbox" checked={pcvForm?.receivedRefund || false} onChange={(e) => handlePcvChange('receivedRefund', e.target.checked as any)} className="w-4 h-4 text-[#0F2D52] rounded focus:ring-[#0F2D52]" />
                        <span className="text-sm text-gray-700 font-medium">Received Refund</span>
                      </label>
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input type="checkbox" checked={pcvForm?.reimbursementPaid || false} onChange={(e) => handlePcvChange('reimbursementPaid', e.target.checked as any)} className="w-4 h-4 text-[#0F2D52] rounded focus:ring-[#0F2D52]" />
                        <span className="text-sm text-gray-700 font-medium">Reimbursement Paid</span>
                      </label>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Petty Cash Custodian</label>
                      <input type="text" value={pcvForm?.pettyCashCustodian || ''} onChange={(e) => handlePcvChange('pettyCashCustodian', e.target.value)} placeholder="Signature over Printed Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                    </div>
                  </div>
                  <div>
                    <h5 className="text-sm font-semibold text-[#333333] mb-3">D.</h5>
                    <div className="flex flex-col space-y-3 mb-4">
                      <label className="flex items-center space-x-2 cursor-pointer">
                        <input type="checkbox" checked={pcvForm?.liquidationSubmitted || false} onChange={(e) => handlePcvChange('liquidationSubmitted', e.target.checked as any)} className="w-4 h-4 text-[#0F2D52] rounded focus:ring-[#0F2D52]" />
                        <span className="text-sm text-gray-700 font-medium">Liquidation Submitted</span>
                      </label>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Reimbursement Received by</label>
                        <input type="text" value={pcvForm?.reimbursementReceivedBy || ''} onChange={(e) => handlePcvChange('reimbursementReceivedBy', e.target.value)} placeholder="Payee Signature over Printed Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date of Liquidation</label>
                        <input type="date" value={pcvForm?.dateOfLiquidation || ''} onChange={(e) => handlePcvChange('dateOfLiquidation', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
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
