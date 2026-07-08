import React, { useState, useEffect } from 'react';
import { Save, Printer, Search } from 'lucide-react';
import { getPurchaseRequests, updatePurchaseRequest } from '../services/purchaseRequestService';
import type { PurchaseRequest, RISData, RISItemData } from '../data/mockData';
import { notify } from '../utils/notify';

export default function RequisitionIssueSlip() {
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

  const [risForm, setRisForm] = useState<RISData | null>(null);

  useEffect(() => {
    if (selectedPR) {
      if (selectedPR.ris) {
        setRisForm(selectedPR.ris);
      } else {
        const initialItems: Record<string, RISItemData> = {};
        selectedPR.items.forEach(item => {
          initialItems[item.id] = { stockAvailable: 'Yes', issueQty: item.quantity, remarks: '' };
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
          items: initialItems
        });
      }
    } else {
      setRisForm(null);
    }
  }, [selectedPRId, purchaseRequests]);

  const handleRisChange = (field: keyof RISData, value: string) => {
    if (risForm) {
      setRisForm({ ...risForm, [field]: value });
    }
  };

  const handleRisItemChange = (itemId: string, field: keyof RISItemData, value: string | number) => {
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

  const handleSave = () => {
    if (!selectedPR || !risForm) return;
    
    if (!risForm.risNumber.trim()) {
      notify.warning('RIS Number is required.');
      return;
    }

    const updatedPR = {
      ...selectedPR,
      ris: risForm
    };

    updatePurchaseRequest(selectedPR.id, updatedPR);
    notify.success('RIS saved successfully!');
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Requisition & Issue Slip</h2>
        {selectedPR && (
          <div className="flex space-x-2">
            <button className="flex items-center space-x-2 bg-white border border-gray-200 hover:border-[#0F2D52] text-[#333333] hover:text-[#0F2D52] font-semibold py-2 px-4 rounded-lg transition-all shadow-sm">
              <Printer className="w-4 h-4" />
              <span>Print</span>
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
            
            <div className="mb-6">
              <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">RIS Number</label>
              <input type="text" value={risForm?.risNumber || ''} onChange={(e) => handleRisChange('risNumber', e.target.value)} placeholder="Enter RIS Number" className="w-full md:w-1/3 px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Requested By</label>
                <input type="text" value={risForm?.requestedBy || ''} onChange={(e) => handleRisChange('requestedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Requested Date</label>
                <input type="date" value={risForm?.requestedDate || ''} onChange={(e) => handleRisChange('requestedDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Approved By</label>
                <input type="text" value={risForm?.approvedBy || ''} onChange={(e) => handleRisChange('approvedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Approved Date</label>
                <input type="date" value={risForm?.approvedDate || ''} onChange={(e) => handleRisChange('approvedDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Issued By</label>
                <input type="text" value={risForm?.issuedBy || ''} onChange={(e) => handleRisChange('issuedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Issued Date</label>
                <input type="date" value={risForm?.issuedDate || ''} onChange={(e) => handleRisChange('issuedDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Received By</label>
                <input type="text" value={risForm?.receivedBy || ''} onChange={(e) => handleRisChange('receivedBy', e.target.value)} placeholder="Name" className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Received Date</label>
                <input type="date" value={risForm?.receivedDate || ''} onChange={(e) => handleRisChange('receivedDate', e.target.value)} className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none" />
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
                        <select value={risForm?.items?.[item.id]?.stockAvailable || 'Yes'} onChange={(e) => handleRisItemChange(item.id, 'stockAvailable', e.target.value)} className="w-20 px-2 py-1 border border-gray-200 rounded text-center focus:border-[#0F2D52] outline-none bg-white">
                          <option value="Yes">Yes</option>
                          <option value="No">No</option>
                        </select>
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
