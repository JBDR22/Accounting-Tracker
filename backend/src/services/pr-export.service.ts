import path from 'path';
import ExcelJS from 'exceljs';
import prisma from '../lib/prisma';

const TEMPLATE_PATH = path.resolve(
    __dirname,
    '../../templates/Purchase-Request-TEMPLATE.xlsx',
);
const WORKSHEET_NAME = 'PR TEMPLATE';
const EXAMPLE_WORKSHEET_NAMES = ['Oil Filter', 'fluorescent'];
const FIRST_ITEM_ROW = 9;
const LAST_ITEM_ROW = 30;
const MAX_ITEMS = LAST_ITEM_ROW - FIRST_ITEM_ROW + 1;
const ITEM_DESCRIPTION_CHARS_PER_LINE = 58;
const ITEM_ROW_MAX_HEIGHT = 60;
const PURPOSE_CHARS_PER_LINE = 95;
const PURPOSE_ROW_MAX_HEIGHT = 60;
const WRAPPED_LINE_HEIGHT = 14;
const MONITORING_DEFAULT_OFFICE = 'DICT Regional Office No. V';
const MONITORING_PR_OFFICE_DISPLAY = 'DICT- REGION V';

export type PRExportErrorCode =
    | 'PR_NOT_FOUND'
    | 'PR_NUMBER_REQUIRED'
    | 'PR_DATE_REQUIRED'
    | 'PR_DATE_INVALID'
    | 'PR_DIVISION_REQUIRED'
    | 'PR_OFFICE_REQUIRED'
    | 'PR_PURPOSE_REQUIRED'
    | 'PR_REQUESTOR_REQUIRED'
    | 'PR_ITEMS_REQUIRED'
    | 'PR_ITEM_LIMIT_EXCEEDED'
    | 'PR_ITEM_QUANTITY_INVALID'
    | 'PR_ITEM_UNIT_COST_INVALID'
    | 'PR_ITEM_TOTAL_COST_INVALID'
    | 'PR_GRAND_TOTAL_INVALID'
    | 'PR_TEMPLATE_INVALID';

export class PRExportError extends Error {
    constructor(public readonly code: PRExportErrorCode) {
        super(code);
        this.name = 'PRExportError';
    }
}

type ExportDate = Date | string | null | undefined;

interface PRExportItem {
    stockNo: string | null;
    unit: string | null;
    description: string | null;
    quantity: number;
    unitCost: number;
    totalCost: number;
}

export interface PRExportData {
    prNumber: string | null;
    date: ExportDate;
    division: string | null;
    office: string | null;
    purpose: string | null;
    requestor: string | null;
    saiNumber?: string | null;
    saiDate?: ExportDate;
    requestorDesignation?: string | null;
    requestorDate?: ExportDate;
    approvedBy?: string | null;
    approvedByDesignation?: string | null;
    approvedByDate?: ExportDate;
    items: PRExportItem[];
    amount: number;
}

export interface PRExportResult {
    buffer: Buffer;
    prNumber: string;
}

function text(value: string | null | undefined): string {
    return value?.trim() ?? '';
}

function requiredText(
    value: string | null | undefined,
    code: PRExportErrorCode,
): string {
    const trimmed = text(value);
    if (!trimmed) throw new PRExportError(code);
    return trimmed;
}

function parseCalendarDate(value: ExportDate): Date | null {
    if (value instanceof Date) {
        return Number.isFinite(value.getTime()) ? new Date(value.getTime()) : null;
    }

    const trimmed = typeof value === 'string' ? value.trim() : '';
    const match = /^(\d{4})-(\d{2})-(\d{2})(T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?(?:Z|[+-]\d{2}:\d{2})?)?$/.exec(trimmed);
    if (!match) return null;

    if (match[4] && !Number.isFinite(Date.parse(trimmed))) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const parsed = new Date(Date.UTC(year, month - 1, day));

    if (
        parsed.getUTCFullYear() !== year
        || parsed.getUTCMonth() !== month - 1
        || parsed.getUTCDate() !== day
    ) {
        return null;
    }

    return parsed;
}

