import path from 'path';
import ExcelJS from 'exceljs';
import prisma from '../lib/prisma';

const TEMPLATE_PATH = path.resolve(
    __dirname,
    '../../templates/RIS-FOR-PETTY-CASH-TEMPLATE.xlsx',
);
const SOURCE_WORKSHEET_NAME = 'PCV R5-2025-05-0001';
const OUTPUT_WORKSHEET_NAME = 'RIS';
const FIRST_ITEM_ROW = 14;
const LAST_ITEM_ROW = 33;
const MAX_ITEMS = LAST_ITEM_ROW - FIRST_ITEM_ROW + 1;
const PURPOSE_LINE_MAX_LENGTH = 100;
const ITEM_TEXT_CHARS_PER_LINE = 30;
const ITEM_ROW_MAX_HEIGHT = 72;
const PURPOSE_ROW_MAX_HEIGHT = 60;
const WRAPPED_LINE_HEIGHT = 14;
const CHECKED_BOX = '☑';
const UNCHECKED_BOX = '☐';
const MONITORING_DEFAULT_DIVISION = 'Administrative and Finance Division';
const MONITORING_DEFAULT_OFFICE = 'DICT Regional Office No. V';
const MONITORING_RIS_DIVISION_DISPLAY = 'ADMINISTRATIVE AND FINANCE DIVISION';
const MONITORING_RIS_OFFICE_DISPLAY = 'DICT REGIONAL OFFICE NO. V';
const MONITORING_RIS_ENTITY_NAME =
    'Department of Information and Communications Technology Regional Office No. V';

export type RISExportErrorCode =
    | 'PR_NOT_FOUND'
    | 'RIS_NOT_FOUND'
    | 'RIS_NUMBER_REQUIRED'
    | 'RIS_DIVISION_REQUIRED'
    | 'RIS_OFFICE_REQUIRED'
    | 'RIS_PURPOSE_REQUIRED'
    | 'RIS_ITEMS_REQUIRED'
    | 'RIS_ITEM_LIMIT_EXCEEDED'
    | 'RIS_ITEM_QUANTITY_INVALID'
    | 'RIS_ITEM_ISSUE_QUANTITY_INVALID'
    | 'RIS_TEMPLATE_INVALID';

export class RISExportError extends Error {
    constructor(public readonly code: RISExportErrorCode) {
        super(code);
        this.name = 'RISExportError';
    }
}

type ExportDate = Date | string | null | undefined;

interface RISExportItem {
    stockNo: string | null;
    unit: string | null;
    description: string | null;
    quantity: number;
    stockAvailableYes: boolean | null | undefined;
    stockAvailableNo: boolean | null | undefined;
    issueQty: number | null | undefined;
    remarks: string | null;
}

interface ExportRIS {
    risNumber: string | null;
    entityName?: string | null;
    fundCluster?: string | null;
    responsibilityCenterCode?: string | null;
    requestedBy?: string | null;
    requestedDate?: ExportDate;
    approvedBy?: string | null;
    approvedDate?: ExportDate;
    issuedBy?: string | null;
    issuedDate?: ExportDate;
    receivedBy?: string | null;
    receivedDate?: ExportDate;
    requestedDesignation?: string | null;
    approvedDesignation?: string | null;
    issuedDesignation?: string | null;
    receivedDesignation?: string | null;
}

export interface RISExportData {
    prNumber: string | null;
    division: string | null;
    office: string | null;
    purpose: string | null;
    ris: ExportRIS;
    items: RISExportItem[];
}

export interface RISExportResult {
    buffer: Buffer;
    risNumber: string;
    prNumber: string;
}

function text(value: string | null | undefined): string {
    return value?.trim() ?? '';
}

