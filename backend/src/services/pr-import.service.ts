import ExcelJS, { Cell, Worksheet } from 'exceljs';
import prisma from '../lib/prisma';

const OFFICIAL_WORKSHEET_NAME = 'PR TEMPLATE';
const FIRST_ITEM_ROW = 9;
const LAST_ITEM_ROW = 30;
const MAX_ITEMS = LAST_ITEM_ROW - FIRST_ITEM_ROW + 1;
const MAX_IMPORT_RECORDS = 1_000;
const MAX_UNIT_COST = 9_999_999_999.99;
const MONITORING_DIVISION_FALLBACK = 'Administrative and Finance Division';
const MONITORING_OFFICE_FALLBACK = 'DICT Regional Office No. V';

const OFFICIAL_ANCHORS: ReadonlyArray<readonly [string, string]> = [
    ['A5', 'PURCHASE REQUEST'],
    ['A6', 'Division:'],
    ['E6', 'PR Number:'],
    ['A7', 'Office:'],
    ['E7', 'SAI Number:'],
    ['A8', 'Stock No.:'],
    ['B8', 'Unit'],
    ['C8', 'Item Description'],
    ['G8', 'Quantity'],
    ['H8', 'Unit Cost'],
    ['I8', 'Total Cost'],
    ['A31', 'TOTAL'],
    ['A32', 'PURPOSE:'],
];

type MasterField =
    | 'date'
    | 'prNumber'
    | 'controlNumber'
    | 'risNumber'
    | 'orNumber'
    | 'iarNumber'
    | 'requestor'
    | 'purpose'
    | 'supplier'
    | 'amount'
    | 'division'
    | 'office';

const MASTER_HEADER_ALIASES: Record<MasterField, readonly string[]> = {
    date: ['date', 'pr date', 'purchase request date'],
    prNumber: ['pr number', 'pr no', 'pr no.', 'purchase request number'],
    controlNumber: ['control number', 'control no', 'control no.'],
    risNumber: ['ris number', 'ris no', 'ris no.'],
    orNumber: ['or number', 'or no', 'or no.', 'official receipt number'],
    iarNumber: ['iar number', 'iar no', 'iar no.'],
    requestor: ['requestor', 'requested by', 'requester'],
    purpose: ['particulars', 'purpose', 'description', 'item description'],
    supplier: ['supplier', 'payee', 'vendor'],
    amount: ['amount', 'total amount', 'pr amount'],
    division: ['division'],
    office: ['office', 'requesting office', 'requisitioning office'],
};

const REQUIRED_MASTER_FIELDS: readonly MasterField[] = [
    'date',
    'prNumber',
    'requestor',
    'purpose',
    'amount',
];

export type PRImportMode = 'master-monitoring' | 'official-template';

export interface PRImportIssue {
    cell: string;
    field: string;
    message: string;
}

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

export interface PRImportPreviewResult {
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

export type PRImportErrorCode =
    | 'PR_IMPORT_INVALID_WORKBOOK'
    | 'PR_IMPORT_CONFIRM_INVALID'
    | 'PR_IMPORT_DUPLICATE';

export class PRImportError extends Error {
    constructor(
        public readonly code: PRImportErrorCode,
        public readonly issues: PRImportIssue[] = [],
        message?: string,
    ) {
        super(message ?? code);
        this.name = 'PRImportError';
    }
}

interface MasterSheetMatch {
    worksheet: Worksheet;
    headerRow: number;
    columns: Partial<Record<MasterField, number>>;
    headers: string[];
    score: number;
}

type RelatedDocumentField = 'risNumber' | 'orNumber' | 'iarNumber';

const RELATED_DOCUMENT_LABELS: Record<RelatedDocumentField, string> = {
    risNumber: 'RIS number',
    orNumber: 'OR number',
    iarNumber: 'IAR number',
};

function addIssue(
    issues: PRImportIssue[],
    cell: string,
    field: string,
    message: string,
): void {
    issues.push({ cell, field, message });
}

function emptyHeader(): PRImportHeader {
    return {
        division: '',
        prNumber: '',
        controlNumber: '',
        risNumber: '',
        orNumber: '',
        iarNumber: '',
        date: '',
        office: '',
        supplier: '',
        saiNumber: '',
        saiDate: '',
        purpose: '',
        requestor: '',
        approvedBy: '',
        requestorDesignation: '',
        approvedByDesignation: '',
        requestorDate: '',
        approvedByDate: '',
    };
}

function emptyPreview(mode: PRImportMode = 'master-monitoring'): PRImportPreviewResult {
    return {
        valid: false,
        mode,
        detectedSheetName: '',
        headerRow: 0,
        headers: [],
        rowsFound: 0,
        records: [],
        skippedRows: [],
        duplicates: [],
        missingDefaults: { division: false, office: false, supplier: false },
        errors: [],
        warnings: [],
    };
}

function unwrapCellValue(value: unknown): unknown {
    if (value === null || value === undefined) return null;
    if (typeof value !== 'object' || value instanceof Date) return value;

    const record = value as Record<string, unknown>;
    if ('formula' in record || 'sharedFormula' in record) return record.result ?? null;
    if (Array.isArray(record.richText)) {
        return record.richText
            .map((part) => {
                if (!part || typeof part !== 'object') return '';
                return String((part as Record<string, unknown>).text ?? '');
            })
            .join('');
    }
    if (typeof record.text === 'string') return record.text;
    return value;
}

function readText(cell: Cell): string {
    const value = unwrapCellValue(cell.value);
    if (value === null || value === undefined) return '';
    if (value instanceof Date) return Number.isFinite(value.getTime()) ? value.toISOString() : '';
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        return String(value).replace(/\s+/g, ' ').trim();
    }
    return cell.text.replace(/\s+/g, ' ').trim();
}

