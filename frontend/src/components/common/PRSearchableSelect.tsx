import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import type { PurchaseRequest } from '../../data/mockData';

export interface PRSearchableSelectProps {
  purchaseRequests: PurchaseRequest[];
  selectedId: string;
  onChange: (id: string) => void;
  placeholder?: string;
}

export default function PRSearchableSelect({ purchaseRequests, selectedId, onChange, placeholder = "Select a Purchase Request" }: PRSearchableSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [wrapperRef]);

  const filtered = purchaseRequests.filter(pr => {
    const term = search.toLowerCase();
    return (
      pr.prNumber.toLowerCase().includes(term) ||
      pr.requestor.toLowerCase().includes(term) ||
      (pr.supplier && pr.supplier.toLowerCase().includes(term)) ||
      (pr.purpose && pr.purpose.toLowerCase().includes(term)) ||
      pr.date.toLowerCase().includes(term)
    );
  });

  const selectedPR = purchaseRequests.find(pr => pr.id === selectedId);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div 
        className="w-full px-4 py-2 rounded-lg border border-gray-200 focus-within:border-[#0F2D52] focus-within:ring-1 focus-within:ring-[#0F2D52] bg-white cursor-pointer flex justify-between items-center transition-all min-h-[46px]"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="flex-1 truncate">
          {selectedPR ? (
            <div className="text-[#333333] text-sm leading-tight flex flex-col">
              <span className="font-semibold text-[#0F2D52]">{selectedPR.prNumber}</span>
              <span className="text-gray-600">{selectedPR.requestor} | {selectedPR.supplier || 'No Supplier'}</span>
            </div>
          ) : (
            <span className="text-gray-400 block truncate">{placeholder}</span>
          )}
        </div>
        <ChevronDown className="w-4 h-4 text-gray-400 shrink-0 ml-2" />
      </div>
      
      {isOpen && (
        <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-80 flex flex-col overflow-hidden animate-in fade-in duration-200">
          <div className="p-3 border-b border-gray-100 shrink-0 bg-gray-50/50">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] transition-all bg-white" 
                placeholder="Search PR No, Requestor, Supplier, Date..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                autoFocus
              />
            </div>
          </div>
          <div className="overflow-y-auto">
            {filtered.length > 0 ? filtered.map(pr => (
              <div 
                key={pr.id} 
                className={`px-4 py-3 border-b border-gray-50 last:border-0 cursor-pointer transition-colors ${selectedId === pr.id ? 'bg-[#0F2D52]/5 border-l-4 border-l-[#0F2D52]' : 'hover:bg-gray-50 border-l-4 border-l-transparent'}`}
                onClick={() => {
                  onChange(pr.id);
                  setIsOpen(false);
                  setSearch('');
                }}
              >
                <div className="flex justify-between items-start mb-1">
                  <span className={`font-semibold ${selectedId === pr.id ? 'text-[#0F2D52]' : 'text-[#333333]'}`}>{pr.prNumber}</span>
                  <span className="text-xs text-gray-500 whitespace-nowrap ml-2">{pr.date}</span>
                </div>
                <div className="text-sm text-gray-600 mb-0.5"><span className="font-medium">Requestor:</span> {pr.requestor}</div>
                {pr.supplier && <div className="text-sm text-gray-600 mb-0.5"><span className="font-medium">Supplier:</span> {pr.supplier}</div>}
                <div className="text-xs text-gray-500 truncate mt-1">{pr.purpose}</div>
              </div>
            )) : (
              <div className="px-4 py-8 text-sm text-gray-500 text-center flex flex-col items-center">
                <Search className="w-8 h-8 text-gray-300 mb-2" />
                <span>No purchase requests found</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
