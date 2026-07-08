import React, { useState, useEffect } from 'react';
import { Save, Printer, Search } from 'lucide-react';
import { getPurchaseRequests, updatePurchaseRequest } from '../services/purchaseRequestService';
import type { PurchaseRequest, IARData, IARItemData } from '../data/mockData';
import { notify } from '../utils/notify';

export default function InspectionAcceptanceReport() {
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
          items: initialItems
        });
      }
    } else {
      setIarForm(null);
    }
  }, [selectedPRId, purchaseRequests]);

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

  const handleSave = () => {
    if (!selectedPR || !iarForm) return;

    if (!iarForm.iarNumber.trim()) {
      notify.warning('IAR Number is required.');
      return;
    }

    const updatedPR = {
      ...selectedPR,
      iar: iarForm
    };

    updatePurchaseRequest(selectedPR.id, updatedPR);
    notify.success('IAR saved successfully!');
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Inspection & Acceptance Report</h2>
        {selectedPR && (
          <div className="flex space-x-2">
            <button className="flex items-center space-x-2 bg-white border border-gray-200 hover:border-[#0F2D52] text-[#333333] hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm">
              <Printer className="w-4 h-4" />
              <span>Print</span>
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
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">IAR Number</label>
                <input type="text" value={iarForm?.iarNumber || ''} onChange={(e) => handleIarChange('iarNumber', e.target.value)} placeholder="Enter IAR Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Invoice Number</label>
                <input type="text" value={iarForm?.invoiceNumber || ''} onChange={(e) => handleIarChange('invoiceNumber', e.target.value)} placeholder="Enter Invoice Number" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date Received</label>
                <input type="date" value={iarForm?.dateReceived || ''} onChange={(e) => handleIarChange('dateReceived', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date Inspected</label>
                <input type="date" value={iarForm?.inspectionDate || ''} onChange={(e) => handleIarChange('inspectionDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-[#333333]" />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-6">
              {/* Inspection Section */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h4 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Inspection</h4>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Inspected By</label>
                  <input type="text" value={iarForm?.inspectionOfficer || ''} onChange={(e) => handleIarChange('inspectionOfficer', e.target.value)} placeholder="Inspector Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Inspection Details</label>
                  <select value={iarForm?.inspectionDetails || ''} onChange={(e) => handleIarChange('inspectionDetails', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white text-[#333333]">
                    <option value="">-- Select Status --</option>
                    <option value="verified">Inspected, verified and found in order as to quantity and specifications</option>
                    <option value="incomplete">Inspected but incomplete quantity</option>
                    <option value="defective">Inspected with defective specifications</option>
                  </select>
                </div>
              </div>

              {/* Acceptance Section */}
              <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
                <h4 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Acceptance</h4>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Accepted By</label>
                  <input type="text" value={iarForm?.acceptanceOfficer || ''} onChange={(e) => handleIarChange('acceptanceOfficer', e.target.value)} placeholder="Property Officer Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Acceptance Details</label>
                  <select value={iarForm?.acceptanceDetails || ''} onChange={(e) => handleIarChange('acceptanceDetails', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white text-[#333333]">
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
                    <th className="p-3 text-xs font-semibold text-gray-600 border-b">Stock No.</th>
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
