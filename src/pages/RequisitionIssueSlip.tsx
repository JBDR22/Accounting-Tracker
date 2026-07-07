import { useState } from 'react';
import { Plus, Eye, Edit, Trash2, FileText, Search, Printer } from 'lucide-react';
import RISModal from '../components/requisition-issue-slip/RISModal';

// ==========================================
// DUMMY DATA
// ==========================================
const DUMMY_RIS_DATA = [
  { id: 1, risNumber: 'RIS-2026-07-001', date: '2026-07-05', division: 'Administrative', office: 'HR Dept', purpose: 'Issuance of Office Supplies for Q3' },
  { id: 2, risNumber: 'RIS-2026-07-002', date: '2026-07-08', division: 'Finance', office: 'Accounting', purpose: 'Replacement of defective calculators' },
  { id: 3, risNumber: 'RIS-2026-07-003', date: '2026-07-10', division: 'Operations', office: 'Logistics', purpose: 'Issuance of PPE and safety gear' },
];

export default function RequisitionIssueSlip() {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="flex flex-col h-full space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
        <h2 className="text-2xl font-bold text-[#0F2D52]">Requisition & Issue Slip</h2>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center space-x-2 bg-[#0F2D52] hover:bg-[#F4C542] text-white hover:text-[#0F2D52] font-semibold py-2.5 px-5 rounded-lg transition-all duration-300 shadow-sm"
        >
          <Plus className="w-5 h-5" />
          <span>New RIS</span>
        </button>
      </div>

      <div className="flex flex-col xl:flex-row gap-4 shrink-0">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search RIS No. or Purpose..." 
            className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all"
          />
        </div>
        <div className="flex flex-wrap gap-4">
          <input type="date" className="px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333]" />
          <select className="px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333] bg-white">
            <option value="">Filter by Status</option>
            <option value="pending">Pending</option>
            <option value="issued">Issued</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <select className="px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333] bg-white">
            <option value="">Filter by Division</option>
            <option value="admin">Administrative</option>
            <option value="finance">Finance</option>
            <option value="operations">Operations</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-auto border border-gray-100 rounded-xl shadow-sm min-h-[300px]">
        <table className="w-full text-left border-collapse min-w-[900px]">
          <thead className="bg-[#F5F7FA] sticky top-0 z-10 shadow-sm">
            <tr>
              <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">RIS No.</th>
              <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Date</th>
              <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 whitespace-nowrap">Division / Office</th>
              <th className="p-4 font-semibold text-[#333333] border-b border-gray-200">Purpose</th>
              <th className="p-4 font-semibold text-[#333333] border-b border-gray-200 text-center whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody>
            {DUMMY_RIS_DATA.map((ris) => (
              <tr key={ris.id} className="hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-0">
                <td className="p-4 font-medium text-[#0F2D52]">
                  <div className="flex items-center space-x-2">
                    <FileText className="w-4 h-4 text-gray-400 group-hover:text-[#F4C542] transition-colors" />
                    <span>{ris.risNumber}</span>
                  </div>
                </td>
                <td className="p-4 text-[#333333]">{ris.date}</td>
                <td className="p-4 text-[#333333]">
                  <div className="font-medium">{ris.division}</div>
                  <div className="text-xs text-gray-500">{ris.office}</div>
                </td>
                <td className="p-4 text-[#333333]">{ris.purpose}</td>
                <td className="p-4 flex justify-center gap-2">
                  <button className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="View"><Eye className="w-4 h-4" /></button>
                  <button className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="Edit"><Edit className="w-4 h-4" /></button>
                  <button className="p-2 text-[#0F2D52] hover:bg-[#F4C542]/20 hover:text-[#0F2D52] rounded transition-colors" title="Print"><Printer className="w-4 h-4" /></button>
                  <button className="p-2 text-[#C62828] hover:bg-red-50 rounded transition-colors" title="Delete"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isModalOpen && <RISModal onClose={() => setIsModalOpen(false)} />}
    </div>
  );
}
