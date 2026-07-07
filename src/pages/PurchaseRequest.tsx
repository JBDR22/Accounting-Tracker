import React, { useState } from 'react';
import { Plus, Search, Eye, Edit, Trash2, Printer } from 'lucide-react';
import PRModal from '../components/purchase-request/PRModal';

const DUMMY_PR_DATA = [
  { id: 1, prNumber: 'PR-2026-07-001', date: '2026-07-01', division: 'Administrative', office: 'HR Dept', purpose: 'Q3 Office Supplies Replenishment' },
  { id: 2, prNumber: 'PR-2026-07-002', date: '2026-07-03', division: 'Finance', office: 'Accounting', purpose: 'Procurement of New Laptops' },
  { id: 3, prNumber: 'PR-2026-07-005', date: '2026-07-06', division: 'Operations', office: 'Logistics', purpose: 'Vehicle Maintenance Tools' },
];

export default function PurchaseRequest() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Purchase Request</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center space-x-2 bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-2.5 px-5 rounded-lg transition-all duration-300 shadow-sm"
        >
          <Plus className="w-5 h-5" />
          <span>New Purchase Request</span>
        </button>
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
      <div className="flex-1 overflow-auto border border-gray-100 rounded-xl shadow-sm min-h-[300px]">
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
            {DUMMY_PR_DATA.map((pr) => (
              <tr key={pr.id} className="hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0">
                <td className="p-4 font-medium text-[#0F2D52]">{pr.prNumber}</td>
                <td className="p-4 text-[#333333]">{pr.date}</td>
                <td className="p-4 text-[#333333]">
                  <div className="font-medium">{pr.division}</div>
                  <div className="text-xs text-gray-500">{pr.office}</div>
                </td>
                <td className="p-4 text-[#333333]">{pr.purpose}</td>
                <td className="p-4 flex justify-center gap-2">
                  <button className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="View">
                    <Eye className="w-4 h-4" />
                  </button>
                  <button className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="Edit">
                    <Edit className="w-4 h-4" />
                  </button>
                  <button className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="Print">
                    <Printer className="w-4 h-4" />
                  </button>
                  <button className="p-2 text-[#C62828] hover:bg-red-50 rounded transition-colors" title="Delete">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* New PR Modal */}
      {isModalOpen && <PRModal onClose={() => setIsModalOpen(false)} />}
    </div>
  );
}