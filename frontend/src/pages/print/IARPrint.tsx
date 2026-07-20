import type { PurchaseRequest } from '../../types';
import PrintLayout from '../../components/print/PrintLayout';

interface Props {
  transaction: PurchaseRequest;
  onClose: () => void;
}

export default function IARPrint({ transaction, onClose }: Props) {
  const iar = transaction.iar;
  if (!iar) return null;

  // Grid matching exact column widths from IAR-TEMPLATE.xlsx
  // A:1.8 B:6.2 C:8.1 D:13.7 E:7.1 F:3.8 G:7.0 H:9.3 I:5.0 J:7.1 K:10.8 L:12.4
  const gridClasses = "grid grid-cols-[1.8fr_6.2fr_8.1fr_13.7fr_7.1fr_3.8fr_7.0fr_9.3fr_5.0fr_7.1fr_10.8fr_12.4fr] w-full border border-black text-[13px] leading-tight";
  const colBorder = "border-r border-black";
  const rowBorder = "border-b border-black";
  const cellPadding = "p-1 px-1.5 flex items-center";

  const formatDate = (value?: string | null): string => {
    if (!value) return '';

    const trimmedValue = value.trim();
    const isoDateMatch = trimmedValue.match(
      /^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/
    );

    if (!isoDateMatch) return '';

    const [, year, month, day] = isoDateMatch;
    const parsedDate = new Date(
      Date.UTC(Number(year), Number(month) - 1, Number(day))
    );

    const isValid =
      parsedDate.getUTCFullYear() === Number(year) &&
      parsedDate.getUTCMonth() === Number(month) - 1 &&
      parsedDate.getUTCDate() === Number(day);

    return isValid ? `${month}/${day}/${year}` : '';
  };

  // Checkbox renderer helper
  const Checkbox = ({ checked }: { checked: boolean }) => (
    <div className="w-5 h-5 border border-black flex items-center justify-center font-bold text-lg">
      {checked ? '/' : ''}
    </div>
  );

  return (
    <PrintLayout onClose={onClose}>
      {/* Header section */}
      <div className="w-full relative mb-4 font-serif">
        <div className="text-center w-full flex flex-col items-center justify-center">
          <div className="font-bold text-[18px] tracking-wide mb-1">INSPECTION & ACCEPTANCE REPORT</div>
          <div className="text-[14px]">Regional Office No. V</div>
        </div>
      </div>

      <div className={gridClasses}>
        {/* Row 6: Supplier, AR No */}
        <div className={`col-span-2 font-bold ${cellPadding} italic ${rowBorder}`}>Supplier</div>
        <div className={`col-span-8 ${cellPadding} ${colBorder} ${rowBorder}`}>{iar.supplier}</div>
        <div className={`col-span-1 font-bold ${cellPadding} ${rowBorder}`}>AR No.</div>
        <div className={`col-span-1 ${cellPadding} ${rowBorder}`}>{iar.iarNumber}</div>

        {/* Row 7: PO No, Date, Invoice No, Date */}
        <div className={`col-span-2 font-bold ${cellPadding} italic ${rowBorder}`}>PO No.</div>
        <div className={`col-span-2 ${cellPadding} ${colBorder} ${rowBorder}`}>{iar.poNumber}</div>
        <div className={`col-span-1 font-bold ${cellPadding} italic ${rowBorder}`}>Date :</div>
        <div className={`col-span-2 ${cellPadding} ${colBorder} ${rowBorder}`}>{formatDate(iar.poDate)}</div>
        <div className={`col-span-1 font-bold ${cellPadding} italic ${rowBorder}`}>Invoice No.</div>
        <div className={`col-span-2 ${cellPadding} ${colBorder} ${rowBorder}`}>{iar.invoiceNumber}</div>
        <div className={`col-span-1 font-bold ${cellPadding} italic ${rowBorder}`}>Date</div>
        <div className={`col-span-1 ${cellPadding} ${rowBorder}`}>{formatDate(iar.iarDate)}</div>

        {/* Row 8: Requisitioning Office */}
        <div className={`col-span-4 font-bold ${cellPadding} italic ${rowBorder}`}>Requisitioning Office/Dept.</div>
        <div className={`col-span-8 ${cellPadding} ${rowBorder}`}>{iar.requisitioningOffice}</div>

        {/* Header Row 10 */}
        <div className={`col-span-2 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Item No.</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Unit</div>
        <div className={`col-span-8 font-bold justify-center text-center ${cellPadding} ${colBorder} ${rowBorder}`}>Description</div>
        <div className={`col-span-1 font-bold justify-center text-center ${cellPadding} ${rowBorder}`}>Quantity</div>

        {/* Items Rows */}
        <div className="col-span-12 min-h-[350px] flex flex-col">
          {transaction.items.map((item, idx) => (
            <div key={item.id} className="grid grid-cols-[1.8fr_6.2fr_8.1fr_13.7fr_7.1fr_3.8fr_7.0fr_9.3fr_5.0fr_7.1fr_10.8fr_12.4fr] w-full">
              <div className={`col-span-2 ${cellPadding} ${colBorder} justify-center`}>{item.stockNo || (idx + 1)}</div>
              <div className={`col-span-1 ${cellPadding} ${colBorder} justify-center`}>{item.unit}</div>
              <div className={`col-span-8 ${cellPadding} ${colBorder} whitespace-pre-wrap`}>{item.description}</div>
              <div className={`col-span-1 ${cellPadding} justify-center font-bold`}>{item.quantity}</div>
            </div>
          ))}
          
          {/* Terminator */}
          <div className="grid grid-cols-[1.8fr_6.2fr_8.1fr_13.7fr_7.1fr_3.8fr_7.0fr_9.3fr_5.0fr_7.1fr_10.8fr_12.4fr] w-full mt-2">
            <div className={`col-span-2 ${colBorder} h-6`}></div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-8 ${colBorder} flex justify-center font-bold`}>**NOTHING FOLLOWS**</div>
            <div className={`col-span-1`}></div>
          </div>
          
          {/* Fill remaining space */}
          <div className="flex-1 grid grid-cols-[1.8fr_6.2fr_8.1fr_13.7fr_7.1fr_3.8fr_7.0fr_9.3fr_5.0fr_7.1fr_10.8fr_12.4fr] w-full">
            <div className={`col-span-2 ${colBorder}`}></div>
            <div className={`col-span-1 ${colBorder}`}></div>
            <div className={`col-span-8 ${colBorder}`}></div>
            <div className={`col-span-1`}></div>
          </div>
        </div>

        {/* Row 32: INSPECTION & ACCEPTANCE */}
        <div className={`col-span-6 font-bold justify-center text-center ${cellPadding} ${colBorder} border-t border-b border-black text-[14px]`}>INSPECTION</div>
        <div className={`col-span-6 font-bold justify-center text-center ${cellPadding} border-t border-b border-black text-[14px]`}>ACCEPTANCE</div>

        {/* Row 34: Dates */}
        <div className={`col-span-1 ${cellPadding}`}></div>
        <div className={`col-span-2 ${cellPadding} justify-start`}>Date Inspected:</div>
        <div className={`col-span-2 ${cellPadding} border-b border-black justify-center font-bold`}>{formatDate(iar.inspectionDate)}</div>
        <div className={`col-span-1 ${cellPadding} ${colBorder}`}></div>

        <div className={`col-span-1 ${cellPadding}`}></div>
        <div className={`col-span-2 ${cellPadding} justify-start`}>Date Received:</div>
        <div className={`col-span-2 ${cellPadding} border-b border-black justify-center font-bold`}>{formatDate(iar.dateReceived || iar.acceptanceDate)}</div>
        <div className={`col-span-1 ${cellPadding}`}></div>

        {/* Checkboxes row 36 */}
        <div className={`col-span-1 ${cellPadding} pt-4 pb-1 justify-end`}><Checkbox checked={!!iar.inspectedVerifiedOk} /></div>
        <div className={`col-span-4 ${cellPadding} pt-4 pb-1 text-center font-bold`}>Inspected, verified and found OK as to quantity and specifications</div>
        <div className={`col-span-1 ${cellPadding} ${colBorder}`}></div>

        <div className={`col-span-2 ${cellPadding} pt-4 pb-1 justify-end`}><Checkbox checked={!!iar.acceptanceComplete} /></div>
        <div className={`col-span-3 ${cellPadding} pt-4 pb-1 font-bold`}>Complete</div>
        <div className={`col-span-1 ${cellPadding}`}></div>

        {/* Checkboxes row 38 */}
        <div className={`col-span-1 ${cellPadding}`}></div>
        <div className={`col-span-4 ${cellPadding}`}></div>
        <div className={`col-span-1 ${cellPadding} ${colBorder}`}></div>

        <div className={`col-span-2 ${cellPadding} py-1 justify-end`}><Checkbox checked={!!iar.acceptancePartial} /></div>
        <div className={`col-span-3 ${cellPadding} py-1 font-bold`}>Partial</div>
        <div className={`col-span-1 ${cellPadding}`}></div>

        {/* Spacer before signatures */}
        <div className={`col-span-6 h-8 ${colBorder}`}></div>
        <div className={`col-span-6 h-8`}></div>

        {/* Signatures Name (Row 43) */}
        <div className={`col-span-1`}></div>
        <div className={`col-span-4 border-b border-black text-center font-bold uppercase`}>{iar.inspectionOfficer}</div>
        <div className={`col-span-1 ${colBorder}`}></div>
        
        <div className={`col-span-1`}></div>
        <div className={`col-span-1`}></div>
        <div className={`col-span-3 border-b border-black text-center font-bold uppercase`}>{iar.acceptanceOfficer}</div>
        <div className={`col-span-1`}></div>

        {/* Signatures Title (Row 44) */}
        <div className={`col-span-1 pb-4`}></div>
        <div className={`col-span-4 text-center text-[12px] pb-4`}>Inspection Officer</div>
        <div className={`col-span-1 pb-4 ${colBorder}`}></div>

        <div className={`col-span-1 pb-4`}></div>
        <div className={`col-span-1 pb-4`}></div>
        <div className={`col-span-3 text-center text-[12px] pb-4`}>Inspection And Acceptance Lead</div>
        <div className={`col-span-1 pb-4`}></div>

      </div>
    </PrintLayout>
  );
}
