import React from 'react';
import type { PurchaseRequest } from '../../types';
import PrintLayout from '../../components/print/PrintLayout';

interface Props {
  transaction: PurchaseRequest;
  onClose: () => void;
}

export default function RISPrint({ transaction, onClose }: Props) {
  const ris = transaction.ris;
  if (!ris) return null;

  // Grid matching exact column widths from RIS-FOR-PETTY-CASH-TEMPLATE.xlsx
  // A:11.88 B:6.63 C:33.25 D:13.75 E:13.38 F:13.75 G:13.13 H:34.25
  const gridClasses = "grid grid-cols-[11.9fr_6.6fr_33.3fr_13.8fr_13.4fr_13.8fr_13.1fr_34.3fr] w-full border border-black text-[13px] leading-tight";
  const colBorder = "border-r border-black";
  const rowBorder = "border-b border-black";
  const cellPadding = "p-1 px-1.5 flex items-center";

  return (
    <PrintLayout onClose={onClose}>
      {/* Header section (No borders around header) */}
      <div className="w-full relative mb-4 font-serif">
        <div className="absolute right-0 top-0 italic font-sans text-[12px]">Appendix 63</div>
        <div className="text-center w-full flex flex-col items-center justify-center">
          <div className="text-[13px]">Republic of the Philippines</div>
          <div className="font-bold text-[14px]">DEPARTMENT OF INFORMATION AND COMMUNICATIONS TECHNOLOGY</div>
          <div className="text-[13px]">Regional Office No. V</div>
          <div className="text-[12px]">2/F Post Telecom Bldg. Lapu-Lapu St., Brgy. 25-Lapu-Lapu, Legazpi City, Albay</div>
        </div>
      </div>

      <div className="text-center font-bold text-lg mb-2 tracking-wider">
        REQUISITION AND ISSUE SLIP
      </div>

      <div className={gridClasses}>
        {/* Row 8: Entity Name, Fund Cluster */}
        <div className={`col-span-2 font-bold ${cellPadding} italic ${rowBorder}`}>Entity Name :</div>
        <div className={`col-span-4 ${cellPadding} ${colBorder} ${rowBorder}`}>{ris.entityName}</div>
        <div className={`col-span-2 font-bold italic ${cellPadding} ${rowBorder}`}>
          Fund Cluster : <span className="ml-2 font-normal non-italic border-b border-black min-w-[100px] inline-block">{ris.fundCluster}</span>
        </div>

        {/* Row 10: Division, Responsibility Center Code */}
        <div className={`col-span-1 font-bold italic ${cellPadding}`}>Division :</div>
        <div className={`col-span-4 ${cellPadding} ${colBorder}`}>{transaction.division}</div>
        <div className={`col-span-3 font-bold italic ${cellPadding} whitespace-nowrap`}>
          Responsibility Center Code : <span className="ml-2 font-normal non-italic border-b border-black min-w-[100px] inline-block">{ris.responsibilityCenterCode}</span>
        </div>

        {/* Row 11: Office, RIS No. */}
        <div className={`col-span-1 font-bold italic ${cellPadding} ${rowBorder}`}>Office :</div>
        <div className={`col-span-4 ${cellPadding} ${colBorder} ${rowBorder}`}>{transaction.office}</div>
        <div className={`col-span-3 font-bold italic ${cellPadding} ${rowBorder}`}>
          RIS No. : <span className="ml-2 font-normal non-italic border-b border-black min-w-[100px] inline-block">{ris.risNumber}</span>
        </div>

        {/* Header Row 1 (Requisition, Stock Available, Issue) */}
        <div className={`col-span-4 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Requisition</div>
        <div className={`col-span-2 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Stock Available?</div>
        <div className={`col-span-2 font-bold justify-center text-center ${cellPadding} ${rowBorder}`}>Issue</div>

        {/* Header Row 2 */}
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Stock No.</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Unit</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Description</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Quantity</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Yes</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>No</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Quantity</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${rowBorder}`}>Remarks</div>

        {/* Items Rows */}
        <div className="col-span-8 min-h-[400px] flex flex-col">
          {transaction.items.map((item, idx) => {
            const risItem = ris.items[item.id] || {};
            return (
              <div key={idx} className="grid grid-cols-[11.9fr_6.6fr_33.3fr_13.8fr_13.4fr_13.8fr_13.1fr_34.3fr] w-full">
                <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center`}>{item.stockNo || (idx + 1)}</div>
                <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center`}>{item.unit}</div>
                <div className={`col-span-1 ${cellPadding} ${colBorder} whitespace-pre-wrap`}>{item.description}</div>
                <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center font-bold`}>{item.quantity}</div>
                <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center font-bold`}>{risItem.stockAvailableYes ? 'Y' : ''}</div>
                <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center font-bold`}>{risItem.stockAvailableNo ? 'Y' : ''}</div>
                <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center font-bold`}>{risItem.issueQty ?? item.quantity}</div>
                <div className={`col-span-1 ${cellPadding} justify-start`}>{risItem.remarks}</div>
              </div>
            );
          })}
          
          {/* Terminator */}
          <div className="grid grid-cols-[11.9fr_6.6fr_33.3fr_13.8fr_13.4fr_13.8fr_13.1fr_34.3fr] w-full mt-2">
            <div className={`col-span-1 ${colBorder} h-6`}></div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-1 ${colBorder} flex justify-center font-bold`}>**NOTHING FOLLOWS**</div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-1`}></div>
          </div>
          
          {/* Fill remaining space */}
          <div className="flex-1 grid grid-cols-[11.9fr_6.6fr_33.3fr_13.8fr_13.4fr_13.8fr_13.1fr_34.3fr] w-full">
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div className={`${colBorder}`}></div>
            <div></div>
          </div>
        </div>

        {/* Purpose */}
        <div className={`col-span-1 italic ${cellPadding} ${rowBorder} border-t border-black items-start pt-2`}>Purpose:</div>
        <div className={`col-span-7 ${cellPadding} ${rowBorder} border-t border-black items-start pt-2 min-h-[60px] whitespace-pre-wrap`}>
          {transaction.purpose}
        </div>

        {/* Signatories Header */}
        <div className={`col-span-1 ${cellPadding}`}></div>
        <div className={`col-span-1 ${cellPadding}`}></div>
        <div className={`col-span-1 ${cellPadding}`}>Requested by:</div>
        <div className={`col-span-2 ${cellPadding}`}>Approved by:</div>
        <div className={`col-span-2 ${cellPadding}`}>Issued by:</div>
        <div className={`col-span-1 ${cellPadding}`}>Received by:</div>

        {/* Signature Line */}
        <div className={`col-span-1 ${cellPadding}`}>Signature :</div>
        <div className={`col-span-1 ${cellPadding} h-12`}></div>
        <div className={`col-span-1 ${cellPadding} h-12`}></div>
        <div className={`col-span-2 ${cellPadding} h-12`}></div>
        <div className={`col-span-2 ${cellPadding} h-12`}></div>
        <div className={`col-span-1 ${cellPadding} h-12`}></div>

        {/* Printed Name Line */}
        <div className={`col-span-1 ${cellPadding}`}>Printed Name:</div>
        <div className={`col-span-1 ${cellPadding}`}></div>
        <div className={`col-span-1 ${cellPadding} justify-center font-bold uppercase text-center`}>{ris.requestedBy}</div>
        <div className={`col-span-2 ${cellPadding} justify-center font-bold uppercase text-center`}>{ris.approvedBy}</div>
        <div className={`col-span-2 ${cellPadding} justify-center font-bold uppercase text-center`}>{ris.issuedBy}</div>
        <div className={`col-span-1 ${cellPadding} justify-center font-bold uppercase text-center`}>{ris.receivedBy}</div>

        {/* Designation Line */}
        <div className={`col-span-1 ${cellPadding}`}>Designation :</div>
        <div className={`col-span-1 ${cellPadding}`}></div>
        <div className={`col-span-1 ${cellPadding} justify-center text-center`}>{ris.requestedDesignation}</div>
        <div className={`col-span-2 ${cellPadding} justify-center text-center`}>{ris.approvedDesignation}</div>
        <div className={`col-span-2 ${cellPadding} justify-center text-center`}>{ris.issuedDesignation}</div>
        <div className={`col-span-1 ${cellPadding} justify-center text-center`}>{ris.receivedDesignation}</div>

        {/* Date Line */}
        <div className={`col-span-1 ${cellPadding}`}>Date :</div>
        <div className={`col-span-1 ${cellPadding}`}></div>
        <div className={`col-span-1 ${cellPadding} justify-center text-center`}>{ris.requestedDate}</div>
        <div className={`col-span-2 ${cellPadding} justify-center text-center`}>{ris.approvedDate}</div>
        <div className={`col-span-2 ${cellPadding} justify-center text-center`}>{ris.issuedDate}</div>
        <div className={`col-span-1 ${cellPadding} justify-center text-center`}>{ris.receivedDate}</div>
      </div>
    </PrintLayout>
  );
}
