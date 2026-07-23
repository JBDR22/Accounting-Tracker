import path from 'path';
import ExcelJS from 'exceljs';
import prisma from '../lib/prisma';

const TEMPLATE_PATH = path.resolve(__dirname, '../../templates/IAR-TEMPLATE.xlsx');
const WORKSHEET_NAME = 'IAR-TEMPLATE';
const FIRST_ITEM_ROW = 11;
const LAST_ITEM_ROW = 31;
const MAX_ITEMS = LAST_ITEM_ROW - FIRST_ITEM_ROW + 1;
const ITEM_DESCRIPTION_CHARS_PER_LINE = 55;
const ITEM_ROW_MAX_HEIGHT = 60;
const SUPPLIER_CHARS_PER_LINE = 52;
const HEADER_ROW_MAX_HEIGHT = 42;
const NAME_CHARS_PER_LINE = 32;
const NAME_ROW_MAX_HEIGHT = 36;
const WRAPPED_LINE_HEIGHT = 14;

export type IARExportErrorCode =
    | 'PR_NOT_FOUND'
    | 'IAR_NOT_FOUND'
    | 'IAR_NUMBER_REQUIRED'
    | 'IAR_ITEM_LIMIT_EXCEEDED'
    | 'IAR_ITEM_QUANTITY_INVALID'
    | 'IAR_TEMPLATE_INVALID';

export class IARExportError extends Error {
    constructor(public readonly code: IARExportErrorCode) {
        super(code);
        this.name = 'IARExportError';
    }
}

interface ExportItem {
    stockNo: string;
    unit: string;
    description: string;
    quantity: number;
}

interface ExportIAR {
    iarNumber: string;
    supplier: string | null;
    poNumber: string | null;
    poDate: Date | null;
    invoiceNumber: string | null;
    invoiceDate: Date | null;
    requisitioningOffice: string | null;
    inspectionDate: Date | null;
    dateReceived: Date | null;
    acceptanceDate: Date | null;
    inspectedVerifiedOk: boolean;
    acceptanceComplete: boolean;
    acceptancePartial: boolean;
    inspectionOfficer: string | null;
    acceptanceOfficer: string | null;
}

export interface IARExportData {
    prNumber: string;
    supplier: string;
    office: string;
    items: ExportItem[];
    iar: ExportIAR;
}

export interface IARExportResult {
    buffer: Buffer;
    iarNumber: string;
    prNumber: string;
}

function text(value: string | null | undefined): string {
    return value?.trim() ?? '';
}

function excelDate(value: Date | null | undefined): Date | null {
    if (!(value instanceof Date) || !Number.isFinite(value.getTime())) return null;
    return new Date(value.getTime());
}

function setDate(
    worksheet: ExcelJS.Worksheet,
    address: string,
    value: Date | null | undefined,
): void {
    worksheet.getCell(address).value = excelDate(value);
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
    const lineCount = wrappedLineCount(value, charactersPerLine);
    for (let column = firstColumn; column <= lastColumn; column += 1) {
        const cell = worksheet.getCell(row, column);
        cell.alignment = {
            ...cell.alignment,
            vertical: lineCount > 1 ? 'top' : (cell.alignment?.vertical ?? 'middle'),
            wrapText: true,
        };
    }

    const currentHeight = worksheet.getRow(row).height ?? WRAPPED_LINE_HEIGHT;
    const requiredHeight = lineCount * WRAPPED_LINE_HEIGHT + 2;
    worksheet.getRow(row).height = Math.min(maximumHeight, Math.max(currentHeight, requiredHeight));
}

