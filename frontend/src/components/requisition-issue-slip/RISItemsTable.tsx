import { Plus, Trash2 } from 'lucide-react';

interface RISItem {
  id: number;
  stockNo: string;
  unit: string;
  description: string;
  reqQuantity: string;
  stockAvailable: 'yes' | 'no' | null;
  issueQuantity: string;
  remarks: string;
}

interface RISItemsTableProps {
  items: RISItem[];
  updateItem: (id: number, field: string, value: any) => void;
  handleRemoveItem: (id: number) => void;
  handleAddItem: () => void;
}

export default function RISItemsTable({ items, updateItem, handleRemoveItem, handleAddItem }: RISItemsTableProps) {
  return (
    <section>
      <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">2. Requisition and Issue Details</h4>
      <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm bg-white">
        <table className="w-full text-left border-collapse min-w-[1000px]">
          <thead className="bg-[#F5F7FA]">
            <tr>
              <th colSpan={4} className="p-2 text-center font-bold text-[#0F2D52] border-b border-r border-gray-200 bg-[#E8EDF2]">Requisition</th>
              <th colSpan={2} className="p-2 text-center font-bold text-[#0F2D52] border-b border-r border-gray-200 bg-[#E8EDF2]">Stock Available</th>
              <th colSpan={2} className="p-2 text-center font-bold text-[#0F2D52] border-b border-r border-gray-200 bg-[#E8EDF2]">Issue</th>
              <th rowSpan={2} className="p-2 text-center font-semibold text-[#333333] border-b border-gray-200 w-16 align-middle">Action</th>
            </tr>
            <tr>
              <th className="p-2.5 font-semibold text-[#333333] text-sm border-b border-r border-gray-200 w-32">Stock No.</th>
              <th className="p-2.5 font-semibold text-[#333333] text-sm border-b border-r border-gray-200 w-24">Unit</th>
              <th className="p-2.5 font-semibold text-[#333333] text-sm border-b border-r border-gray-200">Description</th>
              <th className="p-2.5 font-semibold text-[#333333] text-sm border-b border-r border-gray-200 w-24 text-center">Quantity</th>
              <th className="p-2.5 font-semibold text-[#333333] text-sm border-b border-r border-gray-200 w-16 text-center">Yes</th>
              <th className="p-2.5 font-semibold text-[#333333] text-sm border-b border-r border-gray-200 w-16 text-center">No</th>
              <th className="p-2.5 font-semibold text-[#333333] text-sm border-b border-r border-gray-200 w-24 text-center">Quantity</th>
              <th className="p-2.5 font-semibold text-[#333333] text-sm border-b border-r border-gray-200 w-48">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                <td className="p-1.5 border-r border-gray-100">
                  <input type="text" value={item.stockNo} onChange={(e) => updateItem(item.id, 'stockNo', e.target.value)} className="w-full p-2 border border-gray-200 rounded focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="Stk No." />
                </td>
                <td className="p-1.5 border-r border-gray-100">
                  <input type="text" value={item.unit} onChange={(e) => updateItem(item.id, 'unit', e.target.value)} className="w-full p-2 border border-gray-200 rounded focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="Unit" />
                </td>
                <td className="p-1.5 border-r border-gray-100">
                  <input type="text" value={item.description} onChange={(e) => updateItem(item.id, 'description', e.target.value)} className="w-full p-2 border border-gray-200 rounded focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="Description" />
                </td>
                <td className="p-1.5 border-r border-gray-100">
                  <input type="number" min="1" value={item.reqQuantity} onChange={(e) => updateItem(item.id, 'reqQuantity', e.target.value)} className="w-full p-2 border border-gray-200 rounded focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all text-center" placeholder="0" />
                </td>
                <td className="p-1.5 border-r border-gray-100 text-center">
                  <input type="radio" name={`stock-${item.id}`} checked={item.stockAvailable === 'yes'} onChange={() => updateItem(item.id, 'stockAvailable', 'yes')} className="w-4 h-4 text-[#0F2D52] focus:ring-[#0F2D52] cursor-pointer" />
                </td>
                <td className="p-1.5 border-r border-gray-100 text-center">
                  <input type="radio" name={`stock-${item.id}`} checked={item.stockAvailable === 'no'} onChange={() => updateItem(item.id, 'stockAvailable', 'no')} className="w-4 h-4 text-[#C62828] focus:ring-[#C62828] cursor-pointer" />
                </td>
                <td className="p-1.5 border-r border-gray-100">
                  <input type="number" min="0" value={item.issueQuantity} onChange={(e) => updateItem(item.id, 'issueQuantity', e.target.value)} className="w-full p-2 border border-gray-200 rounded focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all text-center" placeholder="0" />
                </td>
                <td className="p-1.5 border-r border-gray-100">
                  <input type="text" value={item.remarks} onChange={(e) => updateItem(item.id, 'remarks', e.target.value)} className="w-full p-2 border border-gray-200 rounded focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="Remarks" />
                </td>
                <td className="p-1.5 text-center">
                  <button 
                    onClick={() => handleRemoveItem(item.id)}
                    disabled={items.length === 1}
                    className={`p-1.5 rounded transition-colors ${items.length === 1 ? 'text-gray-300 cursor-not-allowed' : 'text-[#C62828] hover:bg-red-50'}`}
                  >
                    <Trash2 className="w-4 h-4 mx-auto" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button onClick={handleAddItem} className="mt-4 flex items-center space-x-1 text-sm font-semibold text-[#0F2D52] hover:text-[#F4C542] transition-colors">
        <Plus className="w-4 h-4" /><span>Add Row</span>
      </button>
    </section>
  );
}
