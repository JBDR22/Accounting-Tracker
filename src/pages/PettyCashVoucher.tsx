import React, { useState, useEffect } from 'react';
import { Save, Printer, Search } from 'lucide-react';
import { getPurchaseRequests, updatePurchaseRequest } from '../services/purchaseRequestService';
import type { PurchaseRequest, PCVData } from '../data/mockData';
import { notify } from '../utils/notify';

export default function PettyCashVoucher() {
  const [selectedPRId, setSelectedPRId] = useState<string>('');
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([]);

  useEffect(() => {
    const loadPRs = () => {
      setPurchaseRequests(getPurchaseRequests());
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
          receivedBy: ''
        });
      }
    } else {
      setPcvForm(null);
    }
  }, [selectedPRId, purchaseRequests]);

  const handlePcvChange = (field: keyof PCVData, value: string) => {
    if (pcvForm) {
      setPcvForm({ ...pcvForm, [field]: value });
    }
  };

  const handleSave = () => {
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

    updatePurchaseRequest(selectedPR.id, updatedPR);
    notify.success('PCV saved successfully!');
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Petty Cash Voucher</h2>
        {selectedPR && (
          <div className="flex space-x-2">
            <button className="flex items-center space-x-2 bg-white border border-gray-200 hover:border-[#0F2D52] text-[#333333] hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm">
              <Printer className="w-4 h-4" />
              <span>Print</span>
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
        <div className="relative">
          <select 
            value={selectedPRId}
            onChange={(e) => setSelectedPRId(e.target.value)}
            className="w-full pl-4 pr-10 py-3 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333] bg-white appearance-none"
          >
            <option value="">-- Select a Purchase Request --</option>
            {purchaseRequests.map(pr => (
              <option key={pr.id} value={pr.id}>
                {pr.prNumber} - {pr.requestor}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
            <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
          </div>
        </div>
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
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Control Number</label>
                <input type="text" value={pcvForm?.controlNumber || ''} onChange={(e) => handlePcvChange('controlNumber', e.target.value)} placeholder="Enter Control Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date Paid</label>
                <input type="date" value={pcvForm?.date || ''} onChange={(e) => handlePcvChange('date', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Payment Information (e.g. Check No., Cash)</label>
                <input type="text" value={pcvForm?.paymentInformation || ''} onChange={(e) => handlePcvChange('paymentInformation', e.target.value)} placeholder="Enter Payment Info" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Responsibility Center Code</label>
                <input type="text" value={pcvForm?.responsibilityCenterCode || ''} onChange={(e) => handlePcvChange('responsibilityCenterCode', e.target.value)} placeholder="Enter Code" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Prepared By</label>
                <input type="text" value={pcvForm?.preparedBy || ''} onChange={(e) => handlePcvChange('preparedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Approved By</label>
                <input type="text" value={pcvForm?.approvedBy || ''} onChange={(e) => handlePcvChange('approvedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Received By (Signature over Printed Name)</label>
                <input type="text" value={pcvForm?.receivedBy || ''} onChange={(e) => handlePcvChange('receivedBy', e.target.value)} placeholder="Name of Receiver" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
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
