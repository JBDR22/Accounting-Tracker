import React, { useEffect } from 'react';
import type { PurchaseRequest } from '../../data/mockData';

interface PrintViewProps {
  transaction: PurchaseRequest;
  onClose: () => void;
}

export default function PrintView({ transaction, onClose }: PrintViewProps) {
  useEffect(() => {
    // Small delay to ensure render is complete before printing
    const timer = setTimeout(() => {
      window.print();
    }, 500);
    
    // Add event listener to detect when printing is done (or cancelled)
    const handleAfterPrint = () => {
      onClose();
    };
    
    window.addEventListener('afterprint', handleAfterPrint);
    
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', handleAfterPrint);
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] bg-white text-black p-8 overflow-auto print:block">
      {/* Hide everything else when printing */}
      <style>{`
        @media print {
          body > *:not(#print-root) {
            display: none !important;
          }
          #print-root {
            display: block !important;
          }
          @page {
            margin: 1cm;
          }
        }
      `}</style>
      
      <div id="print-root" className="max-w-4xl mx-auto border border-gray-400 p-8">
        
        {/* Header */}
        <div className="text-center mb-8 border-b border-gray-400 pb-4">
          <h1 className="text-2xl font-bold uppercase tracking-widest mb-1">Purchase Request</h1>
          <h2 className="text-sm font-semibold">Entity Name: Republic of the Philippines</h2>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
          <div>
            <div className="grid grid-cols-3 mb-1">
              <span className="font-semibold">Fund Cluster:</span>
              <span className="col-span-2 border-b border-black">__________________</span>
            </div>
            <div className="grid grid-cols-3 mb-1">
              <span className="font-semibold">Office/Section:</span>
              <span className="col-span-2 border-b border-black">{transaction.office}</span>
            </div>
          </div>
          <div>
            <div className="grid grid-cols-3 mb-1">
              <span className="font-semibold">PR No.:</span>
              <span className="col-span-2 border-b border-black">{transaction.prNumber}</span>
            </div>
            <div className="grid grid-cols-3 mb-1">
              <span className="font-semibold">Date:</span>
              <span className="col-span-2 border-b border-black">{transaction.date}</span>
            </div>
            <div className="grid grid-cols-3 mb-1">
              <span className="font-semibold">Responsibility Center:</span>
              <span className="col-span-2 border-b border-black">{transaction.division}</span>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <table className="w-full text-sm border-collapse border border-black mb-6">
          <thead>
            <tr>
              <th className="border border-black p-2 font-semibold text-center">Stock/Property No.</th>
              <th className="border border-black p-2 font-semibold text-center">Unit</th>
              <th className="border border-black p-2 font-semibold text-center">Item Description</th>
              <th className="border border-black p-2 font-semibold text-center">Quantity</th>
              <th className="border border-black p-2 font-semibold text-center">Unit Cost</th>
              <th className="border border-black p-2 font-semibold text-center">Total Cost</th>
            </tr>
          </thead>
          <tbody>
            {transaction.items.map((item, idx) => (
              <tr key={idx}>
                <td className="border border-black p-2 text-center">{item.stockNo}</td>
                <td className="border border-black p-2 text-center">{item.unit}</td>
                <td className="border border-black p-2">{item.description}</td>
                <td className="border border-black p-2 text-center">{item.quantity}</td>
                <td className="border border-black p-2 text-right">{Number(item.unitCost).toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
                <td className="border border-black p-2 text-right">{item.totalCost.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={5} className="border border-black p-2 font-bold text-right">TOTAL</td>
              <td className="border border-black p-2 font-bold text-right">₱{transaction.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}</td>
            </tr>
          </tbody>
        </table>

        {/* Purpose */}
        <div className="border border-black p-4 mb-6 min-h-[100px] text-sm flex flex-col">
          <span className="font-semibold mb-2 block">Purpose:</span>
          <span>{transaction.purpose}</span>
        </div>

        {/* Signatures */}
        <table className="w-full text-sm border-collapse border border-black text-center">
          <tbody>
            <tr>
              <td className="border border-black p-2 w-1/4"></td>
              <td className="border border-black p-2 font-semibold w-3/8">Requested By:</td>
              <td className="border border-black p-2 font-semibold w-3/8">Approved By:</td>
            </tr>
            <tr>
              <td className="border border-black p-2 text-left font-semibold">Signature:</td>
              <td className="border border-black p-2 h-10"></td>
              <td className="border border-black p-2 h-10"></td>
            </tr>
            <tr>
              <td className="border border-black p-2 text-left font-semibold">Printed Name:</td>
              <td className="border border-black p-2 font-semibold">{transaction.requestor}</td>
              <td className="border border-black p-2">________________________</td>
            </tr>
            <tr>
              <td className="border border-black p-2 text-left font-semibold">Designation:</td>
              <td className="border border-black p-2">________________________</td>
              <td className="border border-black p-2">________________________</td>
            </tr>
          </tbody>
        </table>

        <div className="mt-8 text-center text-sm text-gray-500 print:hidden">
          <p>Please use the browser print dialog to print this document.</p>
          <button onClick={onClose} className="mt-4 px-4 py-2 bg-gray-200 hover:bg-gray-300 rounded text-black font-semibold">
            Cancel Print
          </button>
        </div>
      </div>
    </div>
  );
}
