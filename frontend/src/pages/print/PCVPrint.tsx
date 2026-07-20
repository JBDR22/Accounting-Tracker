import type { PurchaseRequest } from '../../types';
import PrintLayout from '../../components/print/PrintLayout';

interface Props {
  transaction: PurchaseRequest;
  onClose: () => void;
}

export default function PCVPrint({ transaction, onClose }: Props) {
  const pcv = transaction.pcv;
  if (!pcv) return null;

  // Exact CSS Grid matching the 8 columns from PCV-Template.xlsx
  // A:13.1 B:14.4 C:7.3 D:8.6 E:14.4 F:9.1 G:13.0 H:10.0
  const gridClasses = "grid grid-cols-[13.1fr_14.4fr_7.3fr_8.6fr_14.4fr_9.1fr_13.0fr_10.0fr] w-full border border-black text-[12px] leading-tight";
  
  const formatDate = (value?: string | null): string => {
    if (!value) return '';
    const trimmedValue = value.trim();
    const isoDateMatch = trimmedValue.match(/^(\d{4})-(\d{2})-(\d{2})(?:T.*)?$/);
    if (!isoDateMatch) return '';
    const [, year, month, day] = isoDateMatch;
    const parsedDate = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
    const isValid =
      parsedDate.getUTCFullYear() === Number(year) &&
      parsedDate.getUTCMonth() === Number(month) - 1 &&
      parsedDate.getUTCDate() === Number(day);
    return isValid ? `${month}/${day}/${year}` : '';
  };

  const formatAmount = (value?: number | null): string => {
    if (
      value === undefined ||
      value === null ||
      !Number.isFinite(value)
    ) {
      return '';
    }

    return value.toLocaleString('en-PH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const Checkbox = ({ checked }: { checked?: boolean }) => (
    <div className="w-4 h-4 border border-black flex items-center justify-center font-bold">
      {checked ? '/' : ''}
    </div>
  );

  return (
    <PrintLayout onClose={onClose}>
      {/* Header Appendix */}
      <div className="w-full flex justify-end font-bold italic pr-2 text-sm mb-1">
        Appendix 48
      </div>

      <div className={gridClasses}>
        {/* Row 3: Title */}
        <div className="col-span-5 flex items-center justify-center font-bold text-[18px] py-1">
          PETTY CASH VOUCHER
        </div>
        <div className="col-span-3 flex items-center font-bold px-2 py-1">
          No. : <span className="ml-2 font-normal">{pcv.controlNumber}</span>
        </div>

        {/* Row 5: Entity / Date */}
        <div className="col-span-5 px-2 py-1 font-bold">
          Entity Name : <span className="font-normal">{pcv.entityName || 'DICT'}</span>
        </div>
        <div className="col-span-3 px-2 py-1 font-bold flex">
          Date: <span className="font-normal ml-2">{formatDate(pcv.date)}</span>
        </div>

        {/* Row 6: Fund Cluster */}
        <div className="col-span-5 px-2 py-1 font-bold border-b border-black">
          Fund Cluster: <span className="font-normal">{pcv.fundCluster || 'Regional Office No. V'}</span>
        </div>
        <div className="col-span-3 border-b border-black"></div>

        {/* Row 8-9: Payee / RC Code */}
        <div className="col-span-1 px-2 py-1 font-bold">Payee/Office :</div>
        <div className="col-span-4 px-2 py-1 font-bold underline underline-offset-4">{pcv.payee}</div>
        <div className="col-span-3 px-2 py-1 flex flex-col">
          <span className="font-bold">Responsibility Center Code:</span>
          <span className="mt-1 flex-1 text-center border-b border-black mx-4 pb-1">{pcv.responsibilityCenterCode}</span>
        </div>
        <div className="col-span-1 px-2 py-1 font-bold border-b border-black">Address :</div>
        <div className="col-span-4 px-2 py-1 border-b border-black">{pcv.address}</div>
        <div className="col-span-3 border-b border-black"></div>

        {/* Row 12: Headers for sections */}
        <div className="col-span-4 font-bold text-center py-2 border-r border-b border-black">
          I. To be filled out upon request
        </div>
        <div className="col-span-4 font-bold text-center py-2 border-b border-black">
          II. To be filled out upon liquidation
        </div>

        {/* Rows 14: Particulars / Amounts */}
        <div className="col-span-2 font-bold text-center py-1 border-r border-b border-black">Particulars</div>
        <div className="col-span-2 font-bold text-center py-1 border-r border-b border-black">Amount</div>
        <div className="col-span-4 font-bold py-1 border-b border-black"></div>

        {/* Rows 15-22 Section */}
        <div className="col-span-4 grid grid-cols-[13.1fr_14.4fr_7.3fr_8.6fr] border-r border-black">
          {/* We will just put one big cell for particulars for now, but to preserve borders we can span */}
          <div className="col-span-2 px-2 py-1 border-r border-black min-h-[160px] whitespace-pre-wrap">{pcv.particulars}</div>
          <div className="col-span-2 px-2 py-1 text-center font-bold">{formatAmount(pcv.amount)}</div>
        </div>

        <div className="col-span-4 grid grid-cols-[14.4fr_9.1fr_13.0fr_10.0fr]">
          <div className="col-span-2 px-2 py-1 border-r border-b border-black font-bold">Total Amount Granted</div>
          <div className="col-span-2 px-2 py-1 border-b border-black text-center font-bold">{formatAmount(pcv.totalAmountGranted)}</div>
          
          <div className="col-span-2 px-2 py-1 border-r border-b border-black">Total Amount Paid per<br/>OR/Invoice No.</div>
          <div className="col-span-2 px-2 py-1 border-b border-black text-center">{formatAmount(pcv.totalAmountPaidPerOR)}</div>
          
          <div className="col-span-2 px-2 py-1 border-r border-b border-black">Amount Refunded/<br/>(Reimbursed)</div>
          <div className="col-span-2 px-2 py-1 border-b border-black text-center">{formatAmount(pcv.amountRefundedReimbursed)}</div>
          
          <div className="col-span-4 flex items-center px-4 py-2 flex-1">
             {/* Space for the rest of section II before row 23 */}
          </div>
        </div>

        {/* The bottom separator before Row 23 */}
        <div className="col-span-8 border-t border-black"></div>

        {/* Rows 23-33: Section I signatures and Section II liquidations */}
        {/* We will split into two columns (4 cols each) for easier layout */}
        <div className="col-span-4 border-r border-black flex flex-col pt-2">
           <div className="px-2">Requested by:</div>
           <div className="text-center font-bold mt-8 uppercase underline underline-offset-4">{pcv.requestedBy}</div>
           <div className="text-center text-[10px]">Signature over Printed Name</div>
           <div className="text-center text-[10px] mb-4">Name of Requestor</div>

           <div className="border-t border-black px-2 pt-2">Approved by:</div>
           <div className="text-center font-bold mt-8 uppercase underline underline-offset-4">{pcv.approvedBy}</div>
           <div className="text-center text-[10px]">Signature over Printed Name</div>
           <div className="text-center text-[10px] mb-4">Name of Immediate Supervisor</div>
        </div>

        <div className="col-span-4 flex flex-col pt-2 px-4 relative">
            <div className="flex items-center space-x-2 mb-2">
              <Checkbox checked={!!pcv.receivedRefund} />
              <span>Received Refund</span>
            </div>
            <div className="flex items-center space-x-2 mb-6">
              <Checkbox checked={!!pcv.reimbursementPaid} />
              <span>Reimbursement Paid</span>
            </div>
            
            <div className="text-center font-bold uppercase underline underline-offset-4">{pcv.pettyCashCustodian}</div>
            <div className="text-center text-[10px]">Signature over Printed Name</div>
            <div className="text-center text-[10px] font-bold">Petty Cash Custodian</div>
        </div>

        {/* Row 34: border */}
        <div className="col-span-8 border-t border-black"></div>

        {/* Rows 34-44 */}
        <div className="col-span-4 border-r border-black flex flex-col pt-2">
           <div className="px-2">Paid by:</div>
           <div className="text-center font-bold mt-8 uppercase underline underline-offset-4">{pcv.paidBy}</div>
           <div className="text-center text-[10px]">Signature over Printed Name</div>
           <div className="text-center text-[10px] font-bold mb-4">Petty Cash Custodian</div>
           
           <div className="border-t border-black px-2 pt-2">Cash Received by:</div>
           <div className="text-center font-bold mt-8 uppercase underline underline-offset-4">{pcv.cashReceivedBy}</div>
           <div className="text-center text-[10px]">Signature over Printed Name</div>
           <div className="text-center text-[10px] font-bold mb-2">Payee</div>
           <div className="px-2 pb-2">Date: <span className="ml-2 border-b border-black w-24 inline-block text-center">{formatDate(pcv.dateOfRequest)}</span></div>
        </div>

        <div className="col-span-4 flex flex-col pt-2 px-4 relative">
            <div className="flex items-center space-x-2 mb-6 mt-4">
              <Checkbox checked={!!pcv.liquidationSubmitted} />
              <span>Liquidation Submitted</span>
            </div>
            
            <div className="border-t border-black -mx-4 px-4 pt-2 mt-auto">
               <div className="mb-8">Reimbursement Received by:</div>
               <div className="text-center font-bold uppercase underline underline-offset-4">{pcv.reimbursementReceivedBy}</div>
               <div className="text-center text-[10px]">Signature over Printed Name</div>
               <div className="text-center text-[10px] font-bold mb-2">Payee</div>
               <div className="pb-2">Date: <span className="ml-2 border-b border-black w-24 inline-block text-center">{formatDate(pcv.dateOfLiquidation)}</span></div>
            </div>
        </div>
      </div>
    </PrintLayout>
  );
}
