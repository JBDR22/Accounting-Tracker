import React from 'react';

export interface ApprovalSectionProps {
  requestedBy: string;
  approvedBy: string;
  onRequestedByChange: (val: string) => void;
  onApprovedByChange: (val: string) => void;
}

export default function ApprovalSection({ requestedBy, approvedBy, onRequestedByChange, onApprovedByChange }: ApprovalSectionProps) {
  return (
    <section>
      <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">3. Approval Information</h4>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium text-[#333333] mb-1">Requested By</label>
          <select 
            value={requestedBy}
            onChange={(e) => onRequestedByChange(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all bg-white text-[#333333]"
          >
            <option value="">Select Requester</option>
            <option value="john">John Doe (Manager)</option>
            <option value="jane">Jane Smith (Director)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#333333] mb-1">Approved By</label>
          <select 
            value={approvedBy}
            onChange={(e) => onApprovedByChange(e.target.value)}
            className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all bg-white text-[#333333]"
          >
            <option value="">Select Approver</option>
            <option value="eleanor">Eleanor Shellstrop (Chief Accountant)</option>
            <option value="michael">Michael Realman (CEO)</option>
          </select>
        </div>
      </div>
    </section>
  );
}
