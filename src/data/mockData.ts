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
  stockAvailable: string;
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
  items: PRItem[];
  ris?: RISData;
  pcv?: PCVData;
  iar?: IARData;
  officialReceipt?: ORData;
}

export const MOCK_PURCHASE_REQUESTS: PurchaseRequest[] = [
  {
    id: 'pr-1',
    prNumber: 'PR-2026-07-001',
    controlNumber: 'CTRL-26-001',
    date: '2026-07-01',
    division: 'Administrative',
    office: 'HR Dept',
    requestor: 'Eleanor Shellstrop',
    supplier: 'Office World Corp',
    purpose: 'Q3 Office Supplies Replenishment',
    amount: 15400.00,
    status: 'Processing',
    items: [
      { id: 'item-1', stockNo: 'SN-001', unit: 'Ream', description: 'A4 Bond Paper', quantity: 50, unitCost: 200, totalCost: 10000 },
      { id: 'item-2', stockNo: 'SN-002', unit: 'Box', description: 'Ballpens (Black)', quantity: 100, unitCost: 54, totalCost: 5400 }
    ]
  },
  {
    id: 'pr-2',
    prNumber: 'PR-2026-07-002',
    controlNumber: 'CTRL-26-002',
    date: '2026-07-03',
    division: 'Finance',
    office: 'Accounting',
    requestor: 'Tahani Al-Jamil',
    supplier: 'Tech Innovators Inc.',
    purpose: 'Procurement of New Laptops',
    amount: 125000.00,
    status: 'Waiting for OR',
    items: [
      { id: 'item-3', stockNo: 'SN-003', unit: 'Unit', description: 'Business Laptop Core i7', quantity: 2, unitCost: 62500, totalCost: 125000 }
    ]
  },
  {
    id: 'pr-3',
    prNumber: 'PR-2026-07-005',
    controlNumber: 'CTRL-26-003',
    date: '2026-07-06',
    division: 'Operations',
    office: 'Logistics',
    requestor: 'Jason Mendoza',
    supplier: 'AutoParts Master',
    purpose: 'Vehicle Maintenance Tools',
    amount: 8500.00,
    status: 'Draft',
    items: [
      { id: 'item-4', stockNo: 'SN-004', unit: 'Set', description: 'Wrench Set', quantity: 1, unitCost: 3500, totalCost: 3500 },
      { id: 'item-5', stockNo: 'SN-005', unit: 'Unit', description: 'Hydraulic Jack', quantity: 1, unitCost: 5000, totalCost: 5000 }
    ]
  },
  {
    id: 'pr-4',
    prNumber: 'PR-2026-07-008',
    controlNumber: 'CTRL-26-004',
    date: '2026-07-07',
    division: 'Administrative',
    office: 'IT Support',
    requestor: 'Chidi Anagonye',
    supplier: 'Network Solutions Co.',
    purpose: 'Server Room Cooling Units Maintenance',
    amount: 45000.00,
    status: 'Completed',
    items: [
      { id: 'item-6', stockNo: 'SN-006', unit: 'Unit', description: 'Aircon Cleaning & Freon Recharging', quantity: 2, unitCost: 15000, totalCost: 30000 },
      { id: 'item-7', stockNo: 'SN-007', unit: 'Pc', description: 'Replacement Filters', quantity: 4, unitCost: 3750, totalCost: 15000 }
    ]
  }
];
