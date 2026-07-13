export interface PRItem {
  id: string;
  stockNo: string;
  unit: string;
  description: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface RISItemData {
  stockAvailableYes?: boolean;
  stockAvailableNo?: boolean;
  issueQty: number;
  remarks: string;
}

export interface RISData {
  risNumber: string;
  requestedBy: string;
  requestedDate: string;
  approvedBy: string;
  approvedDate: string;
  issuedBy: string;
  issuedDate: string;
  receivedBy: string;
  receivedDate: string;
  entityName?: string;
  fundCluster?: string;
  responsibilityCenterCode?: string;
  requestedDesignation?: string;
  approvedDesignation?: string;
  issuedDesignation?: string;
  receivedDesignation?: string;
  items: Record<string, RISItemData>;
}

export interface PCVData {
  controlNumber: string;
  payee: string;
  particulars: string;
  amount: number;
  date: string;
  explanation: string;
  supportingDocuments: string;
  // Additional UI fields
  paymentInformation?: string;
  responsibilityCenterCode?: string;
  preparedBy?: string;
  approvedBy?: string;
  receivedBy?: string;
  entityName?: string;
  fundCluster?: string;
  address?: string;
  totalAmountGranted?: number;
  totalAmountPaidPerOR?: number;
  amountRefundedReimbursed?: number;
  requestedBy?: string;
  paidBy?: string;
  cashReceivedBy?: string;
  receivedRefund?: boolean;
  reimbursementPaid?: boolean;
  liquidationSubmitted?: boolean;
  pettyCashCustodian?: string;
  reimbursementReceivedBy?: string;
  dateOfRequest?: string;
  dateOfLiquidation?: string;
}

export interface IARItemData {
  condition: string;
}

export interface IARData {
  iarNumber: string;
  supplier: string;
  invoiceNumber: string;
  invoiceDate: string;
  inspectionDate: string;
  acceptanceDate: string;
  inspectionOfficer: string;
  acceptanceOfficer: string;
  remarks: string;
  dateReceived?: string;
  inspectionDetails?: string;
  acceptanceDetails?: string;
  poNumber?: string;
  poDate?: string;
  iarDate?: string;
  requisitioningOffice?: string;
  inspectedVerifiedOk?: boolean;
  acceptanceComplete?: boolean;
  acceptancePartial?: boolean;
  items: Record<string, IARItemData>;
}

export interface ORData {
  orNumber: string;
  supplier: string;
  amount: number;
  receiptDate: string;
  paymentMethod: string;
  remarks: string;
  // UI Fields
  fundCluster?: string;
  dateReceived?: string;
  draweeBank?: string;
  checkNumber?: string;
  collectingOfficer?: string;
}

export interface PurchaseRequest {
  id: string;
  prNumber: string;
  controlNumber: string;
  date: string;
  division: string;
  office: string;
  requestor: string;
  supplier: string;
  purpose: string;
  amount: number;
  status: 'Draft' | 'Processing' | 'Waiting for OR' | 'Completed';
  saiNumber?: string;
  saiDate?: string;
  requestorDesignation?: string;
  requestorDate?: string;
  approvedBy?: string;
  approvedByDesignation?: string;
  approvedByDate?: string;
  items: PRItem[];
  ris?: RISData;
  pcv?: PCVData;
  iar?: IARData;
  officialReceipt?: ORData;
}


