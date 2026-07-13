import React from 'react';

export interface ApprovalSectionProps {
  requestedBy: string;
  approvedBy: string;
  requestorDesignation?: string;
  requestorDate?: string;
  approvedByDesignation?: string;
  approvedByDate?: string;
  onRequestedByChange: (val: string) => void;
  onApprovedByChange: (val: string) => void;
  onRequestorDesignationChange: (val: string) => void;
  onRequestorDateChange: (val: string) => void;
  onApprovedByDesignationChange: (val: string) => void;
  onApprovedByDateChange: (val: string) => void;
}

export default function ApprovalSection({ 
  requestedBy, 
  approvedBy, 
  requestorDesignation,
  requestorDate,
  approvedByDesignation,
  approvedByDate,
  onRequestedByChange, 
  onApprovedByChange,
  onRequestorDesignationChange,
  onRequestorDateChange,
  onApprovedByDesignationChange,
  onApprovedByDateChange
}: ApprovalSectionProps) {
  return (
    <section>
      <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">3. Approval Information</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Requested By Section */}
        <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
          <h5 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Requested by:</h5>
          <div>
            <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Signature</label>
            <input type="text" readOnly placeholder="Digital Signature / Signed on Print" className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 outline-none text-gray-500 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Name</label>
            <input 
              type="text" 
              value={requestedBy}
              onChange={(e) => onRequestedByChange(e.target.value)}
              placeholder="Name" 
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" 
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Designation</label>
            <input 
              type="text" 
              value={requestorDesignation || ''}
              onChange={(e) => onRequestorDesignationChange(e.target.value)}
              placeholder="Designation" 
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" 
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date</label>
            <input 
              type="date" 
              value={requestorDate || ''}
              onChange={(e) => onRequestorDateChange(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white text-[#333333]" 
            />
          </div>
        </div>

        {/* Approved By Section */}
        <div className="space-y-4 border border-gray-100 p-4 rounded-xl bg-[#F5F7FA]/30">
          <h5 className="font-semibold text-[#0F2D52] border-b border-gray-200 pb-2">Approved by:</h5>
          <div>
            <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Signature</label>
            <input type="text" readOnly placeholder="Digital Signature / Signed on Print" className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 outline-none text-gray-500 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Name</label>
            <input 
              type="text" 
              value={approvedBy}
              onChange={(e) => onApprovedByChange(e.target.value)}
              placeholder="Name" 
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" 
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Designation</label>
            <input 
              type="text" 
              value={approvedByDesignation || ''}
              onChange={(e) => onApprovedByDesignationChange(e.target.value)}
              placeholder="Designation" 
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white" 
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#333333] uppercase tracking-wider mb-1">Date</label>
            <input 
              type="date" 
              value={approvedByDate || ''}
              onChange={(e) => onApprovedByDateChange(e.target.value)}
              className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none bg-white text-[#333333]" 
            />
          </div>
        </div>

      </div>
    </section>
  );
}
