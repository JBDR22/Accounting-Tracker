import React from 'react';
import { X } from 'lucide-react';
import type { PurchaseRequest } from '../../data/mockData';

interface TransactionViewModalProps {
  transaction: PurchaseRequest;
  onClose: () => void;
}

export default function TransactionViewModal({ transaction, onClose }: TransactionViewModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div 
        className="absolute inset-0 bg-[#0F2D52]/40 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      ></div>
      
      <div className="relative bg-white rounded-xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-[#F5F7FA]">
          <h3 className="text-xl font-bold text-[#0F2D52]">Transaction Overview</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-[#C62828] transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          
          {/* Purchase Request Section */}
          <section>
            <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">Purchase Request</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div><span className="text-xs text-gray-500 block uppercase font-semibold">PR Number</span><span className="text-[#333333]">{transaction.prNumber}</span></div>
              <div><span className="text-xs text-gray-500 block uppercase font-semibold">Date</span><span className="text-[#333333]">{transaction.date}</span></div>
              <div><span className="text-xs text-gray-500 block uppercase font-semibold">Requestor</span><span className="text-[#333333]">{transaction.requestor}</span></div>
              <div><span className="text-xs text-gray-500 block uppercase font-semibold">Supplier</span><span className="text-[#333333]">{transaction.supplier}</span></div>
              <div><span className="text-xs text-gray-500 block uppercase font-semibold">Division</span><span className="text-[#333333]">{transaction.division}</span></div>
              <div><span className="text-xs text-gray-500 block uppercase font-semibold">Office</span><span className="text-[#333333]">{transaction.office}</span></div>
              <div><span className="text-xs text-gray-500 block uppercase font-semibold">Total Amount</span><span className="text-[#333333] font-medium">₱{transaction.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
              <div className="md:col-span-2 lg:col-span-4"><span className="text-xs text-gray-500 block uppercase font-semibold">Purpose</span><span className="text-[#333333]">{transaction.purpose}</span></div>
            </div>
          </section>

          {/* RIS Section */}
          <section>
            <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">Requisition and Issue Slip (RIS)</h4>
            {transaction.ris ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">RIS Number</span><span className="text-[#333333]">{transaction.ris.risNumber}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Requested By</span><span className="text-[#333333]">{transaction.ris.requestedBy || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Approved By</span><span className="text-[#333333]">{transaction.ris.approvedBy || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Issued By</span><span className="text-[#333333]">{transaction.ris.issuedBy || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Received By</span><span className="text-[#333333]">{transaction.ris.receivedBy || '-'}</span></div>
              </div>
            ) : (
              <div className="text-gray-400 italic">Not yet created</div>
            )}
          </section>

          {/* PCV Section */}
          <section>
            <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">Petty Cash Voucher (PCV)</h4>
            {transaction.pcv ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Control Number</span><span className="text-[#333333]">{transaction.pcv.controlNumber}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Payee</span><span className="text-[#333333]">{transaction.pcv.payee || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Date Paid</span><span className="text-[#333333]">{transaction.pcv.date || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Amount</span><span className="text-[#333333] font-medium">₱{transaction.pcv.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
                <div className="md:col-span-2 lg:col-span-4"><span className="text-xs text-gray-500 block uppercase font-semibold">Payment Information</span><span className="text-[#333333]">{transaction.pcv.paymentInformation || '-'}</span></div>
              </div>
            ) : (
              <div className="text-gray-400 italic">Not yet created</div>
            )}
          </section>

          {/* IAR Section */}
          <section>
            <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">Inspection and Acceptance Report (IAR)</h4>
            {transaction.iar ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">IAR Number</span><span className="text-[#333333]">{transaction.iar.iarNumber}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Invoice Number</span><span className="text-[#333333]">{transaction.iar.invoiceNumber || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Date Received</span><span className="text-[#333333]">{transaction.iar.dateReceived || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Inspection Date</span><span className="text-[#333333]">{transaction.iar.inspectionDate || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Inspected By</span><span className="text-[#333333]">{transaction.iar.inspectionOfficer || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Accepted By</span><span className="text-[#333333]">{transaction.iar.acceptanceOfficer || '-'}</span></div>
              </div>
            ) : (
              <div className="text-gray-400 italic">Not yet created</div>
            )}
          </section>

          {/* OR Section */}
          <section>
            <h4 className="text-lg font-semibold text-[#0F2D52] mb-4 border-b pb-2">Official Receipt (OR)</h4>
            {transaction.officialReceipt ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">OR Number</span><span className="text-[#333333]">{transaction.officialReceipt.orNumber}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Date</span><span className="text-[#333333]">{transaction.officialReceipt.receiptDate || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Amount</span><span className="text-[#333333] font-medium">₱{transaction.officialReceipt.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Payment Method</span><span className="text-[#333333] capitalize">{transaction.officialReceipt.paymentMethod || '-'}</span></div>
                <div><span className="text-xs text-gray-500 block uppercase font-semibold">Collecting Officer</span><span className="text-[#333333]">{transaction.officialReceipt.collectingOfficer || '-'}</span></div>
              </div>
            ) : (
              <div className="text-gray-400 italic">Not yet created</div>
            )}
          </section>

        </div>
        
        <div className="px-6 py-4 border-t border-gray-100 bg-[#F5F7FA] flex justify-end shrink-0">
          <button 
            onClick={onClose}
            className="px-5 py-2.5 rounded-lg font-semibold text-white bg-[#0F2D52] hover:bg-[#F4C542] hover:text-[#0F2D52] transition-all shadow-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
