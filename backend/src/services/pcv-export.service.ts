import { readFile } from 'fs/promises';
import path from 'path';
import ExcelJS from 'exceljs';
import JSZip from 'jszip';
import prisma from '../lib/prisma';

const TEMPLATE_PATH = path.resolve(__dirname, '../../templates/PCV-Template.xlsx');
const WORKSHEET_NAME = 'Petty Cash Voucher';
const FIRST_PARTICULARS_ROW = 15;
const LAST_PARTICULARS_ROW = 21;
const PARTICULARS_LINE_LENGTH = 32;
const PARTICULAR_CELL_CHARS_PER_LINE = 13;
const PARTICULARS_ROW_MAX_HEIGHT = 60;
const HEADER_TEXT_ROW_MAX_HEIGHT = 42;
const NAME_ROW_MAX_HEIGHT = 36;
const WRAPPED_LINE_HEIGHT = 14;
const MONITORING_DEFAULT_OFFICE = 'DICT Regional Office No. V';
const MONITORING_PCV_ENTITY_NAME = 'DICT';
const MONITORING_PCV_FUND_CLUSTER = 'Regional Office No. V';
const XLSX_CONTENT_TYPES_PATH = '[Content_Types].xml';
const WORKSHEET_PATH = 'xl/worksheets/sheet1.xml';
const WORKSHEET_RELATIONSHIPS_PATH = 'xl/worksheets/_rels/sheet1.xml.rels';
const DRAWING_PATH = 'xl/drawings/drawing1.xml';
const PRINTER_SETTINGS_PATH = 'xl/printerSettings/printerSettings1.bin';

const DRAWING_RELATIONSHIP_ID = 'rId2';
const PRINTER_SETTINGS_RELATIONSHIP_ID = 'rId1';

export type PCVExportErrorCode =
    | 'PR_NOT_FOUND'
    | 'PCV_NOT_FOUND'
    | 'PCV_CONTROL_NUMBER_REQUIRED'
    | 'PCV_AMOUNT_INVALID'
    | 'PCV_TOTAL_AMOUNT_GRANTED_INVALID'
    | 'PCV_TOTAL_AMOUNT_PAID_INVALID'
    | 'PCV_AMOUNT_REFUNDED_INVALID'
    | 'PCV_TEMPLATE_INVALID';

export class PCVExportError extends Error {
    constructor(public readonly code: PCVExportErrorCode) {
        super(code);
        this.name = 'PCVExportError';
    }
}

type ExportDate = Date | string | null | undefined;

interface ExportPCV {
    controlNumber: string | null;
    payee: string | null;
    particulars: string | null;
    amount: number | null;
    date: ExportDate;
    responsibilityCenterCode: string | null;
    approvedBy: string | null;
    entityName: string | null;
    fundCluster: string | null;
    address: string | null;
    totalAmountGranted: number | null;
    totalAmountPaidPerOR: number | null;
    amountRefundedReimbursed: number | null;
    requestedBy: string | null;
    paidBy: string | null;
    cashReceivedBy: string | null;
    receivedRefund: boolean;
    reimbursementPaid: boolean;
    liquidationSubmitted: boolean;
    pettyCashCustodian: string | null;
    reimbursementReceivedBy: string | null;
    dateOfRequest: ExportDate;
    dateOfLiquidation: ExportDate;
}

export interface PCVExportData {
    prNumber: string | null;
    office?: string | null;
    pcv: ExportPCV;
}

export interface PCVExportResult {
    buffer: Buffer;
    controlNumber: string;
    prNumber: string;
}

