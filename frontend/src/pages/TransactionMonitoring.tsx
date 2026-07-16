import React, { useState, useEffect } from 'react';
import { Eye, Edit, FileText, Search, Database } from 'lucide-react';
import type { PurchaseRequest } from '../data/mockData';
import { getPurchaseRequests } from '../services/purchaseRequestService';
import PRModal from '../components/purchase-request/PRModal';
import TransactionViewModal from '../components/common/TransactionViewModal';

export default function TransactionMonitoring({ setActivePage }: { setActivePage?: (page: string) => void }) {
  const [purchaseRequests, setPurchaseRequests] = useState<PurchaseRequest[]>([]);
  const [viewingPR, setViewingPR] = useState<PurchaseRequest | null>(null);
  const [editingPR, setEditingPR] = useState<PurchaseRequest | null>(null);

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Draft': return 'bg-gray-100 text-gray-700';
      case 'Processing': return 'bg-blue-100 text-blue-700';
      case 'Waiting for OR': return 'bg-orange-100 text-orange-700';
      case 'Completed': return 'bg-green-100 text-green-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <div>
          <h2 className="text-2xl font-bold text-[#0F2D52]">Transaction Monitoring</h2>
          <p className="text-sm text-gray-500 mt-1">Master ledger for all procurement workflows.</p>
        </div>
      </div>

      <div className="flex flex-col xl:flex-row gap-4 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search PR No., Control No., Supplier..." 
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all"
          />
        </div>
        <div className="flex flex-wrap gap-4">
          <select className="px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333] bg-white">
            <option value="">Filter by Status</option>
            <option value="Draft">Draft</option>
            <option value="Processing">Processing</option>
            <option value="Waiting for OR">Waiting for OR</option>
            <option value="Completed">Completed</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-auto border border-gray-100 rounded-xl shadow-sm min-h-[300px] flex flex-col bg-white">
        {purchaseRequests.length > 0 ? (
          <table className="w-full text-left border-collapse min-w-[1200px]">
            <thead className="bg-[#F5F7FA] sticky top-0 z-10 shadow-sm">
              <tr>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Date</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">PR Number</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Control No.</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">RIS No.</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">OR No.</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">IAR No.</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Requestor</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200">Supplier</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Amount</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 text-center whitespace-nowrap">Status</th>
                <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 text-center whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody>
              {purchaseRequests.map((pr) => (
                <tr key={pr.id} className="hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0">
                  <td className="p-4 text-[#333333] whitespace-nowrap">{pr.date}</td>
                  <td className="p-4 font-medium text-[#0F2D52] whitespace-nowrap">{pr.prNumber}</td>
                  <td className="p-4 text-[#333333] whitespace-nowrap">{pr.pcv?.controlNumber || pr.controlNumber || ''}</td>
                  <td className="p-4 text-[#333333] whitespace-nowrap">{pr.ris?.risNumber || ''}</td>
                  <td className="p-4 text-[#333333] whitespace-nowrap">{pr.officialReceipt?.orNumber || ''}</td>
                  <td className="p-4 text-[#333333] whitespace-nowrap">{pr.iar?.iarNumber || ''}</td>
                  <td className="p-4 text-[#333333]">{pr.requestor}</td>
                  <td className="p-4 text-[#333333]">{pr.supplier}</td>
                  <td className="p-4 font-medium text-[#333333]">₱{pr.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                  <td className="p-4 text-center">
                    <span className={`inline-block px-3 py-1 text-xs font-bold rounded-full ${getStatusColor(pr.status)}`}>
                      {pr.status}
                    </span>
                  </td>
                  <td className="p-4 flex justify-center gap-2">
                    <button onClick={() => setViewingPR(pr)} className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="View">
                      <Eye className="w-4 h-4" />
                    </button>
                    <button onClick={() => setEditingPR(pr)} className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="Edit">
                      <Edit className="w-4 h-4" />
                    </button>
                    <div className="relative group">
                      <button className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors flex items-center" title="Documents">
                        <FileText className="w-4 h-4" />
                      </button>
                      <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-100 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20 overflow-hidden">
                        <button onClick={() => setActivePage?.('requisition-issue-slip')} className="block w-full text-left px-4 py-2 text-sm text-[#333333] hover:bg-gray-50 hover:text-[#0F2D52]">Create RIS</button>
                        <button onClick={() => setActivePage?.('petty-cash-voucher')} className="block w-full text-left px-4 py-2 text-sm text-[#333333] hover:bg-gray-50 hover:text-[#0F2D52]">Create PCV</button>
                        <button onClick={() => setActivePage?.('inspection-acceptance')} className="block w-full text-left px-4 py-2 text-sm text-[#333333] hover:bg-gray-50 hover:text-[#0F2D52]">Create IAR</button>
                        <button onClick={() => setActivePage?.('official-receipt')} className="block w-full text-left px-4 py-2 text-sm text-[#333333] hover:bg-gray-50 hover:text-[#0F2D52]">Create OR</button>
                      </div>
                    </div>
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

      {editingPR && <PRModal prToEdit={editingPR} onClose={() => setEditingPR(null)} />}
      {viewingPR && <TransactionViewModal transaction={viewingPR} onClose={() => setViewingPR(null)} />}
    </div>
  );
}
