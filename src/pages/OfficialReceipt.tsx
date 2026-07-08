import React, { useState, useEffect } from 'react';
import { Save, Printer, Search } from 'lucide-react';
import { getPurchaseRequests, updatePurchaseRequest } from '../services/purchaseRequestService';
import type { PurchaseRequest, ORData } from '../data/mockData';
import { notify } from '../utils/notify';

export default function OfficialReceipt() {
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

  const [orForm, setOrForm] = useState<ORData | null>(null);

  useEffect(() => {
    if (selectedPR) {
      if (selectedPR.officialReceipt) {
        setOrForm(selectedPR.officialReceipt);
      } else {
        setOrForm({
          orNumber: '',
          supplier: selectedPR.supplier || '',
          amount: selectedPR.amount || 0,
          receiptDate: '',
          paymentMethod: 'cash',
          remarks: '',
          fundCluster: '',
          dateReceived: '',
          draweeBank: '',
          checkNumber: '',
          collectingOfficer: ''
        });
      }
    } else {
      setOrForm(null);
    }
  }, [selectedPRId, purchaseRequests]);

  const handleOrChange = (field: keyof ORData, value: string | number) => {
    if (orForm) {
      setOrForm({ ...orForm, [field]: value });
    }
  };

  const handleSave = () => {
    if (!selectedPR || !orForm) return;

    if (!orForm.orNumber.trim()) {
      notify.warning('OR Number is required.');
      return;
    }

    const updatedPR = {
      ...selectedPR,
      officialReceipt: orForm
    };

    updatePurchaseRequest(selectedPR.id, updatedPR);
    notify.success('Official Receipt saved successfully!');
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Official Receipt</h2>
        {selectedPR && (
          <div className="flex space-x-2">
            <button className="flex items-center space-x-2 bg-white border border-gray-200 hover:border-[#0F2D52] text-[#333333] hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm">
              <Printer className="w-4 h-4" />
              <span>Print</span>
            </button>
            <button onClick={handleSave} className="flex items-center space-x-2 bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all duration-300 shadow-sm">
              <Save className="w-4 h-4" />
              <span>Save OR</span>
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
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Payor / Supplier</label>
                <input type="text" value={selectedPR.supplier} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Nature of Collection / Purpose</label>
                <input type="text" value={selectedPR.purpose} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total PR Amount</label>
                <input type="text" value={`₱${selectedPR.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}`} readOnly className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-600 focus:outline-none font-medium" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
            <h3 className="text-lg font-bold text-[#0F2D52] mb-4 border-b border-gray-100 pb-2">Official Receipt Specific Details</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">OR Number</label>
                <input type="text" value={orForm?.orNumber || ''} onChange={(e) => handleOrChange('orNumber', e.target.value)} placeholder="Enter OR Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">OR Date</label>
                <input type="date" value={orForm?.receiptDate || ''} onChange={(e) => handleOrChange('receiptDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Fund Cluster</label>
                <input type="text" value={orForm?.fundCluster || ''} onChange={(e) => handleOrChange('fundCluster', e.target.value)} placeholder="Enter Fund Cluster" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
              {/* Payment Section */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h4 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Payment Details</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="col-span-2">
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Mode of Payment</label>
                    <select value={orForm?.paymentMethod || 'cash'} onChange={(e) => handleOrChange('paymentMethod', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white text-[#333333]">
                      <option value="cash">Cash</option>
                      <option value="check">Check</option>
                      <option value="money_order">Money Order</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Amount Received</label>
                    <input type="number" value={orForm?.amount ?? (selectedPR.amount || 0)} onChange={(e) => handleOrChange('amount', Number(e.target.value))} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date Received</label>
                    <input type="date" value={orForm?.dateReceived || ''} onChange={(e) => handleOrChange('dateReceived', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white text-[#333333]" />
                  </div>
                </div>
              </div>

              {/* Check Details Section */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h4 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Check Details (If Applicable)</h4>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Drawee Bank</label>
                  <input type="text" value={orForm?.draweeBank || ''} onChange={(e) => handleOrChange('draweeBank', e.target.value)} placeholder="Bank Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Check Number</label>
                  <input type="text" value={orForm?.checkNumber || ''} onChange={(e) => handleOrChange('checkNumber', e.target.value)} placeholder="Enter Check No." className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" />
                </div>
              </div>
            </div>

            <div className="mt-4">
              <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Collecting Officer</label>
              <input type="text" value={orForm?.collectingOfficer || ''} onChange={(e) => handleOrChange('collectingOfficer', e.target.value)} placeholder="Name of Collecting Officer" className="w-full md:w-1/2 px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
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