function text(value: string | null | undefined): string {
    return value?.trim() ?? '';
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

function formatDateWithLabel(value: ExportDate): string {
    const parsed = parseCalendarDate(value);
    if (!parsed) return 'Date:';

    const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const day = String(parsed.getUTCDate()).padStart(2, '0');
    const year = String(parsed.getUTCFullYear());
    return `Date: ${month}/${day}/${year}`;
}

function combinedLabel(label: string, value: string | null | undefined): string {
    const trimmed = text(value);
    return trimmed ? `${label} : ${trimmed}` : `${label} :`;
}

function sameText(value: string, expected: string): boolean {
    return value.localeCompare(expected, 'en-US', { sensitivity: 'accent' }) === 0;
}

function requiredAmount(value: number | null): number {
    if (value === null || !Number.isFinite(value)) {
        throw new PCVExportError('PCV_AMOUNT_INVALID');
    }
    return value;
}

function optionalAmount(
    value: number | null,
    code: PCVExportErrorCode,
): number | null {
    if (value === null) return null;
    if (!Number.isFinite(value)) throw new PCVExportError(code);
    return value;
}

function splitParticulars(value: string): string[] {
    const paragraphs = value
        .split(/\r?\n/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
    const lines: string[] = [];

    for (const paragraph of paragraphs) {
        const words = paragraph.split(/\s+/).filter(Boolean);
        let current = '';

        for (const word of words) {
            const candidate = current ? `${current} ${word}` : word;
            if (candidate.length <= PARTICULARS_LINE_LENGTH || !current) {
                current = candidate;
                continue;
            }

            lines.push(current);
            current = word;
        }

        if (current) lines.push(current);
    }

    const capacity = LAST_PARTICULARS_ROW - FIRST_PARTICULARS_ROW + 1;
    if (lines.length <= capacity) return lines;

    const balancedLines: string[] = [];
    let offset = 0;
    for (let slot = 0; slot < capacity; slot += 1) {
        const remainingLines = lines.length - offset;
        const remainingSlots = capacity - slot;
        const lineCount = Math.ceil(remainingLines / remainingSlots);
        balancedLines.push(lines.slice(offset, offset + lineCount).join(' '));
        offset += lineCount;
    }
    return balancedLines;
}

function splitLineAcrossParticularCells(line: string): [string, string] {
    if (line.length <= PARTICULARS_LINE_LENGTH / 2) return [line, ''];

    const target = Math.floor(line.length / 2);
    const before = line.lastIndexOf(' ', target);
    const after = line.indexOf(' ', target);
    const splitAt = before > 0 ? before : after;

    if (splitAt <= 0) return [line, ''];
    return [line.slice(0, splitAt).trim(), line.slice(splitAt + 1).trim()];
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

function replaceCheckboxText(
    drawingXml: string,
    shapeName: string,
    checked: boolean,
): string {
    return drawingXml.replace(/<xdr:sp\b[\s\S]*?<\/xdr:sp>/g, (shape) => {
        if (!shape.includes(`name="${shapeName}"`)) return shape;
        if (!checked) return shape;

        const checkedTextBody = [
            '<xdr:txBody>',
            '<a:bodyPr vertOverflow="clip" horzOverflow="clip" rtlCol="0" anchor="ctr"/>',
            '<a:lstStyle/>',
            '<a:p>',
            '<a:pPr algn="ctr"/>',
            '<a:r>',
            '<a:rPr lang="en-PH" sz="1100" b="1">',
            '<a:solidFill><a:srgbClr val="000000"/></a:solidFill>',
            '<a:latin typeface="Arial"/><a:cs typeface="Arial"/>',
            '</a:rPr>',
            '<a:t>✓</a:t>',
            '</a:r>',
            '<a:endParaRPr lang="en-PH" sz="1100"/>',
            '</a:p>',
            '</xdr:txBody>',
        ].join('');

        return shape.replace(
            /<xdr:txBody>[\s\S]*?<\/xdr:txBody>/,
            checkedTextBody,
        );
    });
}

function ensureRelationshipNamespace(worksheetXml: string): string {
    if (/\bxmlns:r=/.test(worksheetXml)) return worksheetXml;
    return worksheetXml.replace(
        /<worksheet\b/,
        '<worksheet xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',
    );
}

function restoreXmlElement(
    generatedXml: string,
    sourceXml: string,
    pattern: RegExp,
): string {
    const sourceElement = sourceXml.match(pattern)?.[0];
    if (!sourceElement || !pattern.test(generatedXml)) {
        throw new PCVExportError('PCV_TEMPLATE_INVALID');
    }
    return generatedXml.replace(pattern, sourceElement);
}

function restoreWorksheetPackageReferences(
    worksheetXml: string,
    sourceWorksheetXml: string,
): string {
    let restored = worksheetXml;
    restored = restoreXmlElement(restored, sourceWorksheetXml, /<cols>[\s\S]*?<\/cols>/);
    restored = restoreXmlElement(restored, sourceWorksheetXml, /<printOptions\b[^>]*\/>/);
    restored = restoreXmlElement(restored, sourceWorksheetXml, /<pageMargins\b[^>]*\/>/);
    restored = restoreXmlElement(restored, sourceWorksheetXml, /<pageSetup\b[^>]*\/>/);
    restored = ensureRelationshipNamespace(restored);

    if (!/<pageSetup\b[^>]*\br:id=/.test(restored)) {
        restored = restored.replace(
            /<pageSetup\b([^>]*)\/>/,
            (_match, attributes: string) => {
                const cleaned = attributes.replace(/\s+r:id="[^"]*"/g, '');
                return `<pageSetup${cleaned} r:id="${PRINTER_SETTINGS_RELATIONSHIP_ID}"/>`;
            },
        );
    }

    if (!/<drawing\b[^>]*\br:id=/.test(restored)) {
        restored = restored.replace(
            '</worksheet>',
            `<drawing r:id="${DRAWING_RELATIONSHIP_ID}"/></worksheet>`,
        );
    }

    return restored;
}

function restoreContentTypes(contentTypesXml: string): string {
    let restored = contentTypesXml;

    if (!/Extension="bin"[^>]*printerSettings/.test(restored)) {
        restored = restored.replace(
            '</Types>',
            '<Default Extension="bin" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.printerSettings"/></Types>',
        );
    }

    if (!/PartName="\/xl\/drawings\/drawing1\.xml"/.test(restored)) {
        restored = restored.replace(
            '</Types>',
            '<Override PartName="/xl/drawings/drawing1.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/></Types>',
        );
    }

    return restored;
}

function requiredZipText(zip: JSZip, partPath: string): Promise<string> {
    const part = zip.file(partPath);
    if (!part) throw new PCVExportError('PCV_TEMPLATE_INVALID');
    return part.async('string');
}

function requiredZipBuffer(zip: JSZip, partPath: string): Promise<Buffer> {
    const part = zip.file(partPath);
    if (!part) throw new PCVExportError('PCV_TEMPLATE_INVALID');
    return part.async('nodebuffer');
}

async function restoreUnsupportedPackageParts(
    templateBuffer: Buffer,
    generatedBuffer: Buffer,
    pcv: ExportPCV,
): Promise<Buffer> {
    const [sourceZip, generatedZip] = await Promise.all([
        JSZip.loadAsync(templateBuffer),
        JSZip.loadAsync(generatedBuffer),
    ]);

    const [sourceDrawing, sourcePrinterSettings, sourceRelationships] = await Promise.all([
        requiredZipText(sourceZip, DRAWING_PATH),
        requiredZipBuffer(sourceZip, PRINTER_SETTINGS_PATH),
        requiredZipText(sourceZip, WORKSHEET_RELATIONSHIPS_PATH),
    ]);
    const [sourceWorksheet, generatedWorksheet, generatedContentTypes] = await Promise.all([
        requiredZipText(sourceZip, WORKSHEET_PATH),
        requiredZipText(generatedZip, WORKSHEET_PATH),
        requiredZipText(generatedZip, XLSX_CONTENT_TYPES_PATH),
    ]);

    let drawing = replaceCheckboxText(
        sourceDrawing,
        'Rectangle 5',
        pcv.receivedRefund === true,
    );
    drawing = replaceCheckboxText(
        drawing,
        'Rectangle 6',
        pcv.reimbursementPaid === true,
    );
    drawing = replaceCheckboxText(
        drawing,
        'Rectangle 8',
        pcv.liquidationSubmitted === true,
    );

    generatedZip.file(DRAWING_PATH, drawing);
    generatedZip.file(PRINTER_SETTINGS_PATH, sourcePrinterSettings);
    generatedZip.file(WORKSHEET_RELATIONSHIPS_PATH, sourceRelationships);
    generatedZip.file(
        WORKSHEET_PATH,
        restoreWorksheetPackageReferences(generatedWorksheet, sourceWorksheet),
    );
    generatedZip.file(
        XLSX_CONTENT_TYPES_PATH,
        restoreContentTypes(generatedContentTypes),
    );

    return generatedZip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 },
    });
}

