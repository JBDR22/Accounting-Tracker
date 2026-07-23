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

export interface PRImportIssue {
  cell: string;
  field: string;
  message: string;
}

export type PRImportMode = 'master-monitoring' | 'official-template';

export interface PRImportHeader {
  division: string;
  prNumber: string;
  controlNumber: string;
  risNumber: string;
  orNumber: string;
  iarNumber: string;
  date: string;
  office: string;
  supplier: string;
  saiNumber: string;
  saiDate: string;
  purpose: string;
  requestor: string;
  approvedBy: string;
  requestorDesignation: string;
  approvedByDesignation: string;
  requestorDate: string;
  approvedByDate: string;
}

export interface PRImportItem {
  sourceRow: number;
  stockNo: string;
  unit: string;
  description: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
}

export interface PRImportRecord extends PRImportHeader {
  sourceRow: number;
  itemMode: 'detailed' | 'summary';
  items: PRImportItem[];
  amount: number;
}

export interface PRImportSkippedRow {
  sourceRow: number;
  prNumber: string;
  reason: string;
  errors: PRImportIssue[];
}

export interface PRImportDuplicate {
  sourceRow: number;
  prNumber: string;
  source: 'workbook' | 'database';
  message: string;
}

export interface PRImportMissingDefaults {
  division: boolean;
  office: boolean;
  supplier: boolean;
}

export interface PRImportPreviewResponse {
  valid: boolean;
  mode: PRImportMode;
  detectedSheetName: string;
  headerRow: number;
  headers: string[];
  rowsFound: number;
  records: PRImportRecord[];
  skippedRows: PRImportSkippedRow[];
  duplicates: PRImportDuplicate[];
  missingDefaults: PRImportMissingDefaults;
  errors: PRImportIssue[];
  warnings: PRImportIssue[];
}

export interface PRImportConfirmPayload {
  records: PRImportRecord[];
  defaults: {
    division?: string;
    office?: string;
    supplier?: string;
  };
}

export interface PRImportConfirmResult {
  importedCount: number;
  createdIds: number[];
  relatedDocuments: {
    risCreated: number;
    officialReceiptsCreated: number;
    iarCreated: number;
    skipped: number;
  };
}

export interface BulkDeletePurchaseRequestsResult {
  deletedCount: number;
  requestedCount: number;
  notFoundIds: string[];
}