function requiredDate(value: ExportDate): Date {
    const missing = value === null
        || value === undefined
        || (typeof value === 'string' && value.trim() === '');
    if (missing) throw new PRExportError('PR_DATE_REQUIRED');

    const parsed = parseCalendarDate(value);
    if (!parsed) throw new PRExportError('PR_DATE_INVALID');
    return parsed;
}

function optionalDate(value: ExportDate): Date | null {
    return parseCalendarDate(value);
}

function formatCombinedDate(value: Date | null): string {
    if (!value) return 'Date:';
    const month = String(value.getUTCMonth() + 1).padStart(2, '0');
    const day = String(value.getUTCDate()).padStart(2, '0');
    const year = String(value.getUTCFullYear()).slice(-2);
    return `Date: ${month}-${day}-${year}`;
}

function finiteNumber(value: number, code: PRExportErrorCode): number {
    if (!Number.isFinite(value)) throw new PRExportError(code);
    return value;
}

function sameText(value: string, expected: string): boolean {
    return value.localeCompare(expected, 'en-US', { sensitivity: 'accent' }) === 0;
}

function formatOfficeForOfficialPR(value: string): string {
    return sameText(value, MONITORING_DEFAULT_OFFICE)
        ? MONITORING_PR_OFFICE_DISPLAY
        : value;
}

function wrappedLineCount(value: string, charactersPerLine: number): number {
    return Math.max(
        1,
        ...value.split(/\r?\n/).map((line) => Math.max(1, Math.ceil(line.length / charactersPerLine))),
    );
}

function makeRangeWrapSafe(
    worksheet: ExcelJS.Worksheet,
    row: number,
    firstColumn: number,
    lastColumn: number,
    value: string,
    charactersPerLine: number,
    maximumHeight: number,
): void {
    for (let column = firstColumn; column <= lastColumn; column += 1) {
        const cell = worksheet.getCell(row, column);
        cell.alignment = {
            ...cell.alignment,
            vertical: wrappedLineCount(value, charactersPerLine) > 1 ? 'top' : (cell.alignment?.vertical ?? 'middle'),
            wrapText: true,
        };
    }

    const currentHeight = worksheet.getRow(row).height ?? WRAPPED_LINE_HEIGHT;
    const requiredHeight = wrappedLineCount(value, charactersPerLine) * WRAPPED_LINE_HEIGHT + 2;
    worksheet.getRow(row).height = Math.min(maximumHeight, Math.max(currentHeight, requiredHeight));
}