export async function buildPCVWorkbook(data: PCVExportData): Promise<Buffer> {
    const controlNumber = text(data.pcv.controlNumber);
    if (!controlNumber) {
        throw new PCVExportError('PCV_CONTROL_NUMBER_REQUIRED');
    }

    const amount = requiredAmount(data.pcv.amount);
    const totalAmountGranted = optionalAmount(
        data.pcv.totalAmountGranted,
        'PCV_TOTAL_AMOUNT_GRANTED_INVALID',
    );
    const totalAmountPaidPerOR = optionalAmount(
        data.pcv.totalAmountPaidPerOR,
        'PCV_TOTAL_AMOUNT_PAID_INVALID',
    );
    const amountRefundedReimbursed = optionalAmount(
        data.pcv.amountRefundedReimbursed,
        'PCV_AMOUNT_REFUNDED_INVALID',
    );

    const templateBuffer = Buffer.from(await readFile(TEMPLATE_PATH));
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(TEMPLATE_PATH);

    const worksheet = workbook.getWorksheet(WORKSHEET_NAME);
    if (!worksheet) throw new PCVExportError('PCV_TEMPLATE_INVALID');

    worksheet.getCell('F3').value = combinedLabel('No.', controlNumber);
    const importedMonitoringOffice = sameText(text(data.office), MONITORING_DEFAULT_OFFICE);
    const entityName = text(data.pcv.entityName)
        || (importedMonitoringOffice ? MONITORING_PCV_ENTITY_NAME : '');
    const fundCluster = text(data.pcv.fundCluster)
        || (importedMonitoringOffice ? MONITORING_PCV_FUND_CLUSTER : '');
    worksheet.getCell('A5').value = combinedLabel('Entity Name', entityName);
    worksheet.getCell('F5').value = formatDateWithLabel(data.pcv.date);
    worksheet.getCell('A6').value = combinedLabel('Fund Cluster', fundCluster);
    const payee = text(data.pcv.payee);
    worksheet.getCell('B8').value = payee;
    makeRangeWrapSafe(worksheet, 8, 2, 5, payee, 45, HEADER_TEXT_ROW_MAX_HEIGHT);
    worksheet.getCell('F9').value = text(data.pcv.responsibilityCenterCode);
    const address = combinedLabel('Address', data.pcv.address);
    worksheet.getCell('A9').value = address;
    makeRangeWrapSafe(worksheet, 9, 1, 5, address, 55, HEADER_TEXT_ROW_MAX_HEIGHT);

    for (let row = FIRST_PARTICULARS_ROW; row <= LAST_PARTICULARS_ROW; row += 1) {
        worksheet.getCell(`A${row}`).value = null;
        worksheet.getCell(`B${row}`).value = null;
        worksheet.getCell(`C${row}`).value = null;
        worksheet.getCell(`D${row}`).value = null;
    }

    splitParticulars(text(data.pcv.particulars)).forEach((line, index) => {
        const row = FIRST_PARTICULARS_ROW + index;
        const [left, right] = splitLineAcrossParticularCells(line);
        worksheet.getCell(`A${row}`).value = left;
        worksheet.getCell(`B${row}`).value = right;
        makeRangeWrapSafe(
            worksheet,
            row,
            1,
            1,
            left,
            PARTICULAR_CELL_CHARS_PER_LINE,
            PARTICULARS_ROW_MAX_HEIGHT,
        );
        makeRangeWrapSafe(
            worksheet,
            row,
            2,
            2,
            right,
            PARTICULAR_CELL_CHARS_PER_LINE,
            PARTICULARS_ROW_MAX_HEIGHT,
        );
    });

    worksheet.getCell('C15').value = amount;
    worksheet.getCell('C22').value = amount;

    worksheet.getCell('H15').value = totalAmountGranted;
    worksheet.getCell('G19').value = null;
    worksheet.getCell('H19').value = totalAmountPaidPerOR;
    worksheet.getCell('G20').value = null;
    worksheet.getCell('H20').value = null;
    worksheet.getCell('H22').value = amountRefundedReimbursed;

    worksheet.getCell('A25').value = text(data.pcv.requestedBy);
    worksheet.getCell('A30').value = text(data.pcv.approvedBy);
    worksheet.getCell('E30').value = text(data.pcv.pettyCashCustodian);
    worksheet.getCell('A36').value = text(data.pcv.paidBy);
    worksheet.getCell('A41').value = text(data.pcv.cashReceivedBy);
    worksheet.getCell('E41').value = text(data.pcv.reimbursementReceivedBy);
    makeRangeWrapSafe(worksheet, 25, 1, 4, text(data.pcv.requestedBy), 42, NAME_ROW_MAX_HEIGHT);
    makeRangeWrapSafe(worksheet, 30, 1, 4, text(data.pcv.approvedBy), 42, NAME_ROW_MAX_HEIGHT);
    makeRangeWrapSafe(worksheet, 30, 5, 8, text(data.pcv.pettyCashCustodian), 42, NAME_ROW_MAX_HEIGHT);
    makeRangeWrapSafe(worksheet, 36, 1, 4, text(data.pcv.paidBy), 42, NAME_ROW_MAX_HEIGHT);
    makeRangeWrapSafe(worksheet, 41, 1, 4, text(data.pcv.cashReceivedBy), 42, NAME_ROW_MAX_HEIGHT);
    makeRangeWrapSafe(worksheet, 41, 5, 8, text(data.pcv.reimbursementReceivedBy), 42, NAME_ROW_MAX_HEIGHT);
    worksheet.getCell('A44').value = formatDateWithLabel(data.pcv.dateOfRequest);
    worksheet.getCell('E44').value = formatDateWithLabel(data.pcv.dateOfLiquidation);

    const generated = Buffer.from(await workbook.xlsx.writeBuffer());
    return restoreUnsupportedPackageParts(templateBuffer, generated, data.pcv);
}

