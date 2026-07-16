import prisma from '../lib/prisma';

// ==========================================
// CONSTANTS
// ==========================================

const VALID_STATUSES = ['Draft', 'Processing', 'Waiting for OR', 'Completed'] as const;
type PRStatus = (typeof VALID_STATUSES)[number];

// Reused include clause — always load items ordered by insertion.
const PR_INCLUDE = {
    items: {
        orderBy: { id: 'asc' as const },
    },
} as const;

// ==========================================
// DATE HELPERS
// ==========================================

/**
 * Converts a "YYYY-MM-DD" string from the frontend into a Date object for
 * Prisma. Returns null for empty / invalid / undefined values.
 */
function parseDate(value: string | undefined | null): Date | null {
    if (!value || value.trim() === '') return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
}

/**
 * Formats a Date object back to "YYYY-MM-DD" for the frontend.
 * Returns an empty string for null/undefined values.
 */
function formatDate(value: Date | null | undefined): string {
    if (!value) return '';
    // toISOString() → "YYYY-MM-DDTHH:mm:ss.sssZ"; slice the date part.
    return value.toISOString().slice(0, 10);
}

// ==========================================
// RESPONSE FORMATTER
// ==========================================

/**
 * Converts a raw Prisma PurchaseRequest record (with items) into the exact
 * shape the frontend PurchaseRequest TypeScript interface expects:
 *
 * - id / item ids   → stringified integers
 * - amount          → computed (sum of item totalCosts)
 * - item.totalCost  → computed (quantity × unitCost)
 * - Date fields     → formatted as "YYYY-MM-DD"
 * - nullable fields → empty string instead of null
 * - ris/pcv/iar/or  → null (linked in later milestones)
 */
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

    const amount = items.reduce(
        (sum: number, item: any) => sum + item.totalCost,
        0
    );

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
        // These relations are managed by later milestones.
        ris: null,
        pcv: null,
        iar: null,
        officialReceipt: null,
    };
}

// ==========================================
// INPUT TYPES
// ==========================================

interface PRItemInput {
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
}

// ==========================================
// SERVICE
// ==========================================

export const prService = {

    /** Return all PRs ordered newest first. */
    async getAll() {
        const records = await prisma.purchaseRequest.findMany({
            include: PR_INCLUDE,
            orderBy: { createdAt: 'desc' },
        });
        return records.map(formatPR);
    },

    /** Return a single PR by its integer ID. */
    async getById(id: number) {
        const record = await prisma.purchaseRequest.findUnique({
            where: { id },
            include: PR_INCLUDE,
        });
        if (!record) throw new Error('PR_NOT_FOUND');
        return formatPR(record);
    },

    /** Create a new PR. Status is always set to "Draft" regardless of input. */
    async create(data: CreatePRInput) {
        // --- Required field validation ---
        if (!data.prNumber?.trim()) throw new Error('VALIDATION_PR_NUMBER_REQUIRED');
        if (!data.date) throw new Error('VALIDATION_DATE_REQUIRED');
        if (!data.division?.trim()) throw new Error('VALIDATION_DIVISION_REQUIRED');
        if (!data.office?.trim()) throw new Error('VALIDATION_OFFICE_REQUIRED');
        if (!data.requestor?.trim()) throw new Error('VALIDATION_REQUESTOR_REQUIRED');
        if (!data.supplier?.trim()) throw new Error('VALIDATION_SUPPLIER_REQUIRED');
        if (!data.purpose?.trim()) throw new Error('VALIDATION_PURPOSE_REQUIRED');
        if (!data.items || data.items.length === 0) throw new Error('VALIDATION_ITEMS_REQUIRED');

        // --- Duplicate prNumber check ---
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
                status:                'Draft',  // always Draft on creation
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

    /**
     * Update an existing PR. Items, if provided, are replaced wholesale
     * (delete all existing, insert new ones). This matches the frontend
     * behavior where the whole form is re-submitted on save.
     */
    async update(id: number, data: UpdatePRInput) {
        // --- Existence check ---
        const existing = await prisma.purchaseRequest.findUnique({ where: { id } });
        if (!existing) throw new Error('PR_NOT_FOUND');

        // --- prNumber uniqueness (only if changing) ---
        if (data.prNumber && data.prNumber.trim() !== existing.prNumber) {
            const duplicate = await prisma.purchaseRequest.findUnique({
                where: { prNumber: data.prNumber.trim() },
            });
            if (duplicate) throw new Error('PR_NUMBER_DUPLICATE');
        }

        // --- Status validation ---
        if (data.status !== undefined && !VALID_STATUSES.includes(data.status as PRStatus)) {
            throw new Error('VALIDATION_STATUS_INVALID');
        }

        // --- Build partial update payload ---
        const updateData: Record<string, any> = {};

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

        // Items: replace all if provided.
        if (data.items !== undefined) {
            updateData.items = {
                deleteMany: {},
                create: data.items.map(item => ({
                    stockNo:     item.stockNo,
                    unit:        item.unit,
                    description: item.description,
                    quantity:    Number(item.quantity),
                    unitCost:    Number(item.unitCost),
                })),
            };
        }

        const record = await prisma.purchaseRequest.update({
            where: { id },
            data: updateData,
            include: PR_INCLUDE,
        });

        return formatPR(record);
    },

    /** Delete a PR and its items (cascade handled by the DB). */
    async delete(id: number) {
        const existing = await prisma.purchaseRequest.findUnique({ where: { id } });
        if (!existing) throw new Error('PR_NOT_FOUND');

        await prisma.purchaseRequest.delete({ where: { id } });
    },
};