function requiredText(
    value: string | null | undefined,
    code: RISExportErrorCode,
): string {
    const trimmed = text(value);
    if (!trimmed) throw new RISExportError(code);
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

function combinedLabel(label: string, value: string | null | undefined): string {
    const trimmed = text(value);
    return `${label} : ${trimmed || '______________________'}`;
}

function sameText(value: string, expected: string): boolean {
    return value.localeCompare(expected, 'en-US', { sensitivity: 'accent' }) === 0;
}

function formatDivisionForOfficialRIS(value: string): string {
    return sameText(value, MONITORING_DEFAULT_DIVISION)
        ? MONITORING_RIS_DIVISION_DISPLAY
        : value;
}

function formatOfficeForOfficialRIS(value: string): string {
    return sameText(value, MONITORING_DEFAULT_OFFICE)
        ? MONITORING_RIS_OFFICE_DISPLAY
        : value;
}

function stockAvailabilitySymbols(
    stockAvailableYes: boolean | null,
    stockAvailableNo: boolean | null,
): [string, string] {
    if (stockAvailableYes === true) return [CHECKED_BOX, UNCHECKED_BOX];
    if (stockAvailableNo === true) return [UNCHECKED_BOX, CHECKED_BOX];
    return [UNCHECKED_BOX, UNCHECKED_BOX];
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

export function splitPurpose(value: string): [string, string, string] {
    const words = value.trim().split(/\s+/).filter(Boolean);
    const lines = ['', '', ''];
    let lineIndex = 0;

    for (const word of words) {
        if (lineIndex < 2) {
            const candidate = lines[lineIndex]
                ? `${lines[lineIndex]} ${word}`
                : word;
            if (candidate.length <= PURPOSE_LINE_MAX_LENGTH || !lines[lineIndex]) {
                lines[lineIndex] = candidate;
                continue;
            }
            lineIndex += 1;
        }

        lines[lineIndex] = lines[lineIndex]
            ? `${lines[lineIndex]} ${word}`
            : word;
    }

    return lines as [string, string, string];
}

export async function buildRISWorkbook(data: RISExportData): Promise<Buffer> {
    const risNumber = requiredText(data.ris.risNumber, 'RIS_NUMBER_REQUIRED');
    const division = requiredText(data.division, 'RIS_DIVISION_REQUIRED');
    const office = requiredText(data.office, 'RIS_OFFICE_REQUIRED');
    const purpose = requiredText(data.purpose, 'RIS_PURPOSE_REQUIRED');

    if (data.items.length === 0) throw new RISExportError('RIS_ITEMS_REQUIRED');
    if (data.items.length > MAX_ITEMS) {
        throw new RISExportError('RIS_ITEM_LIMIT_EXCEEDED');
    }

    const items = data.items.map((item) => {
        if (!Number.isFinite(item.quantity)) {
            throw new RISExportError('RIS_ITEM_QUANTITY_INVALID');
        }
        if (item.issueQty != null && !Number.isFinite(item.issueQty)) {
            throw new RISExportError('RIS_ITEM_ISSUE_QUANTITY_INVALID');
        }

        return {
            stockNo: text(item.stockNo),
            unit: text(item.unit),
            description: text(item.description),
            quantity: item.quantity,
            stockAvailableYes: item.stockAvailableYes ?? null,
            stockAvailableNo: item.stockAvailableNo ?? null,
            issueQty: item.issueQty ?? null,
            remarks: text(item.remarks) || null,
        };
    });

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(TEMPLATE_PATH);

    const worksheet = workbook.getWorksheet(SOURCE_WORKSHEET_NAME);
    if (!worksheet) throw new RISExportError('RIS_TEMPLATE_INVALID');
    worksheet.name = OUTPUT_WORKSHEET_NAME;

    const entityName = text(data.ris.entityName)
        || (sameText(office, MONITORING_DEFAULT_OFFICE) ? MONITORING_RIS_ENTITY_NAME : '');
    worksheet.getCell('C8').value = entityName;
    worksheet.getCell('G8').value = combinedLabel('Fund Cluster', data.ris.fundCluster);
    worksheet.getCell('B10').value = formatDivisionForOfficialRIS(division);
    worksheet.getCell('F10').value = combinedLabel(
        'Responsibility Center Code',
        data.ris.responsibilityCenterCode,
    );
    worksheet.getCell('B11').value = formatOfficeForOfficialRIS(office);
    worksheet.getCell('G11').value = risNumber;

    for (let row = FIRST_ITEM_ROW; row <= LAST_ITEM_ROW; row += 1) {
        for (const column of ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']) {
            worksheet.getCell(`${column}${row}`).value = null;
        }
    }

    items.forEach((item, index) => {
        const row = FIRST_ITEM_ROW + index;
        const [yesSymbol, noSymbol] = stockAvailabilitySymbols(
            item.stockAvailableYes,
            item.stockAvailableNo,
        );
        worksheet.getCell(`A${row}`).value = item.stockNo;
        worksheet.getCell(`B${row}`).value = item.unit;
        worksheet.getCell(`C${row}`).value = item.description;
        worksheet.getCell(`D${row}`).value = item.quantity;
        worksheet.getCell(`E${row}`).value = yesSymbol;
        worksheet.getCell(`F${row}`).value = noSymbol;
        worksheet.getCell(`G${row}`).value = item.issueQty;
        worksheet.getCell(`H${row}`).value = item.remarks;
        makeRangeWrapSafe(
            worksheet,
            row,
            3,
            3,
            item.description,
            ITEM_TEXT_CHARS_PER_LINE,
            ITEM_ROW_MAX_HEIGHT,
        );
        makeRangeWrapSafe(
            worksheet,
            row,
            8,
            8,
            item.remarks ?? '',
            ITEM_TEXT_CHARS_PER_LINE,
            ITEM_ROW_MAX_HEIGHT,
        );
    });

    if (items.length < MAX_ITEMS) {
        const markerRow = FIRST_ITEM_ROW + items.length;
        worksheet.getCell(`C${markerRow}`).value = '**NOTHING FOLLOWS**';
        makeRangeWrapSafe(
            worksheet,
            markerRow,
            3,
            3,
            '**NOTHING FOLLOWS**',
            ITEM_TEXT_CHARS_PER_LINE,
            ITEM_ROW_MAX_HEIGHT,
        );
    }

    const purposeLines = splitPurpose(purpose);
    worksheet.getCell('B35').value = purposeLines[0];
    worksheet.getCell('B36').value = purposeLines[1];
    worksheet.getCell('B37').value = purposeLines[2];
    purposeLines.forEach((line, index) => {
        makeRangeWrapSafe(
            worksheet,
            35 + index,
            2,
            8,
            line,
            PURPOSE_LINE_MAX_LENGTH,
            PURPOSE_ROW_MAX_HEIGHT,
        );
    });

    worksheet.getCell('C39').value = null;
    worksheet.getCell('D39').value = null;
    worksheet.getCell('F39').value = null;
    worksheet.getCell('H39').value = null;
    worksheet.getCell('C40').value = text(data.ris.requestedBy);
    worksheet.getCell('D40').value = text(data.ris.approvedBy);
    worksheet.getCell('F40').value = text(data.ris.issuedBy);
    worksheet.getCell('H40').value = text(data.ris.receivedBy);
    worksheet.getCell('C41').value = text(data.ris.requestedDesignation);
    worksheet.getCell('D41').value = text(data.ris.approvedDesignation);
    worksheet.getCell('F41').value = text(data.ris.issuedDesignation);
    worksheet.getCell('H41').value = text(data.ris.receivedDesignation);
    worksheet.getCell('C42').value = parseCalendarDate(data.ris.requestedDate);
    worksheet.getCell('D42').value = parseCalendarDate(data.ris.approvedDate);
    worksheet.getCell('F42').value = parseCalendarDate(data.ris.issuedDate);
    worksheet.getCell('H42').value = parseCalendarDate(data.ris.receivedDate);

    const output = await workbook.xlsx.writeBuffer();
    return Buffer.from(output);
}

export const risExportService = {
    async exportByPurchaseRequestId(id: number): Promise<RISExportResult> {
        const purchaseRequest = await prisma.purchaseRequest.findUnique({
            where: { id },
            include: {
                ris: true,
                items: {
                    orderBy: { id: 'asc' },
                    include: { risItem: true },
                },
            },
        });

        if (!purchaseRequest) throw new RISExportError('PR_NOT_FOUND');
        if (!purchaseRequest.ris) throw new RISExportError('RIS_NOT_FOUND');

        const buffer = await buildRISWorkbook({
            prNumber: purchaseRequest.prNumber,
            division: purchaseRequest.division,
            office: purchaseRequest.office,
            purpose: purchaseRequest.purpose,
            ris: purchaseRequest.ris,
            items: purchaseRequest.items.map((item) => ({
                stockNo: item.stockNo,
                unit: item.unit,
                description: item.description,
                quantity: Number(item.quantity),
                stockAvailableYes: item.risItem?.stockAvailableYes ?? null,
                stockAvailableNo: item.risItem?.stockAvailableNo ?? null,
                issueQty: item.risItem ? Number(item.risItem.issueQty) : null,
                remarks: item.risItem?.remarks ?? null,
            })),
        });

        return {
            buffer,
            risNumber: text(purchaseRequest.ris.risNumber),
            prNumber: text(purchaseRequest.prNumber),
        };
    },
};
