import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface PrintLayoutProps {
  children: React.ReactNode;
  onClose: () => void;
  orientation?: 'portrait' | 'landscape';
}

export default function PrintLayout({ children, onClose, orientation = 'portrait' }: PrintLayoutProps) {
  const [printContainer, setPrintContainer] = useState<HTMLElement | null>(null);

  useEffect(() => {
    // 1. Create the dedicated print root
    const rootId = 'print-root';
    let container = document.getElementById(rootId);
    let created = false;

    if (!container) {
      container = document.createElement('div');
      container.id = rootId;
      document.body.appendChild(container);
      created = true;
    }
    
    setPrintContainer(container);

    // 2. Setup print delays and events
    const timer = setTimeout(() => {
      window.print();
    }, 500);
    
    const handleAfterPrint = () => {
      onClose();
    };
    
    window.addEventListener('afterprint', handleAfterPrint);
    
    return () => {
      clearTimeout(timer);
      window.removeEventListener('afterprint', handleAfterPrint);
      if (created && container && container.parentNode) {
        container.parentNode.removeChild(container);
      }
    };
  }, [onClose]);

  if (!printContainer) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-gray-600 overflow-auto print:bg-white print:overflow-visible flex flex-col items-center">
      {/* Hide everything else when printing */}
      <style>{`
        @media print {
          @page {
            size: A4 ${orientation};
            margin: 12.7mm;
          }

          html,
          body {
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
            overflow: visible !important;
          }

          body > *:not(#print-root) {
            display: none !important;
          }

          #print-root {
            display: block !important;
            position: static !important;
            width: 100% !important;
            height: auto !important;
            margin: 0 !important;
            padding: 0 !important;
            overflow: visible !important;
            background: white !important;
          }

          #print-root,
          #print-root * {
            visibility: visible !important;
          }

          .print-document {
            display: block !important;
            width: 100% !important;
            min-height: auto !important;
            box-shadow: none !important;
            transform: none !important;
          }
        }
      `}</style>
      
      <div className="print-document min-h-screen py-8 print:py-0 w-full flex flex-col items-center">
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
    </div>,
    printContainer
  );
}