export async function buildPurchaseRequestWorkbook(data: PRExportData): Promise<Buffer> {
    const prNumber = requiredText(data.prNumber, 'PR_NUMBER_REQUIRED');
    const prDate = requiredDate(data.date);
    const division = requiredText(data.division, 'PR_DIVISION_REQUIRED');
    const office = requiredText(data.office, 'PR_OFFICE_REQUIRED');
    const purpose = requiredText(data.purpose, 'PR_PURPOSE_REQUIRED');
    const requestor = requiredText(data.requestor, 'PR_REQUESTOR_REQUIRED');

    if (data.items.length === 0) {
        throw new PRExportError('PR_ITEMS_REQUIRED');
    }
    if (data.items.length > MAX_ITEMS) {
        throw new PRExportError('PR_ITEM_LIMIT_EXCEEDED');
    }

    const items = data.items.map((item) => ({
        stockNo: text(item.stockNo),
        unit: text(item.unit),
        description: text(item.description),
        quantity: finiteNumber(item.quantity, 'PR_ITEM_QUANTITY_INVALID'),
        unitCost: finiteNumber(item.unitCost, 'PR_ITEM_UNIT_COST_INVALID'),
        totalCost: finiteNumber(item.totalCost, 'PR_ITEM_TOTAL_COST_INVALID'),
    }));
    const grandTotal = finiteNumber(data.amount, 'PR_GRAND_TOTAL_INVALID');

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(TEMPLATE_PATH);

    const worksheet = workbook.getWorksheet(WORKSHEET_NAME);
    if (!worksheet) throw new PRExportError('PR_TEMPLATE_INVALID');

    for (const sheetName of EXAMPLE_WORKSHEET_NAMES) {
        const exampleSheet = workbook.getWorksheet(sheetName);
        if (exampleSheet) workbook.removeWorksheet(exampleSheet.id);
    }

    worksheet.getCell('B6').value = division;
    worksheet.getCell('F6').value = prNumber;
    worksheet.getCell('I6').value = prDate;
    worksheet.getCell('B7').value = formatOfficeForOfficialPR(office);
    worksheet.getCell('F7').value = text(data.saiNumber);
    worksheet.getCell('I7').value = formatCombinedDate(optionalDate(data.saiDate));

    for (let row = FIRST_ITEM_ROW; row <= LAST_ITEM_ROW; row += 1) {
        for (const column of ['A', 'B', 'C', 'G', 'H', 'I']) {
            worksheet.getCell(`${column}${row}`).value = null;
        }
    }

    items.forEach((item, index) => {
        const row = FIRST_ITEM_ROW + index;
        worksheet.getCell(`A${row}`).value = item.stockNo;
        worksheet.getCell(`B${row}`).value = item.unit;
        worksheet.getCell(`C${row}`).value = item.description;
        worksheet.getCell(`G${row}`).value = item.quantity;
        worksheet.getCell(`H${row}`).value = item.unitCost;
        worksheet.getCell(`I${row}`).value = item.totalCost;
        makeRangeWrapSafe(
            worksheet,
            row,
            3,
            6,
            item.description,
            ITEM_DESCRIPTION_CHARS_PER_LINE,
            ITEM_ROW_MAX_HEIGHT,
        );
    });

    if (items.length < MAX_ITEMS) {
        const markerRow = FIRST_ITEM_ROW + items.length;
        worksheet.getCell(`C${markerRow}`).value = '**Nothing Follows**';
        makeRangeWrapSafe(
            worksheet,
            markerRow,
            3,
            6,
            '**Nothing Follows**',
            ITEM_DESCRIPTION_CHARS_PER_LINE,
            ITEM_ROW_MAX_HEIGHT,
        );
    }

    worksheet.getCell('I31').value = grandTotal;
    worksheet.getCell('B32').value = purpose;
    makeRangeWrapSafe(
        worksheet,
        32,
        2,
        9,
        purpose,
        PURPOSE_CHARS_PER_LINE,
        PURPOSE_ROW_MAX_HEIGHT,
    );
    worksheet.getCell('B34').value = null;
    worksheet.getCell('F34').value = null;
    worksheet.getCell('B36').value = requestor;
    worksheet.getCell('F36').value = text(data.approvedBy);
    worksheet.getCell('B37').value = text(data.requestorDesignation);
    worksheet.getCell('F37').value = text(data.approvedByDesignation);
    worksheet.getCell('B38').value = optionalDate(data.requestorDate);
    worksheet.getCell('F38').value = optionalDate(data.approvedByDate);

    const output = await workbook.xlsx.writeBuffer();
    return Buffer.from(output);
}

export const prExportService = {
    async exportByPurchaseRequestId(id: number): Promise<PRExportResult> {
        const purchaseRequest = await prisma.purchaseRequest.findUnique({
            where: { id },
            include: { items: { orderBy: { id: 'asc' } } },
        });

        if (!purchaseRequest) throw new PRExportError('PR_NOT_FOUND');

        const items = purchaseRequest.items.map((item) => {
            const quantity = Number(item.quantity);
            const unitCost = Number(item.unitCost);
            return {
                stockNo: item.stockNo,
                unit: item.unit,
                description: item.description,
                quantity,
                unitCost,
                totalCost: quantity * unitCost,
            };
        });
        const amount = items.reduce((sum, item) => sum + item.totalCost, 0);

        const buffer = await buildPurchaseRequestWorkbook({
            prNumber: purchaseRequest.prNumber,
            date: purchaseRequest.date,
            division: purchaseRequest.division,
            office: purchaseRequest.office,
            purpose: purchaseRequest.purpose,
            requestor: purchaseRequest.requestor,
            saiNumber: purchaseRequest.saiNumber,
            saiDate: purchaseRequest.saiDate,
            requestorDesignation: purchaseRequest.requestorDesignation,
            requestorDate: purchaseRequest.requestorDate,
            approvedBy: purchaseRequest.approvedBy,
            approvedByDesignation: purchaseRequest.approvedByDesignation,
            approvedByDate: purchaseRequest.approvedByDate,
            items,
            amount,
        });

        return { buffer, prNumber: text(purchaseRequest.prNumber) };
    },
};
