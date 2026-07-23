import prisma from '../lib/prisma';

// ==========================================
// CONSTANTS
// ==========================================

const VALID_STATUSES = ['Draft', 'Processing', 'Waiting for OR', 'Completed'] as const;
type PRStatus = (typeof VALID_STATUSES)[number];

export interface BulkDeletePRResult {
    deletedCount: number;
    requestedCount: number;
    notFoundIds: number[];
}

const PR_INCLUDE = {
    items: {
        orderBy: { id: 'asc' as const },
        include: {
            risItem: true,
            iarItem: true,
        }
    },
    ris: true,
    pcv: true,
    iar: true,
    officialReceipt: true,
} as const;

// ==========================================
// DATE HELPERS
// ==========================================

function parseDate(value: string | undefined | null): Date | null {
    if (!value || value.trim() === '') return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
}

function formatDate(value: Date | null | undefined): string {
    if (!value) return '';
    return value.toISOString().slice(0, 10);
}

// ==========================================
// RESPONSE FORMATTER
// ==========================================

function formatPR(pr: any) {
    const items = pr.items.map((item: any) => ({
        id: String(item.id),
        stockNo: item.stockNo,
        unit: item.unit,
        description: item.description,
        quantity: item.quantity,
        unitCost: Number(item.unitCost),
        totalCost: item.quantity * Number(item.unitCost),
    }));

    const amount = items.reduce((sum: number, item: any) => sum + item.totalCost, 0);

    let ris = null;
    if (pr.ris) {
        const risItems: Record<string, any> = {};
        pr.items.forEach((item: any) => {
            if (item.risItem) {
                risItems[String(item.id)] = {
                    stockAvailableYes: item.risItem.stockAvailableYes,
                    stockAvailableNo: item.risItem.stockAvailableNo,
                    issueQty: item.risItem.issueQty,
                    remarks: item.risItem.remarks || '',
                };
            }
        });
        ris = {
            risNumber: pr.ris.risNumber,
            requestedBy: pr.ris.requestedBy || '',
            requestedDate: formatDate(pr.ris.requestedDate),
            approvedBy: pr.ris.approvedBy || '',
            approvedDate: formatDate(pr.ris.approvedDate),
            issuedBy: pr.ris.issuedBy || '',
            issuedDate: formatDate(pr.ris.issuedDate),
            receivedBy: pr.ris.receivedBy || '',
            receivedDate: formatDate(pr.ris.receivedDate),
            entityName: pr.ris.entityName || '',
            fundCluster: pr.ris.fundCluster || '',
            responsibilityCenterCode: pr.ris.responsibilityCenterCode || '',
            requestedDesignation: pr.ris.requestedDesignation || '',
            approvedDesignation: pr.ris.approvedDesignation || '',
            issuedDesignation: pr.ris.issuedDesignation || '',
            receivedDesignation: pr.ris.receivedDesignation || '',
            items: risItems,
        };
    }

    let pcv = null;
    if (pr.pcv) {
        pcv = {
            controlNumber: pr.pcv.controlNumber,
            payee: pr.pcv.payee || '',
            particulars: pr.pcv.particulars || '',
            amount: Number(pr.pcv.amount || 0),
            date: formatDate(pr.pcv.date),
            explanation: pr.pcv.explanation || '',
            supportingDocuments: pr.pcv.supportingDocuments || '',
            paymentInformation: pr.pcv.paymentInformation || '',
            responsibilityCenterCode: pr.pcv.responsibilityCenterCode || '',
            preparedBy: pr.pcv.preparedBy || '',
            approvedBy: pr.pcv.approvedBy || '',
            receivedBy: pr.pcv.receivedBy || '',
            entityName: pr.pcv.entityName || '',
            fundCluster: pr.pcv.fundCluster || '',
            address: pr.pcv.address || '',
            totalAmountGranted: Number(pr.pcv.totalAmountGranted || 0),
            totalAmountPaidPerOR: Number(pr.pcv.totalAmountPaidPerOR || 0),
            amountRefundedReimbursed: Number(pr.pcv.amountRefundedReimbursed || 0),
            requestedBy: pr.pcv.requestedBy || '',
            paidBy: pr.pcv.paidBy || '',
            cashReceivedBy: pr.pcv.cashReceivedBy || '',
            receivedRefund: pr.pcv.receivedRefund || false,
            reimbursementPaid: pr.pcv.reimbursementPaid || false,
            liquidationSubmitted: pr.pcv.liquidationSubmitted || false,
            pettyCashCustodian: pr.pcv.pettyCashCustodian || '',
            reimbursementReceivedBy: pr.pcv.reimbursementReceivedBy || '',
            dateOfRequest: formatDate(pr.pcv.dateOfRequest),
            dateOfLiquidation: formatDate(pr.pcv.dateOfLiquidation),
        };
    }

    let iar = null;
    if (pr.iar) {
        const iarItems: Record<string, any> = {};
        pr.items.forEach((item: any) => {
            if (item.iarItem) {
                iarItems[String(item.id)] = {
                    condition: item.iarItem.condition || '',
                };
            }
        });
        iar = {
            iarNumber: pr.iar.iarNumber,
            supplier: pr.iar.supplier || '',
            invoiceNumber: pr.iar.invoiceNumber || '',
            invoiceDate: formatDate(pr.iar.invoiceDate),
            inspectionDate: formatDate(pr.iar.inspectionDate),
            acceptanceDate: formatDate(pr.iar.acceptanceDate),
            inspectionOfficer: pr.iar.inspectionOfficer || '',
            acceptanceOfficer: pr.iar.acceptanceOfficer || '',
            remarks: pr.iar.remarks || '',
            dateReceived: formatDate(pr.iar.dateReceived),
            inspectionDetails: pr.iar.inspectionDetails || '',
            acceptanceDetails: pr.iar.acceptanceDetails || '',
            poNumber: pr.iar.poNumber || '',
            poDate: formatDate(pr.iar.poDate),
            iarDate: formatDate(pr.iar.iarDate),
            requisitioningOffice: pr.iar.requisitioningOffice || '',
            inspectedVerifiedOk: pr.iar.inspectedVerifiedOk || false,
            acceptanceComplete: pr.iar.acceptanceComplete || false,
            acceptancePartial: pr.iar.acceptancePartial || false,
            items: iarItems,
        };
    }

    let officialReceipt = null;
    if (pr.officialReceipt) {
        officialReceipt = {
            orNumber: pr.officialReceipt.orNumber,
            supplier: pr.officialReceipt.supplier || '',
            amount: Number(pr.officialReceipt.amount || 0),
            receiptDate: formatDate(pr.officialReceipt.receiptDate),
            paymentMethod: pr.officialReceipt.paymentMethod || '',
            remarks: pr.officialReceipt.remarks || '',
            fundCluster: pr.officialReceipt.fundCluster || '',
            dateReceived: formatDate(pr.officialReceipt.dateReceived),
            draweeBank: pr.officialReceipt.draweeBank || '',
            checkNumber: pr.officialReceipt.checkNumber || '',
            collectingOfficer: pr.officialReceipt.collectingOfficer || '',
        };
    }

    return {
        id: String(pr.id),
        prNumber: pr.prNumber,
        date: formatDate(pr.date),
        division: pr.division,
        office: pr.office,
        requestor: pr.requestor,
        supplier: pr.supplier,
        purpose: pr.purpose,
        amount,
        status: pr.status,
        controlNumber: pr.controlNumber ?? '',
        saiNumber: pr.saiNumber ?? '',
        saiDate: formatDate(pr.saiDate),
        requestorDesignation: pr.requestorDesignation ?? '',
        requestorDate: formatDate(pr.requestorDate),
        approvedBy: pr.approvedBy ?? '',
        approvedByDesignation: pr.approvedByDesignation ?? '',
        approvedByDate: formatDate(pr.approvedByDate),
        items,
        ris,
        pcv,
        iar,
        officialReceipt,
    };
}

