import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import SearchableSelect from '../common/SearchableSelect';
import AddOptionModal from '../common/AddOptionModal';
import ItemsTable from './ItemsTable';
import type { PRItem } from './ItemsTable';
import type { PurchaseRequest as PRType } from '../../data/mockData';
import ApprovalSection from './ApprovalSection';
import { savePurchaseRequest, updatePurchaseRequest } from '../../services/purchaseRequestService';
import { notify } from '../../utils/notify';

interface PRModalProps {
  onClose: () => void;
  prToEdit?: PRType;
}

export default function PRModal({ onClose, prToEdit }: PRModalProps) {
  const [items, setItems] = useState<PRItem[]>(
    prToEdit?.items.map(item => ({
      id: item.id,
      stockNo: item.stockNo,
      unit: item.unit,
      description: item.description,
      quantity: item.quantity,
      unitCost: item.unitCost
    })) || [
      { id: Date.now(), stockNo: '', unit: '', description: '', quantity: 1, unitCost: '' }
    ]
  );
  
  const [divisions, setDivisions] = useState(['Administrative', 'Finance', 'Operations']);
  const [offices, setOffices] = useState(['Human Resources', 'Accounting', 'Logistics']);
  const [selectedDivision, setSelectedDivision] = useState(prToEdit?.division || '');
  const [selectedOffice, setSelectedOffice] = useState(prToEdit?.office || '');
  
  const [isDivisionModalOpen, setIsDivisionModalOpen] = useState(false);
  const [isOfficeModalOpen, setIsOfficeModalOpen] = useState(false);

  const [requestedBy, setRequestedBy] = useState(prToEdit?.requestor || '');
  const [approvedBy, setApprovedBy] = useState(prToEdit?.approvedBy || '');
  const [requestorDesignation, setRequestorDesignation] = useState(prToEdit?.requestorDesignation || '');
  const [requestorDate, setRequestorDate] = useState(prToEdit?.requestorDate || '');
  const [approvedByDesignation, setApprovedByDesignation] = useState(prToEdit?.approvedByDesignation || '');
  const [approvedByDate, setApprovedByDate] = useState(prToEdit?.approvedByDate || '');
  const [saiNumber, setSaiNumber] = useState(prToEdit?.saiNumber || '');
  const [saiDate, setSaiDate] = useState(prToEdit?.saiDate || '');

  const handleAddItem = () => {
    setItems([...items, { id: Date.now(), stockNo: '', unit: '', description: '', quantity: 1, unitCost: '' }]);
  };

  const handleRemoveItem = (id: string | number) => {
    if (items.length > 1) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const updateItem = (id: string | number, field: string, value: string | number) => {
    setItems(items.map(item => item.id === id ? { ...item, [field]: value } : item));
  };

  const [prNumber, setPrNumber] = useState(prToEdit?.prNumber || '');
  const [date, setDate] = useState(prToEdit?.date || '');
  const [supplier, setSupplier] = useState(prToEdit?.supplier || '');
  const [purpose, setPurpose] = useState(prToEdit?.purpose || '');

  const handleSave = async () => {
    if (!prNumber || !date || !selectedDivision || !selectedOffice || !supplier || !purpose) {
      notify.warning('Please fill in all required fields.');
      return;
    }

    const totalAmount = items.reduce((sum, item) => sum + (Number(item.quantity) * Number(item.unitCost || 0)), 0);

    const updatedPR = {
      ...(prToEdit || {}), // Preserve RIS, PCV, IAR, OR data
      id: prToEdit?.id || `pr-${Date.now()}`,
      prNumber,
      controlNumber: prToEdit?.controlNumber || '',
      date,
      division: selectedDivision,
      office: selectedOffice,
      requestor: requestedBy || 'Unknown Requestor',
      supplier,
      purpose,
      amount: totalAmount,
      status: prToEdit?.status || ('Draft' as const),
      saiNumber,
      saiDate,
      requestorDesignation,
      requestorDate,
      approvedBy,
      approvedByDesignation,
      approvedByDate,
      items: items.map(i => ({
        id: String(i.id).includes('item') ? String(i.id) : `item-${Date.now()}-${Math.random()}`,
        stockNo: i.stockNo,
        unit: i.unit,
        description: i.description,
        quantity: Number(i.quantity),
        unitCost: Number(i.unitCost),
        totalCost: Number(i.quantity) * Number(i.unitCost || 0)
      }))
    };

    try {
      if (prToEdit) {
        await updatePurchaseRequest(prToEdit.id, updatedPR as PRType);
        notify.success('Purchase Request updated successfully!');
      } else {
        await savePurchaseRequest(updatedPR as PRType);
        notify.success('Purchase Request saved successfully!');
      }
      onClose();
    } catch (error: any) {
      notify.error(error.message || 'Failed to save Purchase Request.');
    }
  };


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div 
        className="absolute inset-0 bg-[#0F2D52]/40 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>
      
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-[#F5F7FA]">
          <h3 className="text-xl font-bold text-[#0F2D52]">{prToEdit ? 'Edit Purchase Request' : 'New Purchase Request'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-[#C62828] transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          
          <section>
            <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">1. Purchase Request Information</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">PR Number <span className="text-red-500">*</span></label>
                <input type="text" value={prNumber} onChange={e => setPrNumber(e.target.value)} placeholder="Enter PR Number" className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">Date <span className="text-red-500">*</span></label>
                <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">Division <span className="text-red-500">*</span></label>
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
                    title="Add Division"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">Office <span className="text-red-500">*</span></label>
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
                    title="Add Office"
                  >
                    <Plus className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">Supplier <span className="text-red-500">*</span></label>
                <input type="text" value={supplier} onChange={e => setSupplier(e.target.value)} placeholder="Enter Supplier" className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">SAI Number</label>
                <input type="text" value={saiNumber} onChange={e => setSaiNumber(e.target.value)} placeholder="Enter SAI Number" className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#333333] mb-1">Date</label>
                <input type="date" value={saiDate} onChange={e => setSaiDate(e.target.value)} className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all text-[#333333]" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-[#333333] mb-1">Item Description / Purpose <span className="text-red-500">*</span></label>
                <textarea value={purpose} onChange={e => setPurpose(e.target.value)} rows={3} placeholder="Enter the purpose of this request..." className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all resize-none"></textarea>
              </div>
            </div>
          </section>

          <ItemsTable 
            items={items} 
            onAddItem={handleAddItem} 
            onRemoveItem={handleRemoveItem} 
            onUpdateItem={updateItem} 
          />

          <ApprovalSection 
            requestedBy={requestedBy}
            approvedBy={approvedBy}
            requestorDesignation={requestorDesignation}
            requestorDate={requestorDate}
            approvedByDesignation={approvedByDesignation}
            approvedByDate={approvedByDate}
            onRequestedByChange={setRequestedBy}
            onApprovedByChange={setApprovedBy}
            onRequestorDesignationChange={setRequestorDesignation}
            onRequestorDateChange={setRequestorDate}
            onApprovedByDesignationChange={setApprovedByDesignation}
            onApprovedByDateChange={setApprovedByDate}
          />

        </div>

        <div className="px-6 py-4 border-t border-gray-100 bg-[#F5F7FA] flex justify-end gap-3 shrink-0">
          <button 
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg font-semibold text-[#333333] bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="px-5 py-2.5 rounded-lg font-semibold text-white bg-[#0F2D52] hover:bg-[#F4C542] hover:text-[#0F2D52] transition-all shadow-sm"
          >
            {prToEdit ? 'Update Purchase Request' : 'Save Request'}
          </button>
        </div>
      </div>

      <AddOptionModal 
        isOpen={isDivisionModalOpen}
        onClose={() => setIsDivisionModalOpen(false)}
        onSave={(newDiv) => {
          setDivisions([...divisions, newDiv]);
          setSelectedDivision(newDiv);
        }}
        title="Add New Division"
        label="Division Name"
        existingOptions={divisions}
      />
      <AddOptionModal 
        isOpen={isOfficeModalOpen}
        onClose={() => setIsOfficeModalOpen(false)}
        onSave={(newOffice) => {
          setOffices([...offices, newOffice]);
          setSelectedOffice(newOffice);
        }}
        title="Add New Office"
        label="Office Name"
        existingOptions={offices}
      />
    </div>
  );
}