export const pcvExportService = {
    async exportByPurchaseRequestId(id: number): Promise<PCVExportResult> {
        const purchaseRequest = await prisma.purchaseRequest.findUnique({
            where: { id },
            include: { pcv: true },
        });

        if (!purchaseRequest) throw new PCVExportError('PR_NOT_FOUND');
        if (!purchaseRequest.pcv) throw new PCVExportError('PCV_NOT_FOUND');

        const pcv = purchaseRequest.pcv;
        const buffer = await buildPCVWorkbook({
            prNumber: purchaseRequest.prNumber,
            office: purchaseRequest.office,
            pcv: {
                controlNumber: pcv.controlNumber,
                payee: pcv.payee,
                particulars: pcv.particulars,
                amount: pcv.amount === null ? null : Number(pcv.amount),
                date: pcv.date,
                responsibilityCenterCode: pcv.responsibilityCenterCode,
                approvedBy: pcv.approvedBy,
                entityName: pcv.entityName,
                fundCluster: pcv.fundCluster,
                address: pcv.address,
                totalAmountGranted: pcv.totalAmountGranted === null
                    ? null
                    : Number(pcv.totalAmountGranted),
                totalAmountPaidPerOR: pcv.totalAmountPaidPerOR === null
                    ? null
                    : Number(pcv.totalAmountPaidPerOR),
                amountRefundedReimbursed: pcv.amountRefundedReimbursed === null
                    ? null
                    : Number(pcv.amountRefundedReimbursed),
                requestedBy: pcv.requestedBy,
                paidBy: pcv.paidBy,
                cashReceivedBy: pcv.cashReceivedBy,
                receivedRefund: pcv.receivedRefund,
                reimbursementPaid: pcv.reimbursementPaid,
                liquidationSubmitted: pcv.liquidationSubmitted,
                pettyCashCustodian: pcv.pettyCashCustodian,
                reimbursementReceivedBy: pcv.reimbursementReceivedBy,
                dateOfRequest: pcv.dateOfRequest,
                dateOfLiquidation: pcv.dateOfLiquidation,
            },
        });

        return {
            buffer,
            controlNumber: text(pcv.controlNumber),
            prNumber: text(purchaseRequest.prNumber),
        };
    },
};
