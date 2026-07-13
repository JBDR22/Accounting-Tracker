import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

export interface PRItem {
  id: string | number;
  stockNo: string;
  unit: string;
  description: string;
  quantity: number;
  unitCost: string | number;
}

interface ItemsTableProps {
  items: PRItem[];
  onAddItem: () => void;
  onRemoveItem: (id: string | number) => void;
  onUpdateItem: (id: string | number, field: string, value: string | number) => void;
}

export default function ItemsTable({ items, onAddItem, onRemoveItem, onUpdateItem }: ItemsTableProps) {
  return (
    <section>
      <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">2. Items</h4>
      <div className="overflow-x-auto border border-gray-200 rounded-lg">
        <table className="w-full text-left border-collapse min-w-[750px]">
          <thead className="bg-[#F5F7FA]">
            <tr>
              <th className="p-3 font-semibold text-[#333333] border-b border-gray-200 w-32">Stock No.</th>
              <th className="p-3 font-semibold text-[#333333] border-b border-gray-200 w-24">Unit</th>
              <th className="p-3 font-semibold text-[#333333] border-b border-gray-200">Item Description</th>
              <th className="p-3 font-semibold text-[#333333] border-b border-gray-200 w-24">Quantity</th>
              <th className="p-3 font-semibold text-[#333333] border-b border-gray-200 w-36">Unit Cost</th>
              <th className="p-3 font-semibold text-[#333333] border-b border-gray-200 w-36">Total Cost</th>
              <th className="p-3 font-semibold text-[#333333] border-b border-gray-200 w-16 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50/50">
                <td className="p-2">
                  <input type="text" value={item.stockNo} onChange={(e) => onUpdateItem(item.id, 'stockNo', e.target.value)} className="w-full p-2.5 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="e.g. 101" />
                </td>
                <td className="p-2">
                  <input type="text" value={item.unit} onChange={(e) => onUpdateItem(item.id, 'unit', e.target.value)} className="w-full p-2.5 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="pcs" />
                </td>
                <td className="p-2">
                  <input type="text" value={item.description} onChange={(e) => onUpdateItem(item.id, 'description', e.target.value)} className="w-full p-2.5 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="Enter item description..." />
                </td>
                <td className="p-2">
                  <input type="number" min="1" value={item.quantity} onChange={(e) => onUpdateItem(item.id, 'quantity', e.target.value)} className="w-full p-2.5 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" />
                </td>
                <td className="p-2">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">₱</span>
                    <input type="number" min="0" step="0.01" value={item.unitCost} onChange={(e) => onUpdateItem(item.id, 'unitCost', e.target.value)} className="w-full p-2.5 pl-7 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="0.00" />
                  </div>
                </td>
                <td className="p-2">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 text-sm">₱</span>
                    <input type="text" readOnly value={(Number(item.quantity) * Number(item.unitCost || 0)).toFixed(2)} className="w-full p-2.5 pl-7 border border-gray-200 rounded-lg bg-gray-50 outline-none text-sm text-gray-600" />
                  </div>
                </td>
                <td className="p-2 text-center">
                  <button 
                    onClick={() => onRemoveItem(item.id)}
                    disabled={items.length === 1}
                    className={`p-2 rounded-lg transition-colors ${items.length === 1 ? 'text-gray-300 cursor-not-allowed' : 'text-[#C62828] hover:bg-red-50'}`}
                  >
                    <Trash2 className="w-4 h-4 mx-auto" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button 
        onClick={onAddItem}
        className="mt-4 flex items-center space-x-1 text-sm font-semibold text-[#0F2D52] hover:text-[#F4C542] transition-colors"
      >
        <Plus className="w-4 h-4" />
        <span>Add Item</span>
      </button>
    </section>
  );
}
