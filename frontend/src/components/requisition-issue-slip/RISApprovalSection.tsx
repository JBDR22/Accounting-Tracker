export default function RISApprovalSection() {
  return (
    <section>
      <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">3. Approval & Issuance</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div>
          <label className="block text-sm font-medium text-[#333333] mb-1">Requested By</label>
          <select className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all bg-white text-[#333333]">
            <option value="">Select Requester</option>
            <option value="user1">John Doe (Manager)</option>
            <option value="user2">Jane Smith (Staff)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#333333] mb-1">Approved By</label>
          <select className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all bg-white text-[#333333]">
            <option value="">Select Approver</option>
            <option value="approver1">Eleanor Shellstrop (Chief)</option>
            <option value="approver2">Michael Realman (Director)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#333333] mb-1">Issued By</label>
          <select className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all bg-white text-[#333333]">
            <option value="">Select Issuer</option>
            <option value="supply1">Tahani Al-Jamil (Supply Officer)</option>
            <option value="supply2">Jason Mendoza (Logistics)</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-[#333333] mb-1">Received By</label>
          <select className="w-full px-4 py-2.5 rounded-lg border border-gray-200 focus:border-[#0F2D52] focus:ring-1 focus:ring-[#0F2D52] outline-none transition-all bg-white text-[#333333]">
            <option value="">Select Receiver</option>
            <option value="receiver1">Chidi Anagonye (End User)</option>
            <option value="receiver2">Janet (Assistant)</option>
          </select>
        </div>
      </div>
    </section>
  );
}
