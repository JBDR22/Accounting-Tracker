import React, { useState } from 'react';
import { X } from 'lucide-react';

export interface AddOptionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (val: string) => void;
  title: string;
  label: string;
  existingOptions: string[];
}

export default function AddOptionModal({ isOpen, onClose, onSave, title, label, existingOptions }: AddOptionModalProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSave = () => {
    const trimmed = value.trim();
    if (!trimmed) {
      setError('This field cannot be left blank.');
      return;
    }
    if (existingOptions.some(opt => opt.toLowerCase() === trimmed.toLowerCase())) {
      setError(`${label} already exists.`);
      return;
    }
    onSave(trimmed);
    setValue('');
    setError('');
    onClose();
  };

  const handleClose = () => {
    setValue('');
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-[#0F2D52]/40 backdrop-blur-sm transition-opacity" 
        onClick={handleClose}
      ></div>
      
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-md flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-[#F5F7FA]">
          <h3 className="text-lg font-bold text-[#0F2D52]">{title}</h3>
          <button onClick={handleClose} className="text-gray-400 hover:text-[#C62828] transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          <label className="block text-sm font-medium text-[#333333] mb-1">{label}</label>
          <input 
            type="text" 
            value={value} 
            onChange={(e) => { setValue(e.target.value); setError(''); }}
            className={`w-full px-4 py-2.5 rounded-lg border ${error ? 'border-[#C62828] focus:border-[#C62828] focus:ring-[#C62828]' : 'border-gray-200 focus:border-[#0F2D52] focus:ring-[#0F2D52]'} focus:ring-1 outline-none transition-all`}
            placeholder={`Enter new ${label.toLowerCase()}...`}
            autoFocus
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
          />
          {error && <p className="mt-1.5 text-sm text-[#C62828] font-medium">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-gray-100 bg-[#F5F7FA] flex justify-end gap-3 shrink-0">
          <button 
            onClick={handleClose}
            className="px-4 py-2 rounded-lg font-semibold text-[#333333] bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="px-4 py-2 rounded-lg font-semibold text-white bg-[#0F2D52] hover:bg-[#F4C542] hover:text-[#0F2D52] transition-all shadow-sm"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
