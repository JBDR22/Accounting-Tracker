import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import SearchableSelect from '../common/SearchableSelect';
import AddOptionModal from '../common/AddOptionModal';
import RISItemsTable from './RISItemsTable';
import RISApprovalSection from './RISApprovalSection';

interface RISModalProps {
  onClose: () => void;
}

export default function RISModal({ onClose }: RISModalProps) {
  const [items, setItems] = useState([
    { id: Date.now(), stockNo: '', unit: '', description: '', reqQuantity: '', stockAvailable: null as 'yes' | 'no' | null, issueQuantity: '', remarks: '' }
  ]);
  
  const [divisions, setDivisions] = useState(['Administrative', 'Finance', 'Operations']);
  const [offices, setOffices] = useState(['Human Resources', 'Accounting', 'Logistics']);
  const [selectedDivision, setSelectedDivision] = useState('');
  const [selectedOffice, setSelectedOffice] = useState('');
  
  const [isDivisionModalOpen, setIsDivisionModalOpen] = useState(false);
  const [isOfficeModalOpen, setIsOfficeModalOpen] = useState(false);

  const handleAddItem = () => {
    setItems([
      ...items, 
      { id: Date.now(), stockNo: '', unit: '', description: '', reqQuantity: '', stockAvailable: null, issueQuantity: '', remarks: '' }
    ]);
  };

  const handleRemoveItem = (idToRemove: number) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== idToRemove));
    }
  };

  const updateItem = (id: number, field: string, value: any) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#0F2D52]/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b bg-[#F5F7FA] flex justify-between items-center shrink-0">
          <div>
            <h3 className="text-xl font-bold text-[#0F2D52]">New Requisition & Issue Slip</h3>
          </div>
          <button 
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-[#C62828] transition-colors rounded-lg"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        
        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-gray-50/50">
          
          {/* General Information */}
          <section>
            <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">1. General Information</h4>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">Entity Name</label>
                <input type="text" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="Enter entity name" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">Fund Cluster</label>
                <input type="text" className="w-full px-4 py-2.5 border border-gray-200 rounded-lg focus:ring-1 focus:ring-[#0F2D52] outline-none text-sm transition-all" placeholder="Enter fund cluster" />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">Division</label>
                <div className="flex items-center space-x-2">
                  <SearchableSelect 
                    options={divisions} 
                    value={selectedDivision} 
                    onChange={setSelectedDivision} 
                    placeholder="Select Division" 
                  />
                  <button 
                    onClick={() => setIsDivisionModalOpen(true)} 
                    className="p-2.5 bg-[#0F2D52] text-white rounded-lg hover:bg-[#F4C542] hover:text-[#0F2D52] transition-all shadow-sm shrink-0 flex items-center justify-center"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">Office</label>
                <div className="flex items-center space-x-2">
                  <SearchableSelect 
                    options={offices} 
                    value={selectedOffice} 
                    onChange={setSelectedOffice} 
                    placeholder="Select Office" 
                  />
                  <button 
                    onClick={() => setIsOfficeModalOpen(true)} 
                    className="p-2.5 bg-[#0F2D52] text-white rounded-lg hover:bg-[#F4C542] hover:text-[#0F2D52] transition-all shadow-sm shrink-0 flex items-center justify-center"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-[#333333] mb-1">Purpose</label>
                <textarea 
                  rows={2} 
                  placeholder="Enter the purpose of this requisition..." 
                  className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all resize-none"
                ></textarea>
              </div>
            </div>
          </section>

          {/* Requisition and Issue Details (Imported Component) */}
          <RISItemsTable 
            items={items} 
            updateItem={updateItem} 
            handleRemoveItem={handleRemoveItem} 
            handleAddItem={handleAddItem} 
          />

          {/* Approval Information (Imported Component) */}
          <RISApprovalSection />

        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-white flex justify-end gap-3 shrink-0 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)]">
          <button 
            onClick={onClose} 
            className="px-5 py-2.5 rounded-lg font-semibold text-[#333333] bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={onClose} 
            className="px-6 py-2.5 rounded-lg font-semibold text-white bg-[#0F2D52] hover:bg-[#F4C542] hover:text-[#0F2D52] transition-all shadow-sm"
          >
            Save RIS
          </button>
        </div>
      </div>

      <AddOptionModal 
        isOpen={isDivisionModalOpen} onClose={() => setIsDivisionModalOpen(false)}
        onSave={(newDiv) => { setDivisions([...divisions, newDiv]); setSelectedDivision(newDiv); }}
        title="Add New Division" label="Division Name" existingOptions={divisions}
      />
      <AddOptionModal 
        isOpen={isOfficeModalOpen} onClose={() => setIsOfficeModalOpen(false)}
        onSave={(newOff) => { setOffices([...offices, newOff]); setSelectedOffice(newOff); }}
        title="Add New Office" label="Office Name" existingOptions={offices}
      />
    </div>
  );
}