function normalizeHeader(value: string): string {
    return value
        .toLowerCase()
        .replace(/&/g, ' and ')
        .replace(/[^a-z0-9]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function normalizeIdentifier(value: string): string {
    return value.trim().toLocaleLowerCase('en-US');
}

function normalizeAnchor(value: string): string {
    return value.replace(/\s+/g, ' ').trim().toUpperCase();
}

function cleanPlaceholder(value: string, placeholders: string[]): string {
    const normalized = normalizeAnchor(value);
    return placeholders.some((placeholder) => normalized === normalizeAnchor(placeholder))
        ? ''
        : value.trim();
}

function isNothingFollows(value: string): boolean {
    return value.replace(/\*/g, '').replace(/\s+/g, '').toLowerCase() === 'nothingfollows';
}

function validCalendarDate(year: number, month: number, day: number): string | null {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year
        || date.getUTCMonth() !== month - 1
        || date.getUTCDate() !== day
    ) return null;
    return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function parseDateString(value: string): string | null {
    const trimmed = value.trim().replace(/^Date:\s*/i, '');
    if (!trimmed) return null;

    let match = /^(\d{4})-(\d{2})-(\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(trimmed);
    if (match) return validCalendarDate(Number(match[1]), Number(match[2]), Number(match[3]));

    match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(trimmed);
    if (match) return validCalendarDate(Number(match[3]), Number(match[1]), Number(match[2]));

    match = /^(\d{1,2})-(\d{1,2})-(\d{2})$/.exec(trimmed);
    if (match) return validCalendarDate(2000 + Number(match[3]), Number(match[1]), Number(match[2]));

    match = /^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/.exec(trimmed);
    if (match) {
        const monthNames = [
            'january', 'february', 'march', 'april', 'may', 'june',
            'july', 'august', 'september', 'october', 'november', 'december',
        ];
        const month = monthNames.indexOf(match[1].toLowerCase()) + 1;
        return month > 0 ? validCalendarDate(Number(match[3]), month, Number(match[2])) : null;
    }

    return null;
}

function parseDateCell(cell: Cell, date1904: boolean): string | null {
    const value = unwrapCellValue(cell.value);
    if (value instanceof Date) {
        if (!Number.isFinite(value.getTime())) return null;
        return validCalendarDate(value.getUTCFullYear(), value.getUTCMonth() + 1, value.getUTCDate());
    }
    if (typeof value === 'number' && Number.isFinite(value)) {
        const epoch = date1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 30);
        const parsed = new Date(epoch + Math.floor(value) * 86_400_000);
        return validCalendarDate(parsed.getUTCFullYear(), parsed.getUTCMonth() + 1, parsed.getUTCDate());
    }
    return typeof value === 'string' ? parseDateString(value) : null;
}

interface NumericCellValue {
    present: boolean;
    value: number | null;
}

function parseNumericCell(cell: Cell): NumericCellValue {
    const raw = unwrapCellValue(cell.value);
    if (raw === null || raw === undefined || raw === '') return { present: false, value: null };
    if (typeof raw === 'number') return { present: true, value: Number.isFinite(raw) ? raw : null };
    if (typeof raw === 'string') {
        const normalized = raw.trim().replace(/[₱,\s]/g, '');
        if (!normalized) return { present: false, value: null };
        if (!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized)) {
            return { present: true, value: null };
        }
        const parsed = Number(normalized);
        return { present: true, value: Number.isFinite(parsed) ? parsed : null };
    }
    return { present: true, value: null };
}

function hasAtMostTwoDecimals(value: number): boolean {
    return Math.abs(value * 100 - Math.round(value * 100)) < 1e-7;
}

function toCents(value: number): number {
    return Math.round(value * 100);
}

function fromCents(value: number): number {
    return value / 100;
}

function columnName(column: number): string {
    let value = column;
    let result = '';
    while (value > 0) {
        value -= 1;
        result = String.fromCharCode(65 + (value % 26)) + result;
        value = Math.floor(value / 26);
    }
    return result;
}

function fieldForHeader(header: string): MasterField | null {
    const normalized = normalizeHeader(header);
    for (const [field, aliases] of Object.entries(MASTER_HEADER_ALIASES) as Array<[MasterField, readonly string[]]>) {
        if (aliases.some((alias) => normalizeHeader(alias) === normalized)) return field;
    }
    return null;
}

function findMasterSheet(workbook: ExcelJS.Workbook): MasterSheetMatch | null {
    let best: MasterSheetMatch | null = null;

    for (const worksheet of workbook.worksheets) {
        const lastHeaderRow = Math.min(Math.max(worksheet.actualRowCount, 1), 50);
        const lastColumn = Math.min(Math.max(worksheet.actualColumnCount, 1), 100);
        for (let row = 1; row <= lastHeaderRow; row += 1) {
            const columns: Partial<Record<MasterField, number>> = {};
            const headers: string[] = [];
            for (let column = 1; column <= lastColumn; column += 1) {
                const header = readText(worksheet.getCell(row, column));
                if (!header) continue;
                headers.push(`${columnName(column)}: ${header}`);
                const field = fieldForHeader(header);
                if (field && columns[field] === undefined) columns[field] = column;
            }

            if (!REQUIRED_MASTER_FIELDS.every((field) => columns[field] !== undefined)) continue;
            const score = Object.keys(columns).length;
            if (!best || score > best.score) {
                best = { worksheet, headerRow: row, columns, headers, score };
            }
        }
    }

    return best;
}

function cellFor(
    worksheet: Worksheet,
    row: number,
    columns: Partial<Record<MasterField, number>>,
    field: MasterField,
): Cell | null {
    const column = columns[field];
    return column === undefined ? null : worksheet.getCell(row, column);
}

function textFor(
    worksheet: Worksheet,
    row: number,
    columns: Partial<Record<MasterField, number>>,
    field: MasterField,
): string {
    const cell = cellFor(worksheet, row, columns, field);
    return cell ? readText(cell) : '';
}

function addressFor(
    row: number,
    columns: Partial<Record<MasterField, number>>,
    field: MasterField,
): string {
    const column = columns[field];
    return column === undefined ? field : `${columnName(column)}${row}`;
}

function specialMonitoringRow(values: string[]): string | null {
    const combined = normalizeAnchor(values.join(' '));
    if (combined.includes('BALANCE FORWARDED')) return 'Balance-forward row is not a Purchase Request.';
    if (combined.includes('PETTY CASH REPLENISHMENT')) return 'Petty-cash replenishment row is not a Purchase Request.';
    if (combined.includes('CANCELLED')) return 'Cancelled monitoring row was skipped.';
    return null;
}

function duplicateMessage(prNumber: string): string {
    return `A Purchase Request with PR number “${prNumber}” already exists. Import was not saved.`;
}

function relatedDocumentGroups(
    records: PRImportRecord[],
    field: RelatedDocumentField,
): Map<string, PRImportRecord[]> {
    const groups = new Map<string, PRImportRecord[]>();
    for (const record of records) {
        const value = record[field];
        if (!value) continue;
        const key = normalizeIdentifier(value);
        groups.set(key, [...(groups.get(key) ?? []), record]);
    }
    return groups;
}

function duplicateRelatedDocumentNumbers(
    records: PRImportRecord[],
): Record<RelatedDocumentField, Set<string>> {
    return {
        risNumber: new Set(
            [...relatedDocumentGroups(records, 'risNumber')]
                .filter(([, matches]) => matches.length > 1)
                .map(([key]) => key),
        ),
        orNumber: new Set(
            [...relatedDocumentGroups(records, 'orNumber')]
                .filter(([, matches]) => matches.length > 1)
                .map(([key]) => key),
        ),
        iarNumber: new Set(
            [...relatedDocumentGroups(records, 'iarNumber')]
                .filter(([, matches]) => matches.length > 1)
                .map(([key]) => key),
        ),
    };
}

function addWorkbookRelatedDocumentWarnings(preview: PRImportPreviewResult): void {
    const fields: RelatedDocumentField[] = ['risNumber', 'orNumber', 'iarNumber'];
    for (const field of fields) {
        for (const matches of relatedDocumentGroups(preview.records, field).values()) {
            if (matches.length < 2) continue;
            const value = matches[0][field];
            const rows = matches.map((record) => record.sourceRow).join(', ');
            addIssue(
                preview.warnings,
                `rows ${rows}`,
                field,
                `${RELATED_DOCUMENT_LABELS[field]} “${value}” is shared by multiple PR rows (${rows}). `
                + 'The PRs can be imported, but no related record will be created for this shared number because the database permits only one PR per document number.',
            );
        }
    }
}

function addExistingRelatedDocumentWarnings(
    preview: PRImportPreviewResult,
    existingNumbers: Record<RelatedDocumentField, Set<string>>,
): void {
    const fields: RelatedDocumentField[] = ['risNumber', 'orNumber', 'iarNumber'];
    for (const record of preview.records) {
        for (const field of fields) {
            const value = record[field];
            if (!value || !existingNumbers[field].has(normalizeIdentifier(value))) continue;
            addIssue(
                preview.warnings,
                `row ${record.sourceRow}`,
                field,
                `${RELATED_DOCUMENT_LABELS[field]} “${value}” already belongs to another Purchase Request. `
                + 'This PR can be imported, but that existing related record will not be overwritten or relinked.',
            );
        }
    }
}

function removeWorkbookDuplicates(preview: PRImportPreviewResult): void {
    const groups = new Map<string, PRImportRecord[]>();
    for (const record of preview.records) {
        const key = normalizeIdentifier(record.prNumber);
        groups.set(key, [...(groups.get(key) ?? []), record]);
    }

    const duplicateRows = new Set<number>();
    for (const records of groups.values()) {
        if (records.length < 2) continue;
        for (const record of records) {
            duplicateRows.add(record.sourceRow);
            const message = `PR number “${record.prNumber}” appears more than once in the workbook; all occurrences were skipped.`;
            preview.duplicates.push({
                sourceRow: record.sourceRow,
                prNumber: record.prNumber,
                source: 'workbook',
                message,
            });
            preview.skippedRows.push({
                sourceRow: record.sourceRow,
                prNumber: record.prNumber,
                reason: message,
                errors: [{ cell: `row ${record.sourceRow}`, field: 'prNumber', message }],
            });
        }
    }
    preview.records = preview.records.filter((record) => !duplicateRows.has(record.sourceRow));
}

function parseMasterWorkbook(
    workbook: ExcelJS.Workbook,
    match: MasterSheetMatch,
): PRImportPreviewResult {
    const preview = emptyPreview('master-monitoring');
    const { worksheet, headerRow, columns } = match;
    preview.detectedSheetName = worksheet.name;
    preview.headerRow = headerRow;
    preview.headers = match.headers;

    const date1904 = Boolean(workbook.properties.date1904);
    const relevantFields = Object.keys(columns) as MasterField[];
    let usedDivisionFallback = false;
    let usedOfficeFallback = false;
    for (let row = headerRow + 1; row <= worksheet.rowCount; row += 1) {
        const rowValues = relevantFields.map((field) => textFor(worksheet, row, columns, field));
        if (!rowValues.some(Boolean)) continue;

        const specialReason = specialMonitoringRow(rowValues);
        const prNumber = textFor(worksheet, row, columns, 'prNumber');
        if (specialReason) {
            preview.skippedRows.push({ sourceRow: row, prNumber, reason: specialReason, errors: [] });
            continue;
        }
        if (!prNumber) {
            const reason = 'Row contains monitoring data but has no PR number.';
            preview.skippedRows.push({
                sourceRow: row,
                prNumber: '',
                reason,
                errors: [{ cell: addressFor(row, columns, 'prNumber'), field: 'prNumber', message: reason }],
            });
            continue;
        }

        preview.rowsFound += 1;
        const rowErrors: PRImportIssue[] = [];
        const dateCell = cellFor(worksheet, row, columns, 'date');
        const date = dateCell ? parseDateCell(dateCell, date1904) : null;
        if (!date) addIssue(rowErrors, addressFor(row, columns, 'date'), 'date', `PR date is invalid on row ${row}.`);

        const requestor = textFor(worksheet, row, columns, 'requestor');
        if (!requestor) addIssue(rowErrors, addressFor(row, columns, 'requestor'), 'requestor', `Requestor is required on row ${row}.`);

        const purpose = textFor(worksheet, row, columns, 'purpose');
        if (!purpose) addIssue(rowErrors, addressFor(row, columns, 'purpose'), 'purpose', `Particulars/purpose is required on row ${row}.`);

        const amountCell = cellFor(worksheet, row, columns, 'amount');
        const amountValue = amountCell ? parseNumericCell(amountCell) : { present: false, value: null };
        const amount = amountValue.value;
        if (
            !amountValue.present
            || amount === null
            || amount < 0
            || amount > MAX_UNIT_COST
            || !hasAtMostTwoDecimals(amount)
        ) {
            addIssue(
                rowErrors,
                addressFor(row, columns, 'amount'),
                'amount',
                `Amount on row ${row} must be a finite nonnegative value with at most two decimal places.`,
            );
        }

        if (rowErrors.length > 0 || amount === null) {
            preview.skippedRows.push({
                sourceRow: row,
                prNumber,
                reason: rowErrors.map((error) => error.message).join(' '),
                errors: rowErrors,
            });
            continue;
        }

        const amountCents = toCents(amount);
        const header = emptyHeader();
        header.prNumber = prNumber;
        header.controlNumber = textFor(worksheet, row, columns, 'controlNumber');
        header.risNumber = textFor(worksheet, row, columns, 'risNumber');
        header.orNumber = textFor(worksheet, row, columns, 'orNumber');
        header.iarNumber = textFor(worksheet, row, columns, 'iarNumber');
        header.date = date as string;
        header.division = textFor(worksheet, row, columns, 'division');
        header.office = textFor(worksheet, row, columns, 'office');
        if (!header.division) {
            header.division = MONITORING_DIVISION_FALLBACK;
            usedDivisionFallback = true;
        }
        if (!header.office) {
            header.office = MONITORING_OFFICE_FALLBACK;
            usedOfficeFallback = true;
        }
        header.requestor = requestor;
        header.purpose = purpose;
        header.supplier = textFor(worksheet, row, columns, 'supplier');

        preview.records.push({
            ...header,
            sourceRow: row,
            itemMode: 'summary',
            items: [{
                sourceRow: row,
                stockNo: 'N/A',
                unit: 'lot',
                description: purpose,
                quantity: 1,
                unitCost: fromCents(amountCents),
                totalCost: fromCents(amountCents),
            }],
            amount: fromCents(amountCents),
        });
    }

    removeWorkbookDuplicates(preview);
    preview.missingDefaults = {
        division: usedDivisionFallback,
        office: usedOfficeFallback,
        supplier: preview.records.some((record) => !record.supplier),
    };
    if (preview.records.length > 0) {
        addIssue(
            preview.warnings,
            `${worksheet.name}!${headerRow + 1}:${worksheet.rowCount}`,
            'items',
            'The monitoring workbook has no item-level columns. Each imported PR will receive one summary item with Stock No. “N/A”, Unit “lot”, Quantity 1, description from Particulars, and Unit Cost from Amount.',
        );
    }
    preview.valid = preview.errors.length === 0 && preview.records.length > 0;
    return preview;
}

function validateOfficialAnchors(worksheet: Worksheet, errors: PRImportIssue[]): void {
    for (const [address, expected] of OFFICIAL_ANCHORS) {
        if (normalizeAnchor(readText(worksheet.getCell(address))) !== normalizeAnchor(expected)) {
            addIssue(errors, address, 'template', `Expected template label “${expected}” at ${address}.`);
        }
    }
}

function parseOfficialWorkbook(
    workbook: ExcelJS.Workbook,
    worksheet: Worksheet,
): PRImportPreviewResult {
    const preview = emptyPreview('official-template');
    preview.detectedSheetName = worksheet.name;
    preview.headerRow = 8;
    preview.headers = ['A: Stock No.', 'B: Unit', 'C-F: Item Description', 'G: Quantity', 'H: Unit Cost', 'I: Total Cost'];
    preview.rowsFound = 1;
    validateOfficialAnchors(worksheet, preview.errors);

    const header = emptyHeader();
    header.division = readText(worksheet.getCell('B6'));
    header.prNumber = readText(worksheet.getCell('F6'));
    header.office = readText(worksheet.getCell('B7'));
    header.saiNumber = readText(worksheet.getCell('F7'));
    header.purpose = readText(worksheet.getCell('B32'));
    header.requestor = cleanPlaceholder(readText(worksheet.getCell('B36')), ['(NAME OF REQUESTOR)']);
    header.approvedBy = cleanPlaceholder(readText(worksheet.getCell('F36')), ['(NAME OF APPROVER)']);
    header.requestorDesignation = cleanPlaceholder(readText(worksheet.getCell('B37')), ['Position']);
    header.approvedByDesignation = cleanPlaceholder(readText(worksheet.getCell('F37')), ['Position']);

    const requiredText: ReadonlyArray<readonly [string, string, string, string]> = [
        ['B6', 'division', 'Division', header.division],
        ['F6', 'prNumber', 'PR number', header.prNumber],
        ['B7', 'office', 'Office', header.office],
        ['B32', 'purpose', 'Purpose', header.purpose],
        ['B36', 'requestor', 'Requestor', header.requestor],
    ];
    for (const [cell, field, label, value] of requiredText) {
        if (!value) addIssue(preview.errors, cell, field, `${label} is required.`);
    }

    const date1904 = Boolean(workbook.properties.date1904);
    header.date = parseDateCell(worksheet.getCell('I6'), date1904) ?? '';
    if (!header.date) addIssue(preview.errors, 'I6', 'date', 'PR date is required and must be valid.');

    const saiDateText = cleanPlaceholder(readText(worksheet.getCell('I7')), ['Date:']);
    header.saiDate = saiDateText ? parseDateCell(worksheet.getCell('I7'), date1904) ?? '' : '';
    if (saiDateText && !header.saiDate) addIssue(preview.errors, 'I7', 'saiDate', 'SAI date is invalid.');

    for (const [address, field] of [['B38', 'requestorDate'], ['F38', 'approvedByDate']] as const) {
        const text = readText(worksheet.getCell(address));
        const parsed = text ? parseDateCell(worksheet.getCell(address), date1904) : null;
        if (text && !parsed) addIssue(preview.errors, address, field, `${field === 'requestorDate' ? 'Requestor' : 'Approval'} date is invalid.`);
        header[field] = parsed ?? '';
    }

    const items: PRImportItem[] = [];
    let totalCents = 0;
    let markerRow: number | null = null;
    const populatedRows: number[] = [];
    for (let row = FIRST_ITEM_ROW; row <= LAST_ITEM_ROW; row += 1) {
        const stockNo = readText(worksheet.getCell(`A${row}`));
        const unit = readText(worksheet.getCell(`B${row}`));
        const description = readText(worksheet.getCell(`C${row}`));
        const quantityValue = parseNumericCell(worksheet.getCell(`G${row}`));
        const unitCostValue = parseNumericCell(worksheet.getCell(`H${row}`));
        const totalValue = parseNumericCell(worksheet.getCell(`I${row}`));
        const hasOther = Boolean(stockNo || unit || quantityValue.present || unitCostValue.present || totalValue.present);

        if (isNothingFollows(description)) {
            if (markerRow === null) markerRow = row;
            if (hasOther) addIssue(preview.errors, `A${row}:I${row}`, 'items', 'The Nothing Follows row must not contain item data.');
            continue;
        }
        if (!description && !hasOther) continue;
        populatedRows.push(row);
        const issueStart = preview.errors.length;
        if (markerRow !== null) {
            addIssue(preview.errors, `A${row}:I${row}`, 'items', `Item data is not allowed after the Nothing Follows marker on row ${markerRow}.`);
        }
        if (!stockNo) addIssue(preview.errors, `A${row}`, 'stockNo', `Stock number is required on row ${row}.`);
        if (!unit) addIssue(preview.errors, `B${row}`, 'unit', `Unit is required on row ${row}.`);
        if (!description) addIssue(preview.errors, `C${row}`, 'description', `Description is required on row ${row}.`);

        const quantity = quantityValue.value;
        if (!quantityValue.present || quantity === null || !Number.isSafeInteger(quantity) || quantity <= 0) {
            addIssue(preview.errors, `G${row}`, 'quantity', `Quantity on row ${row} must be a finite positive integer.`);
        }
        const unitCost = unitCostValue.value;
        if (
            !unitCostValue.present
            || unitCost === null
            || unitCost < 0
            || unitCost > MAX_UNIT_COST
            || !hasAtMostTwoDecimals(unitCost)
        ) {
            addIssue(preview.errors, `H${row}`, 'unitCost', `Unit cost on row ${row} must be a valid nonnegative amount.`);
        }

        let expectedCents: number | null = null;
        if (quantity !== null && Number.isSafeInteger(quantity) && quantity > 0 && unitCost !== null && unitCost >= 0 && hasAtMostTwoDecimals(unitCost)) {
            expectedCents = quantity * toCents(unitCost);
            if (!Number.isSafeInteger(expectedCents)) {
                addIssue(preview.errors, `I${row}`, 'totalCost', `Calculated total on row ${row} is too large.`);
                expectedCents = null;
            }
        }
        if (totalValue.present) {
            if (totalValue.value === null || totalValue.value < 0 || !hasAtMostTwoDecimals(totalValue.value)) {
                addIssue(preview.errors, `I${row}`, 'totalCost', `Total cost on row ${row} is invalid.`);
            } else if (expectedCents !== null && toCents(totalValue.value) !== expectedCents) {
                addIssue(preview.errors, `I${row}`, 'totalCost', `Total cost on row ${row} does not match quantity × unit cost.`);
            }
        }
        if (preview.errors.length === issueStart && expectedCents !== null) {
            items.push({
                sourceRow: row,
                stockNo,
                unit,
                description,
                quantity: quantity as number,
                unitCost: unitCost as number,
                totalCost: fromCents(expectedCents),
            });
            totalCents += expectedCents;
        }
    }

    if (populatedRows.length > 1) {
        const set = new Set(populatedRows);
        for (let row = populatedRows[0] + 1; row < populatedRows[populatedRows.length - 1]; row += 1) {
            if (!set.has(row)) addIssue(preview.warnings, `A${row}:I${row}`, 'items', `Blank item row ${row} was skipped.`);
        }
    }
    if (items.length === 0) addIssue(preview.errors, 'A9:I30', 'items', 'At least one valid item is required.');

    const grandTotal = parseNumericCell(worksheet.getCell('I31'));
    if (grandTotal.present) {
        if (grandTotal.value === null || grandTotal.value < 0 || !hasAtMostTwoDecimals(grandTotal.value)) {
            addIssue(preview.errors, 'I31', 'amount', 'Grand total is invalid.');
        } else if (Math.abs(toCents(grandTotal.value) - totalCents) > 1) {
            addIssue(preview.errors, 'I31', 'amount', 'Grand total does not match the computed item total.');
        }
    }

    if (preview.errors.length === 0) {
        preview.records.push({
            ...header,
            sourceRow: 1,
            itemMode: 'detailed',
            items,
            amount: fromCents(totalCents),
        });
    }
    preview.missingDefaults = { division: false, office: false, supplier: true };
    preview.valid = preview.errors.length === 0 && preview.records.length === 1;
    return preview;
}

async function loadWorkbook(buffer: Buffer): Promise<ExcelJS.Workbook> {
    const workbook = new ExcelJS.Workbook();
    try {
        const workbookData = buffer.buffer.slice(
            buffer.byteOffset,
            buffer.byteOffset + buffer.byteLength,
        ) as ArrayBuffer;
        await workbook.xlsx.load(workbookData);
        return workbook;
    } catch {
        throw new PRImportError(
            'PR_IMPORT_INVALID_WORKBOOK',
            [],
            'The uploaded file is not a valid XLSX workbook.',
        );
    }
}

export async function parsePurchaseRequestWorkbook(buffer: Buffer): Promise<PRImportPreviewResult> {
    const workbook = await loadWorkbook(buffer);
    const masterSheet = findMasterSheet(workbook);
    if (masterSheet) return parseMasterWorkbook(workbook, masterSheet);

    const officialSheet = workbook.getWorksheet(OFFICIAL_WORKSHEET_NAME);
    if (officialSheet) return parseOfficialWorkbook(workbook, officialSheet);

    const preview = emptyPreview();
    addIssue(
        preview.errors,
        'workbook',
        'template',
        'The workbook is not recognized. A monitoring sheet must contain Date, PR Number, Requestor, Particulars/Purpose, and Amount headers.',
    );
    return preview;
}

function asRecord(value: unknown): Record<string, unknown> | null {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
        ? value as Record<string, unknown>
        : null;
}

function normalizedString(value: unknown): string {
    return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function validateConfirmPayload(payload: unknown): {
    records: PRImportRecord[];
    errors: PRImportIssue[];
} {
    const errors: PRImportIssue[] = [];
    const payloadRecord = asRecord(payload);
    const defaults = asRecord(payloadRecord?.defaults) ?? {};
    const divisionDefault = normalizedString(defaults.division);
    const officeDefault = normalizedString(defaults.office);
    const supplierDefault = normalizedString(defaults.supplier);
    const sourceRecords = Array.isArray(payloadRecord?.records) ? payloadRecord.records : [];
    const records: PRImportRecord[] = [];

    if (sourceRecords.length === 0) addIssue(errors, 'records', 'records', 'At least one previewed PR record is required.');
    if (sourceRecords.length > MAX_IMPORT_RECORDS) addIssue(errors, 'records', 'records', `No more than ${MAX_IMPORT_RECORDS} records may be imported at once.`);

    const seen = new Set<string>();
    for (let index = 0; index < sourceRecords.length && index < MAX_IMPORT_RECORDS; index += 1) {
        const source = asRecord(sourceRecords[index]);
        const row = typeof source?.sourceRow === 'number' && Number.isInteger(source.sourceRow)
            ? source.sourceRow
            : index + 1;
        const rowErrorsStart = errors.length;
        if (!source) {
            addIssue(errors, `row ${row}`, 'record', `Import record ${index + 1} is invalid.`);
            continue;
        }

        const header = emptyHeader();
        const monitoringRecord = source.itemMode !== 'detailed';
        header.prNumber = normalizedString(source.prNumber);
        header.controlNumber = normalizedString(source.controlNumber);
        header.risNumber = normalizedString(source.risNumber);
        header.orNumber = normalizedString(source.orNumber);
        header.iarNumber = normalizedString(source.iarNumber);
        header.date = parseDateString(normalizedString(source.date)) ?? '';
        header.division = normalizedString(source.division)
            || divisionDefault
            || (monitoringRecord ? MONITORING_DIVISION_FALLBACK : '');
        header.office = normalizedString(source.office)
            || officeDefault
            || (monitoringRecord ? MONITORING_OFFICE_FALLBACK : '');
        header.supplier = normalizedString(source.supplier) || supplierDefault;
        header.requestor = cleanPlaceholder(normalizedString(source.requestor), ['(NAME OF REQUESTOR)']);
        header.purpose = normalizedString(source.purpose);
        header.saiNumber = normalizedString(source.saiNumber);
        header.saiDate = normalizedString(source.saiDate);
        header.approvedBy = cleanPlaceholder(normalizedString(source.approvedBy), ['(NAME OF APPROVER)']);
        header.requestorDesignation = cleanPlaceholder(normalizedString(source.requestorDesignation), ['Position']);
        header.approvedByDesignation = cleanPlaceholder(normalizedString(source.approvedByDesignation), ['Position']);
        header.requestorDate = normalizedString(source.requestorDate);
        header.approvedByDate = normalizedString(source.approvedByDate);

        const required: ReadonlyArray<readonly [keyof PRImportHeader, string]> = [
            ['prNumber', 'PR number'], ['date', 'PR date'], ['division', 'Division'],
            ['office', 'Office'], ['supplier', 'Supplier'], ['requestor', 'Requestor'], ['purpose', 'Purpose'],
        ];
        for (const [field, label] of required) {
            if (!header[field]) addIssue(errors, `row ${row}`, field, `${label} is required for row ${row}.`);
        }
        for (const field of ['saiDate', 'requestorDate', 'approvedByDate'] as const) {
            if (header[field]) {
                const parsed = parseDateString(header[field]);
                if (!parsed) addIssue(errors, `row ${row}`, field, `${field} is invalid on row ${row}.`);
                else header[field] = parsed;
            }
        }

        const duplicateKey = normalizeIdentifier(header.prNumber);
        if (duplicateKey && seen.has(duplicateKey)) {
            addIssue(errors, `row ${row}`, 'prNumber', `PR number “${header.prNumber}” is duplicated in the confirmation payload.`);
        }
        seen.add(duplicateKey);

        const sourceItems = Array.isArray(source.items) ? source.items : [];
        if (sourceItems.length === 0 || sourceItems.length > MAX_ITEMS) {
            addIssue(errors, `row ${row}`, 'items', `Row ${row} must contain between 1 and ${MAX_ITEMS} items.`);
        }
        const items: PRImportItem[] = [];
        let amountCents = 0;
        for (let itemIndex = 0; itemIndex < sourceItems.length && itemIndex < MAX_ITEMS; itemIndex += 1) {
            const item = asRecord(sourceItems[itemIndex]);
            if (!item) {
                addIssue(errors, `row ${row}`, 'items', `Item ${itemIndex + 1} on row ${row} is invalid.`);
                continue;
            }
            const stockNo = normalizedString(item.stockNo);
            const unit = normalizedString(item.unit);
            const description = normalizedString(item.description);
            const quantity = typeof item.quantity === 'number' ? item.quantity : NaN;
            const unitCost = typeof item.unitCost === 'number' ? item.unitCost : NaN;
            if (!stockNo) addIssue(errors, `row ${row}`, 'stockNo', `Stock number is required on row ${row}.`);
            if (!unit) addIssue(errors, `row ${row}`, 'unit', `Unit is required on row ${row}.`);
            if (!description || isNothingFollows(description)) addIssue(errors, `row ${row}`, 'description', `Item description is required on row ${row}.`);
            if (!Number.isSafeInteger(quantity) || quantity <= 0) addIssue(errors, `row ${row}`, 'quantity', `Quantity is invalid on row ${row}.`);
            if (!Number.isFinite(unitCost) || unitCost < 0 || unitCost > MAX_UNIT_COST || !hasAtMostTwoDecimals(unitCost)) {
                addIssue(errors, `row ${row}`, 'unitCost', `Unit cost is invalid on row ${row}.`);
            }
            if (stockNo && unit && description && Number.isSafeInteger(quantity) && quantity > 0 && Number.isFinite(unitCost) && unitCost >= 0 && hasAtMostTwoDecimals(unitCost)) {
                const totalCents = quantity * toCents(unitCost);
                if (!Number.isSafeInteger(totalCents)) {
                    addIssue(errors, `row ${row}`, 'totalCost', `Item total is too large on row ${row}.`);
                } else {
                    const suppliedTotal = typeof item.totalCost === 'number' ? item.totalCost : NaN;
                    if (!Number.isFinite(suppliedTotal) || toCents(suppliedTotal) !== totalCents) {
                        addIssue(errors, `row ${row}`, 'totalCost', `Item total does not match quantity × unit cost on row ${row}.`);
                    } else {
                        items.push({ sourceRow: row, stockNo, unit, description, quantity, unitCost, totalCost: fromCents(totalCents) });
                        amountCents += totalCents;
                    }
                }
            }
        }

        const suppliedAmount = typeof source.amount === 'number' ? source.amount : NaN;
        if (!Number.isFinite(suppliedAmount) || Math.abs(toCents(suppliedAmount) - amountCents) > 1) {
            addIssue(errors, `row ${row}`, 'amount', `PR amount does not match its item total on row ${row}.`);
        }

        if (errors.length === rowErrorsStart) {
            records.push({
                ...header,
                sourceRow: row,
                itemMode: source.itemMode === 'detailed' ? 'detailed' : 'summary',
                items,
                amount: fromCents(amountCents),
            });
        }
    }

    return { records, errors };
}

export const prImportService = {
    async preview(buffer: Buffer): Promise<PRImportPreviewResult> {
        const preview = await parsePurchaseRequestWorkbook(buffer);
        if (preview.records.length === 0) return preview;

        const relatedValues = {
            risNumber: preview.records.map((record) => record.risNumber).filter(Boolean),
            orNumber: preview.records.map((record) => record.orNumber).filter(Boolean),
            iarNumber: preview.records.map((record) => record.iarNumber).filter(Boolean),
        };
        const [existingPRs, existingRIS, existingReceipts, existingIARs] = await Promise.all([
            prisma.purchaseRequest.findMany({
                where: { prNumber: { in: preview.records.map((record) => record.prNumber) } },
                select: { prNumber: true },
            }),
            prisma.requisitionIssueSlip.findMany({
                where: { risNumber: { in: relatedValues.risNumber } },
                select: { risNumber: true },
            }),
            prisma.officialReceipt.findMany({
                where: { orNumber: { in: relatedValues.orNumber } },
                select: { orNumber: true },
            }),
            prisma.inspectionAcceptanceReport.findMany({
                where: { iarNumber: { in: relatedValues.iarNumber } },
                select: { iarNumber: true },
            }),
        ]);
        const existingPRNumbers = new Set(
            existingPRs.map((record) => normalizeIdentifier(record.prNumber)),
        );
        const retained: PRImportRecord[] = [];
        for (const record of preview.records) {
            if (!existingPRNumbers.has(normalizeIdentifier(record.prNumber))) {
                retained.push(record);
                continue;
            }
            const message = duplicateMessage(record.prNumber);
            preview.duplicates.push({
                sourceRow: record.sourceRow,
                prNumber: record.prNumber,
                source: 'database',
                message,
            });
            preview.skippedRows.push({
                sourceRow: record.sourceRow,
                prNumber: record.prNumber,
                reason: message,
                errors: [{ cell: `row ${record.sourceRow}`, field: 'prNumber', message }],
            });
        }
        preview.records = retained;
        preview.missingDefaults = {
            division: preview.missingDefaults.division,
            office: preview.missingDefaults.office,
            supplier: retained.some((record) => !record.supplier),
        };
        addWorkbookRelatedDocumentWarnings(preview);
        addExistingRelatedDocumentWarnings(preview, {
            risNumber: new Set(
                existingRIS.map((record) => normalizeIdentifier(record.risNumber)),
            ),
            orNumber: new Set(
                existingReceipts.map((record) => normalizeIdentifier(record.orNumber)),
            ),
            iarNumber: new Set(
                existingIARs.map((record) => normalizeIdentifier(record.iarNumber)),
            ),
        });
        preview.valid = preview.errors.length === 0 && retained.length > 0;
        return preview;
    },

    async confirm(payload: unknown, createdById: number): Promise<PRImportConfirmResult> {
        const validated = validateConfirmPayload(payload);
        if (validated.errors.length > 0) {
            throw new PRImportError(
                'PR_IMPORT_CONFIRM_INVALID',
                validated.errors,
                'Purchase Request import data is invalid.',
            );
        }

        const relatedValues = {
            risNumber: validated.records.map((record) => record.risNumber).filter(Boolean),
            orNumber: validated.records.map((record) => record.orNumber).filter(Boolean),
            iarNumber: validated.records.map((record) => record.iarNumber).filter(Boolean),
        };
        const [existingPRs, existingRIS, existingReceipts, existingIARs] = await Promise.all([
            prisma.purchaseRequest.findMany({
                where: { prNumber: { in: validated.records.map((record) => record.prNumber) } },
                select: { prNumber: true },
            }),
            prisma.requisitionIssueSlip.findMany({
                where: { risNumber: { in: relatedValues.risNumber } },
                select: { risNumber: true },
            }),
            prisma.officialReceipt.findMany({
                where: { orNumber: { in: relatedValues.orNumber } },
                select: { orNumber: true },
            }),
            prisma.inspectionAcceptanceReport.findMany({
                where: { iarNumber: { in: relatedValues.iarNumber } },
                select: { iarNumber: true },
            }),
        ]);
        if (existingPRs.length > 0) {
            throw new PRImportError(
                'PR_IMPORT_DUPLICATE',
                [],
                duplicateMessage(existingPRs[0].prNumber),
            );
        }

        const skippedNumbers = duplicateRelatedDocumentNumbers(validated.records);
        for (const record of existingRIS) {
            skippedNumbers.risNumber.add(normalizeIdentifier(record.risNumber));
        }
        for (const record of existingReceipts) {
            skippedNumbers.orNumber.add(normalizeIdentifier(record.orNumber));
        }
        for (const record of existingIARs) {
            skippedNumbers.iarNumber.add(normalizeIdentifier(record.iarNumber));
        }

        try {
            let risCreated = 0;
            let officialReceiptsCreated = 0;
            let iarCreated = 0;
            let skipped = 0;
            const createdIds = await prisma.$transaction(async (transaction) => {
                const ids: number[] = [];
                for (const record of validated.records) {
                    const createRIS = Boolean(
                        record.risNumber
                        && !skippedNumbers.risNumber.has(normalizeIdentifier(record.risNumber)),
                    );
                    const createReceipt = Boolean(
                        record.orNumber
                        && !skippedNumbers.orNumber.has(normalizeIdentifier(record.orNumber)),
                    );
                    const createIAR = Boolean(
                        record.iarNumber
                        && !skippedNumbers.iarNumber.has(normalizeIdentifier(record.iarNumber)),
                    );
                    skipped += Number(Boolean(record.risNumber) && !createRIS);
                    skipped += Number(Boolean(record.orNumber) && !createReceipt);
                    skipped += Number(Boolean(record.iarNumber) && !createIAR);

                    const created = await transaction.purchaseRequest.create({
                        data: {
                            prNumber: record.prNumber,
                            controlNumber: record.controlNumber || null,
                            date: new Date(record.date),
                            division: record.division,
                            office: record.office,
                            requestor: record.requestor,
                            supplier: record.supplier,
                            purpose: record.purpose,
                            status: 'Draft',
                            saiNumber: record.saiNumber || null,
                            saiDate: record.saiDate ? new Date(record.saiDate) : null,
                            requestorDesignation: record.requestorDesignation || null,
                            requestorDate: record.requestorDate ? new Date(record.requestorDate) : null,
                            approvedBy: record.approvedBy || null,
                            approvedByDesignation: record.approvedByDesignation || null,
                            approvedByDate: record.approvedByDate ? new Date(record.approvedByDate) : null,
                            createdById,
                            ris: createRIS
                                ? {
                                    create: {
                                        risNumber: record.risNumber,
                                        entityName: 'Department of Information and Communications Technology Regional Office No. V',
                                    },
                                }
                                : undefined,
                            iar: createIAR
                                ? {
                                    create: {
                                        iarNumber: record.iarNumber,
                                        supplier: record.supplier,
                                        requisitioningOffice: record.office,
                                    },
                                }
                                : undefined,
                            officialReceipt: createReceipt
                                ? {
                                    create: {
                                        orNumber: record.orNumber,
                                        supplier: record.supplier,
                                        amount: record.amount,
                                    },
                                }
                                : undefined,
                            items: {
                                create: record.items.map((item) => ({
                                    stockNo: item.stockNo,
                                    unit: item.unit,
                                    description: item.description,
                                    quantity: item.quantity,
                                    unitCost: item.unitCost,
                                })),
                            },
                        },
                        select: { id: true },
                    });
                    risCreated += Number(createRIS);
                    officialReceiptsCreated += Number(createReceipt);
                    iarCreated += Number(createIAR);
                    ids.push(created.id);
                }
                return ids;
            }, { timeout: 30_000 });
            return {
                importedCount: createdIds.length,
                createdIds,
                relatedDocuments: {
                    risCreated,
                    officialReceiptsCreated,
                    iarCreated,
                    skipped,
                },
            };
        } catch (error: unknown) {
            const code = asRecord(error)?.code;
            if (code === 'P2002') {
                throw new PRImportError(
                    'PR_IMPORT_DUPLICATE',
                    [],
                    'A Purchase Request or related document number became duplicated during import. No records were saved.',
                );
            }
            throw error;
        }
    },
};