export async function buildIARWorkbook(data: IARExportData): Promise<Buffer> {
    const iarNumber = text(data.iar.iarNumber);
    if (!iarNumber) throw new IARExportError('IAR_NUMBER_REQUIRED');
    if (data.items.length > MAX_ITEMS) {
        throw new IARExportError('IAR_ITEM_LIMIT_EXCEEDED');
    }

    for (const item of data.items) {
        if (!Number.isFinite(Number(item.quantity))) {
            throw new IARExportError('IAR_ITEM_QUANTITY_INVALID');
        }
    }

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(TEMPLATE_PATH);

    const worksheet = workbook.getWorksheet(WORKSHEET_NAME);
    if (!worksheet) throw new IARExportError('IAR_TEMPLATE_INVALID');

    const supplier = text(data.iar.supplier) || text(data.supplier);
    worksheet.getCell('C6').value = supplier;
    makeRangeWrapSafe(
        worksheet,
        6,
        3,
        10,
        supplier,
        SUPPLIER_CHARS_PER_LINE,
        HEADER_ROW_MAX_HEIGHT,
    );
    worksheet.getCell('L6').value = iarNumber;
    worksheet.getCell('C7').value = text(data.iar.poNumber);
    setDate(worksheet, 'F7', data.iar.poDate);
    worksheet.getCell('I7').value = text(data.iar.invoiceNumber);
    setDate(worksheet, 'L7', data.iar.invoiceDate);
    worksheet.getCell('E8').value =
        text(data.iar.requisitioningOffice) || text(data.office);

    for (let row = FIRST_ITEM_ROW; row <= LAST_ITEM_ROW; row += 1) {
        worksheet.getCell(`A${row}`).value = null;
        worksheet.getCell(`C${row}`).value = null;
        worksheet.getCell(`D${row}`).value = null;
        worksheet.getCell(`L${row}`).value = null;
    }

    data.items.forEach((item, index) => {
        const row = FIRST_ITEM_ROW + index;
        worksheet.getCell(`A${row}`).value = text(item.stockNo);
        worksheet.getCell(`C${row}`).value = text(item.unit);
        const description = text(item.description);
        worksheet.getCell(`D${row}`).value = description;
        worksheet.getCell(`L${row}`).value = Number(item.quantity);
        makeRangeWrapSafe(
            worksheet,
            row,
            4,
            11,
            description,
            ITEM_DESCRIPTION_CHARS_PER_LINE,
            ITEM_ROW_MAX_HEIGHT,
        );
    });

    if (data.items.length < MAX_ITEMS) {
        const terminatorRow = FIRST_ITEM_ROW + data.items.length;
        worksheet.getCell(`D${terminatorRow}`).value = '**NOTHING FOLLOWS**';
        makeRangeWrapSafe(
            worksheet,
            terminatorRow,
            4,
            11,
            '**NOTHING FOLLOWS**',
            ITEM_DESCRIPTION_CHARS_PER_LINE,
            ITEM_ROW_MAX_HEIGHT,
        );
    }

    setDate(worksheet, 'D34', data.iar.inspectionDate);
    setDate(
        worksheet,
        'J34',
        excelDate(data.iar.dateReceived) ?? excelDate(data.iar.acceptanceDate),
    );
    worksheet.getCell('B36').value = data.iar.inspectedVerifiedOk ? '/' : '';
    worksheet.getCell('I36').value = data.iar.acceptanceComplete ? '/' : '';
    worksheet.getCell('I38').value = data.iar.acceptancePartial ? '/' : '';
    worksheet.getCell('B43').value = text(data.iar.inspectionOfficer);
    worksheet.getCell('H43').value = text(data.iar.acceptanceOfficer);
    makeRangeWrapSafe(
        worksheet,
        43,
        2,
        5,
        text(data.iar.inspectionOfficer),
        NAME_CHARS_PER_LINE,
        NAME_ROW_MAX_HEIGHT,
    );
    makeRangeWrapSafe(
        worksheet,
        43,
        8,
        11,
        text(data.iar.acceptanceOfficer),
        NAME_CHARS_PER_LINE,
        NAME_ROW_MAX_HEIGHT,
    );

    const output = await workbook.xlsx.writeBuffer();
    return Buffer.from(output);
}

export const iarExportService = {
    async exportByPurchaseRequestId(id: number): Promise<IARExportResult> {
        const purchaseRequest = await prisma.purchaseRequest.findUnique({
            where: { id },
            include: {
                iar: true,
                items: { orderBy: { id: 'asc' } },
            },
        });

        if (!purchaseRequest) throw new IARExportError('PR_NOT_FOUND');
        if (!purchaseRequest.iar) throw new IARExportError('IAR_NOT_FOUND');

        const buffer = await buildIARWorkbook({
            prNumber: purchaseRequest.prNumber,
            supplier: purchaseRequest.supplier,
            office: purchaseRequest.office,
            items: purchaseRequest.items.map((item) => ({
                stockNo: item.stockNo,
                unit: item.unit,
                description: item.description,
                quantity: item.quantity,
            })),
            iar: purchaseRequest.iar,
        });

        return {
            buffer,
            iarNumber: text(purchaseRequest.iar.iarNumber),
            prNumber: text(purchaseRequest.prNumber),
        };
    },
};