// ==========================================
// INPUT TYPES
// ==========================================

interface PRItemInput {
    id?: string | number;
    stockNo: string;
    unit: string;
    description: string;
    quantity: number;
    unitCost: number;
}

interface CreatePRInput {
    prNumber: string;
    date: string;
    division: string;
    office: string;
    requestor: string;
    supplier: string;
    purpose: string;
    saiNumber?: string;
    saiDate?: string;
    requestorDesignation?: string;
    requestorDate?: string;
    approvedBy?: string;
    approvedByDesignation?: string;
    approvedByDate?: string;
    items: PRItemInput[];
    createdById: number;
}

interface UpdatePRInput {
    prNumber?: string;
    date?: string;
    division?: string;
    office?: string;
    requestor?: string;
    supplier?: string;
    purpose?: string;
    status?: string;
    controlNumber?: string;
    saiNumber?: string;
    saiDate?: string;
    requestorDesignation?: string;
    requestorDate?: string;
    approvedBy?: string;
    approvedByDesignation?: string;
    approvedByDate?: string;
    items?: PRItemInput[];
    ris?: any;
    pcv?: any;
    iar?: any;
    officialReceipt?: any;
}

// ==========================================
// SERVICE
// ==========================================

export const prService = {

    async getAll() {
        const records = await prisma.purchaseRequest.findMany({
            include: PR_INCLUDE,
            orderBy: { createdAt: 'desc' },
        });
        return records.map(formatPR);
    },

    async getById(id: number) {
        const record = await prisma.purchaseRequest.findUnique({
            where: { id },
            include: PR_INCLUDE,
        });
        if (!record) throw new Error('PR_NOT_FOUND');
        return formatPR(record);
    },

    async create(data: CreatePRInput) {
        if (!data.prNumber?.trim()) throw new Error('VALIDATION_PR_NUMBER_REQUIRED');
        if (!data.date) throw new Error('VALIDATION_DATE_REQUIRED');
        if (!data.division?.trim()) throw new Error('VALIDATION_DIVISION_REQUIRED');
        if (!data.office?.trim()) throw new Error('VALIDATION_OFFICE_REQUIRED');
        if (!data.requestor?.trim()) throw new Error('VALIDATION_REQUESTOR_REQUIRED');
        if (!data.supplier?.trim()) throw new Error('VALIDATION_SUPPLIER_REQUIRED');
        if (!data.purpose?.trim()) throw new Error('VALIDATION_PURPOSE_REQUIRED');
        if (!data.items || data.items.length === 0) throw new Error('VALIDATION_ITEMS_REQUIRED');

        const existing = await prisma.purchaseRequest.findUnique({
            where: { prNumber: data.prNumber.trim() },
        });
        if (existing) throw new Error('PR_NUMBER_DUPLICATE');

        const record = await prisma.purchaseRequest.create({
            data: {
                prNumber:              data.prNumber.trim(),
                date:                  new Date(data.date),
                division:              data.division.trim(),
                office:                data.office.trim(),
                requestor:             data.requestor.trim(),
                supplier:              data.supplier.trim(),
                purpose:               data.purpose.trim(),
                status:                'Draft',
                saiNumber:             data.saiNumber?.trim()             || null,
                saiDate:               parseDate(data.saiDate),
                requestorDesignation:  data.requestorDesignation?.trim()  || null,
                requestorDate:         parseDate(data.requestorDate),
                approvedBy:            data.approvedBy?.trim()            || null,
                approvedByDesignation: data.approvedByDesignation?.trim() || null,
                approvedByDate:        parseDate(data.approvedByDate),
                createdById:           data.createdById,
                items: {
                    create: data.items.map(item => ({
                        stockNo:     item.stockNo,
                        unit:        item.unit,
                        description: item.description,
                        quantity:    Number(item.quantity),
                        unitCost:    Number(item.unitCost),
                    })),
                },
            },
            include: PR_INCLUDE,
        });

        return formatPR(record);
    },

    async update(id: number, data: UpdatePRInput) {
        const existing = await prisma.purchaseRequest.findUnique({ where: { id } });
        if (!existing) throw new Error('PR_NOT_FOUND');

        if (data.prNumber && data.prNumber.trim() !== existing.prNumber) {
            const duplicate = await prisma.purchaseRequest.findUnique({
                where: { prNumber: data.prNumber.trim() },
            });
            if (duplicate) throw new Error('PR_NUMBER_DUPLICATE');
        }

        if (data.status !== undefined && !VALID_STATUSES.includes(data.status as PRStatus)) {
            throw new Error('VALIDATION_STATUS_INVALID');
        }

        const updateData: any = {};

        if (data.prNumber              !== undefined) updateData.prNumber              = data.prNumber.trim();
        if (data.date                  !== undefined) updateData.date                  = new Date(data.date);
        if (data.division              !== undefined) updateData.division              = data.division.trim();
        if (data.office                !== undefined) updateData.office                = data.office.trim();
        if (data.requestor             !== undefined) updateData.requestor             = data.requestor.trim();
        if (data.supplier              !== undefined) updateData.supplier              = data.supplier.trim();
        if (data.purpose               !== undefined) updateData.purpose               = data.purpose.trim();
        if (data.status                !== undefined) updateData.status                = data.status;
        if (data.controlNumber         !== undefined) updateData.controlNumber         = data.controlNumber?.trim()             || null;
        if (data.saiNumber             !== undefined) updateData.saiNumber             = data.saiNumber?.trim()                 || null;
        if (data.saiDate               !== undefined) updateData.saiDate               = parseDate(data.saiDate);
        if (data.requestorDesignation  !== undefined) updateData.requestorDesignation  = data.requestorDesignation?.trim()      || null;
        if (data.requestorDate         !== undefined) updateData.requestorDate         = parseDate(data.requestorDate);
        if (data.approvedBy            !== undefined) updateData.approvedBy            = data.approvedBy?.trim()                || null;
        if (data.approvedByDesignation !== undefined) updateData.approvedByDesignation = data.approvedByDesignation?.trim()     || null;
        if (data.approvedByDate        !== undefined) updateData.approvedByDate        = parseDate(data.approvedByDate);

        // Forms 1:1 Updates (using simple upsert, ignoring nulls completely)
        if (data.ris) {
            updateData.ris = {
                upsert: {
                    create: {
                        risNumber: data.ris.risNumber,
                        requestedBy: data.ris.requestedBy || null,
                        requestedDate: parseDate(data.ris.requestedDate),
                        approvedBy: data.ris.approvedBy || null,
                        approvedDate: parseDate(data.ris.approvedDate),
                        issuedBy: data.ris.issuedBy || null,
                        issuedDate: parseDate(data.ris.issuedDate),
                        receivedBy: data.ris.receivedBy || null,
                        receivedDate: parseDate(data.ris.receivedDate),
                        entityName: data.ris.entityName || null,
                        fundCluster: data.ris.fundCluster || null,
                        responsibilityCenterCode: data.ris.responsibilityCenterCode || null,
                        requestedDesignation: data.ris.requestedDesignation || null,
                        approvedDesignation: data.ris.approvedDesignation || null,
                        issuedDesignation: data.ris.issuedDesignation || null,
                        receivedDesignation: data.ris.receivedDesignation || null,
                    },
                    update: {
                        risNumber: data.ris.risNumber,
                        requestedBy: data.ris.requestedBy || null,
                        requestedDate: parseDate(data.ris.requestedDate),
                        approvedBy: data.ris.approvedBy || null,
                        approvedDate: parseDate(data.ris.approvedDate),
                        issuedBy: data.ris.issuedBy || null,
                        issuedDate: parseDate(data.ris.issuedDate),
                        receivedBy: data.ris.receivedBy || null,
                        receivedDate: parseDate(data.ris.receivedDate),
                        entityName: data.ris.entityName || null,
                        fundCluster: data.ris.fundCluster || null,
                        responsibilityCenterCode: data.ris.responsibilityCenterCode || null,
                        requestedDesignation: data.ris.requestedDesignation || null,
                        approvedDesignation: data.ris.approvedDesignation || null,
                        issuedDesignation: data.ris.issuedDesignation || null,
                        receivedDesignation: data.ris.receivedDesignation || null,
                    }
                }
            };
        }

        if (data.pcv) {
            updateData.pcv = {
                upsert: {
                    create: {
                        controlNumber: data.pcv.controlNumber,
                        payee: data.pcv.payee || null,
                        particulars: data.pcv.particulars || null,
                        amount: data.pcv.amount || 0,
                        date: parseDate(data.pcv.date),
                        explanation: data.pcv.explanation || null,
                        supportingDocuments: data.pcv.supportingDocuments || null,
                        paymentInformation: data.pcv.paymentInformation || null,
                        responsibilityCenterCode: data.pcv.responsibilityCenterCode || null,
                        preparedBy: data.pcv.preparedBy || null,
                        approvedBy: data.pcv.approvedBy || null,
                        receivedBy: data.pcv.receivedBy || null,
                        entityName: data.pcv.entityName || null,
                        fundCluster: data.pcv.fundCluster || null,
                        address: data.pcv.address || null,
                        totalAmountGranted: data.pcv.totalAmountGranted || 0,
                        totalAmountPaidPerOR: data.pcv.totalAmountPaidPerOR || 0,
                        amountRefundedReimbursed: data.pcv.amountRefundedReimbursed || 0,
                        requestedBy: data.pcv.requestedBy || null,
                        paidBy: data.pcv.paidBy || null,
                        cashReceivedBy: data.pcv.cashReceivedBy || null,
                        receivedRefund: data.pcv.receivedRefund || false,
                        reimbursementPaid: data.pcv.reimbursementPaid || false,
                        liquidationSubmitted: data.pcv.liquidationSubmitted || false,
                        pettyCashCustodian: data.pcv.pettyCashCustodian || null,
                        reimbursementReceivedBy: data.pcv.reimbursementReceivedBy || null,
                        dateOfRequest: parseDate(data.pcv.dateOfRequest),
                        dateOfLiquidation: parseDate(data.pcv.dateOfLiquidation),
                    },
                    update: {
                        controlNumber: data.pcv.controlNumber,
                        payee: data.pcv.payee || null,
                        particulars: data.pcv.particulars || null,
                        amount: data.pcv.amount || 0,
                        date: parseDate(data.pcv.date),
                        explanation: data.pcv.explanation || null,
                        supportingDocuments: data.pcv.supportingDocuments || null,
                        paymentInformation: data.pcv.paymentInformation || null,
                        responsibilityCenterCode: data.pcv.responsibilityCenterCode || null,
                        preparedBy: data.pcv.preparedBy || null,
                        approvedBy: data.pcv.approvedBy || null,
                        receivedBy: data.pcv.receivedBy || null,
                        entityName: data.pcv.entityName || null,
                        fundCluster: data.pcv.fundCluster || null,
                        address: data.pcv.address || null,
                        totalAmountGranted: data.pcv.totalAmountGranted || 0,
                        totalAmountPaidPerOR: data.pcv.totalAmountPaidPerOR || 0,
                        amountRefundedReimbursed: data.pcv.amountRefundedReimbursed || 0,
                        requestedBy: data.pcv.requestedBy || null,
                        paidBy: data.pcv.paidBy || null,
                        cashReceivedBy: data.pcv.cashReceivedBy || null,
                        receivedRefund: data.pcv.receivedRefund || false,
                        reimbursementPaid: data.pcv.reimbursementPaid || false,
                        liquidationSubmitted: data.pcv.liquidationSubmitted || false,
                        pettyCashCustodian: data.pcv.pettyCashCustodian || null,
                        reimbursementReceivedBy: data.pcv.reimbursementReceivedBy || null,
                        dateOfRequest: parseDate(data.pcv.dateOfRequest),
                        dateOfLiquidation: parseDate(data.pcv.dateOfLiquidation),
                    }
                }
            };
        }

        if (data.iar) {
            updateData.iar = {
                upsert: {
                    create: {
                        iarNumber: data.iar.iarNumber,
                        supplier: data.iar.supplier || null,
                        invoiceNumber: data.iar.invoiceNumber || null,
                        invoiceDate: parseDate(data.iar.invoiceDate),
                        inspectionDate: parseDate(data.iar.inspectionDate),
                        acceptanceDate: parseDate(data.iar.acceptanceDate),
                        inspectionOfficer: data.iar.inspectionOfficer || null,
                        acceptanceOfficer: data.iar.acceptanceOfficer || null,
                        remarks: data.iar.remarks || null,
                        dateReceived: parseDate(data.iar.dateReceived),
                        inspectionDetails: data.iar.inspectionDetails || null,
                        acceptanceDetails: data.iar.acceptanceDetails || null,
                        poNumber: data.iar.poNumber || null,
                        poDate: parseDate(data.iar.poDate),
                        iarDate: parseDate(data.iar.iarDate),
                        requisitioningOffice: data.iar.requisitioningOffice || null,
                        inspectedVerifiedOk: data.iar.inspectedVerifiedOk || false,
                        acceptanceComplete: data.iar.acceptanceComplete || false,
                        acceptancePartial: data.iar.acceptancePartial || false,
                    },
                    update: {
                        iarNumber: data.iar.iarNumber,
                        supplier: data.iar.supplier || null,
                        invoiceNumber: data.iar.invoiceNumber || null,
                        invoiceDate: parseDate(data.iar.invoiceDate),
                        inspectionDate: parseDate(data.iar.inspectionDate),
                        acceptanceDate: parseDate(data.iar.acceptanceDate),
                        inspectionOfficer: data.iar.inspectionOfficer || null,
                        acceptanceOfficer: data.iar.acceptanceOfficer || null,
                        remarks: data.iar.remarks || null,
                        dateReceived: parseDate(data.iar.dateReceived),
                        inspectionDetails: data.iar.inspectionDetails || null,
                        acceptanceDetails: data.iar.acceptanceDetails || null,
                        poNumber: data.iar.poNumber || null,
                        poDate: parseDate(data.iar.poDate),
                        iarDate: parseDate(data.iar.iarDate),
                        requisitioningOffice: data.iar.requisitioningOffice || null,
                        inspectedVerifiedOk: data.iar.inspectedVerifiedOk || false,
                        acceptanceComplete: data.iar.acceptanceComplete || false,
                        acceptancePartial: data.iar.acceptancePartial || false,
                    }
                }
            };
        }

        if (data.officialReceipt) {
            updateData.officialReceipt = {
                upsert: {
                    create: {
                        orNumber: data.officialReceipt.orNumber,
                        supplier: data.officialReceipt.supplier || null,
                        amount: data.officialReceipt.amount || 0,
                        receiptDate: parseDate(data.officialReceipt.receiptDate),
                        paymentMethod: data.officialReceipt.paymentMethod || null,
                        remarks: data.officialReceipt.remarks || null,
                        fundCluster: data.officialReceipt.fundCluster || null,
                        dateReceived: parseDate(data.officialReceipt.dateReceived),
                        draweeBank: data.officialReceipt.draweeBank || null,
                        checkNumber: data.officialReceipt.checkNumber || null,
                        collectingOfficer: data.officialReceipt.collectingOfficer || null,
                    },
                    update: {
                        orNumber: data.officialReceipt.orNumber,
                        supplier: data.officialReceipt.supplier || null,
                        amount: data.officialReceipt.amount || 0,
                        receiptDate: parseDate(data.officialReceipt.receiptDate),
                        paymentMethod: data.officialReceipt.paymentMethod || null,
                        remarks: data.officialReceipt.remarks || null,
                        fundCluster: data.officialReceipt.fundCluster || null,
                        dateReceived: parseDate(data.officialReceipt.dateReceived),
                        draweeBank: data.officialReceipt.draweeBank || null,
                        checkNumber: data.officialReceipt.checkNumber || null,
                        collectingOfficer: data.officialReceipt.collectingOfficer || null,
                    }
                }
            };
        }

        if (data.items !== undefined) {
            const validIds = data.items
                .map(i => Number(i.id))
                .filter(id => !isNaN(id));

            updateData.items = {
                deleteMany: {
                    id: { notIn: validIds }
                },
                upsert: data.items.map(item => {
                    const parsedId = Number(item.id);
                    const isNew = isNaN(parsedId);
                    const itemData = {
                        stockNo: item.stockNo,
                        unit: item.unit,
                        description: item.description,
                        quantity: Number(item.quantity),
                        unitCost: Number(item.unitCost),
                    };
                    return {
                        where: { id: isNew ? -1 : parsedId },
                        create: itemData,
                        update: itemData
                    };
                })
            };
        }

        const record = await prisma.purchaseRequest.update({
            where: { id },
            data: updateData,
            include: PR_INCLUDE,
        });

        if (data.ris?.items) {
            for (const [itemIdStr, risItemData] of Object.entries(data.ris.items)) {
                const prItemId = Number(itemIdStr);
                if (isNaN(prItemId)) continue;
                
                const belongsToPR = record.items.some(i => i.id === prItemId);
                if (!belongsToPR) continue;

                await prisma.rISItem.upsert({
                    where: { prItemId },
                    create: {
                        prItemId,
                        stockAvailableYes: (risItemData as any).stockAvailableYes || false,
                        stockAvailableNo: (risItemData as any).stockAvailableNo || false,
                        issueQty: Number((risItemData as any).issueQty) || 0,
                        remarks: (risItemData as any).remarks || null,
                    },
                    update: {
                        stockAvailableYes: (risItemData as any).stockAvailableYes || false,
                        stockAvailableNo: (risItemData as any).stockAvailableNo || false,
                        issueQty: Number((risItemData as any).issueQty) || 0,
                        remarks: (risItemData as any).remarks || null,
                    }
                });
            }
        }

        if (data.iar?.items) {
            for (const [itemIdStr, iarItemData] of Object.entries(data.iar.items)) {
                const prItemId = Number(itemIdStr);
                if (isNaN(prItemId)) continue;

                const belongsToPR = record.items.some(i => i.id === prItemId);
                if (!belongsToPR) continue;

                await prisma.iARItem.upsert({
                    where: { prItemId },
                    create: {
                        prItemId,
                        condition: (iarItemData as any).condition || null,
                    },
                    update: {
                        condition: (iarItemData as any).condition || null,
                    }
                });
            }
        }

        const finalRecord = await prisma.purchaseRequest.findUnique({
            where: { id },
            include: PR_INCLUDE,
        });

        return formatPR(finalRecord);
    },

    async bulkDelete(ids: number[]): Promise<BulkDeletePRResult> {
        const uniqueIds = [...new Set(ids)];

        return prisma.$transaction(async (transaction) => {
            const existing = await transaction.purchaseRequest.findMany({
                where: { id: { in: uniqueIds } },
                select: { id: true },
            });
            const existingIds = new Set(existing.map((record) => record.id));
            const notFoundIds = uniqueIds.filter((id) => !existingIds.has(id));

            const deleted = existing.length > 0
                ? await transaction.purchaseRequest.deleteMany({
                    where: { id: { in: existing.map((record) => record.id) } },
                })
                : { count: 0 };

            return {
                deletedCount: deleted.count,
                requestedCount: uniqueIds.length,
                notFoundIds,
            };
        });
    },

    async delete(id: number) {
        const existing = await prisma.purchaseRequest.findUnique({ where: { id } });
        if (!existing) throw new Error('PR_NOT_FOUND');

        await prisma.purchaseRequest.delete({ where: { id } });
    },
};
