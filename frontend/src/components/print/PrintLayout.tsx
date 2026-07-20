import React, { useEffect } from 'react';

interface PrintLayoutProps {
  children: React.ReactNode;
  onClose: () => void;
  orientation?: 'portrait' | 'landscape';
}

export default function PrintLayout({ children, onClose, orientation = 'portrait' }: PrintLayoutProps) {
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
    <div className="fixed inset-0 z-[100] bg-gray-600 overflow-auto print:bg-white print:overflow-visible flex flex-col items-center">
      {/* Hide everything else when printing */}
      <style>{`
        @media print {
          body > *:not(#print-root) {
            display: none !important;
          }
          #print-root {
            display: block !important;
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            margin: 0;
            padding: 0;
          }
          @page {
            size: A4 ${orientation};
            margin: 0.5in;
          }
          body {
            background-color: white !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>
      
      <div id="print-root" className="min-h-screen py-8 print:py-0 w-full flex flex-col items-center">
        {/* A4 Container */}
        <div className="bg-white text-black shadow-2xl print:shadow-none w-[210mm] min-h-[297mm] p-[0.5in] print:p-0 mx-auto print:w-full print:h-full box-border relative font-sans text-sm">
          {children}
        </div>
        
        <div className="mt-8 text-center text-sm text-white print:hidden pb-8">
          <p>Please use the browser print dialog to print this document.</p>
          <button onClick={onClose} className="mt-4 px-6 py-2 bg-white hover:bg-gray-200 rounded text-black font-semibold shadow-sm transition-colors">
            Cancel Print
          </button>
        </div>
      </div>
    </div>
  );
}
