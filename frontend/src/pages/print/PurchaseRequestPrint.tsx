import React from 'react';
import type { PurchaseRequest } from '../../types';
import PrintLayout from '../../components/print/PrintLayout';

interface Props {
  transaction: PurchaseRequest;
  onClose: () => void;
}

export default function PurchaseRequestPrint({ transaction, onClose }: Props) {
  // Using the exact column width proportions from the Excel template
  // A:11.4 B:8.8 C:8.7 D:10.9 E:15.7 F:16.2 G:9.7 H:11.4 I:18.1
  const gridClasses = "grid grid-cols-[11.4fr_8.8fr_8.7fr_10.9fr_15.7fr_16.2fr_9.7fr_11.4fr_18.1fr] w-full border border-black text-[13px] leading-tight";
  const colBorder = "border-r border-black";
  const rowBorder = "border-b border-black";
  const cellPadding = "p-1 px-1.5 flex items-center";

  return (
    <PrintLayout onClose={onClose}>
      {/* Title */}
      <div className="text-center font-bold text-lg mb-2 mt-4 tracking-wider">
        PURCHASE REQUEST
      </div>

      <div className={gridClasses}>
        {/* Row 6: Division, PR Number, Date */}
        <div className={`col-span-1 font-bold ${cellPadding} justify-center`}>Division:</div>
        <div className={`col-span-3 ${cellPadding}`}>{transaction.division}</div>
        <div className={`col-span-1 ${cellPadding} ${colBorder}`}></div>
        <div className={`col-span-1 font-bold ${cellPadding}`}>PR Number:</div>
        <div className={`col-span-2 font-bold ${cellPadding} justify-center`}>{transaction.prNumber}</div>
        <div className={`col-span-1 ${cellPadding}`}>
          {transaction.date}
        </div>

        {/* Row 7: Office, SAI Number, Date */}
        <div className={`col-span-1 font-bold ${cellPadding} justify-center ${rowBorder}`}>Office:</div>
        <div className={`col-span-3 ${cellPadding} ${rowBorder}`}>{transaction.office}</div>
        <div className={`col-span-1 ${cellPadding} ${colBorder} ${rowBorder}`}></div>
        <div className={`col-span-3 font-bold ${cellPadding} ${rowBorder}`}>SAI Number:</div>
        <div className={`col-span-1 font-bold ${cellPadding} ${rowBorder}`}>Date:</div>

        {/* Header Row */}
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Stock No.</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Unit</div>
        <div className={`col-span-4 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Item Description</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Quantity</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Unit Cost</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${rowBorder}`}>Total Cost</div>

        {/* Items Rows */}
        <div className="col-span-9 min-h-[450px] flex flex-col">
          {transaction.items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-[11.4fr_8.8fr_38.5fr_9.7fr_11.4fr_18.1fr] w-full">
              <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center`}>{item.stockNo || (idx + 1)}</div>
              <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center`}>{item.unit}</div>
              <div className={`col-span-1 ${cellPadding} ${colBorder} whitespace-pre-wrap`}>{item.description}</div>
              <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center font-bold`}>{item.quantity}</div>
              <div className={`col-span-1 ${cellPadding} ${colBorder} justify-end font-bold`}>{Number(item.unitCost).toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
              <div className={`col-span-1 ${cellPadding} justify-end font-bold`}>{item.totalCost.toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
            </div>
          ))}
          {/* Terminator */}
          <div className="grid grid-cols-[11.4fr_8.8fr_38.5fr_9.7fr_11.4fr_18.1fr] w-full mt-2">
            <div className={`col-span-1 ${colBorder} h-6`}></div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-1 ${colBorder} flex justify-center font-bold`}>**Nothing Follows**</div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-1`}></div>
          </div>
          
          {/* Fill remaining empty space with borders */}
          <div className="flex-1 grid grid-cols-[11.4fr_8.8fr_38.5fr_9.7fr_11.4fr_18.1fr] w-full">
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div></div>
          </div>
        </div>

        {/* Total Row */}
        <div className={`col-span-1 font-bold ${cellPadding} justify-center ${rowBorder} border-t border-black`}>TOTAL</div>
        <div className={`col-span-7 ${colBorder} ${rowBorder} border-t border-black`}></div>
        <div className={`col-span-1 font-bold justify-end ${cellPadding} ${rowBorder} border-t border-black`}>
          {transaction.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}
        </div>

        {/* Purpose */}
        <div className={`col-span-1 font-bold ${cellPadding} ${rowBorder} items-start pt-2`}>PURPOSE:</div>
        <div className={`col-span-8 ${cellPadding} ${rowBorder} items-start pt-2 min-h-[60px] whitespace-pre-wrap`}>
          {transaction.purpose}
        </div>

        {/* Signature Header */}
        <div className={`col-span-1 ${cellPadding}`}></div>
        <div className={`col-span-4 font-bold ${cellPadding}`}>Requested by:</div>
        <div className={`col-span-4 font-bold ${cellPadding}`}>Approved by:</div>

        {/* Signature Space */}
        <div className={`col-span-1 ${cellPadding}`}>Signature:</div>
        <div className={`col-span-4 ${cellPadding} h-12`}></div>
        <div className={`col-span-4 ${cellPadding} h-12`}></div>

        {/* Printed Name */}
        <div className={`col-span-1 ${cellPadding}`}>Printed Name:</div>
        <div className={`col-span-4 ${cellPadding} justify-center font-bold uppercase`}>{transaction.requestor}</div>
        <div className={`col-span-4 ${cellPadding} justify-center font-bold uppercase`}>CARLOS ROBERTO H. GALPO</div>

        {/* Designation */}
        <div className={`col-span-1 ${cellPadding}`}>Designation:</div>
        <div className={`col-span-4 ${cellPadding} justify-center`}>Position</div>
        <div className={`col-span-4 ${cellPadding} justify-center`}>Position</div>

        {/* Date */}
        <div className={`col-span-1 ${cellPadding}`}>Date:</div>
        <div className={`col-span-4 ${cellPadding}`}></div>
        <div className={`col-span-4 ${cellPadding}`}></div>
      </div>
    </PrintLayout>
  );
}
