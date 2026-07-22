import { execFile } from 'child_process';
import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'fs/promises';
import os from 'os';
import path from 'path';
import { pathToFileURL } from 'url';
import { promisify } from 'util';
import JSZip from 'jszip';

const LIBREOFFICE_PATH = 'C:\\Program Files\\LibreOffice\\program\\soffice.exe';
const TEMP_DIRECTORY_PREFIX = 'accounting-tracker-pdf-';
const CONVERSION_TIMEOUT_MS = 120_000;
const execFileAsync = promisify(execFile);

export type PDFConversionErrorCode =
    | 'LIBREOFFICE_NOT_FOUND'
    | 'PDF_WORKBOOK_INVALID'
    | 'PDF_CONVERSION_FAILED'
    | 'PDF_OUTPUT_INVALID';

export type PDFFormType = 'pr' | 'ris' | 'iar' | 'pcv';

interface PDFFormLayout {
    worksheetName: string;
    printArea: string;
}

const PDF_FORM_LAYOUTS: Record<PDFFormType, PDFFormLayout> = {
    pr: {
        worksheetName: 'PR TEMPLATE',
        printArea: 'A1:I38',
    },
    ris: {
        worksheetName: 'RIS',
        printArea: 'A1:H42',
    },
    iar: {
        worksheetName: 'IAR-TEMPLATE',
        printArea: 'A1:L45',
    },
    pcv: {
        worksheetName: 'Petty Cash Voucher',
        printArea: 'A1:H45',
    },
};

export class PDFConversionError extends Error {
    constructor(
        public readonly code: PDFConversionErrorCode,
        message: string,
        options?: ErrorOptions,
    ) {
        super(message, options);
        this.name = 'PDFConversionError';
    }
}

function sanitizeBaseFilename(value: string): string {
    return Array.from(value.trim(), (character) => {
        const code = character.charCodeAt(0);
        return code <= 31 || code > 126 ? '-' : character;
    })
        .join('')
        .replace(/[<>:"/\\|?*]/g, '-')
        .replace(/[. ]+$/g, '')
        .replace(/-+/g, '-')
        .slice(0, 100) || 'document';
}

function escapeXmlText(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

function setXmlAttribute(element: string, name: string, value: string): string {
    const attributePattern = new RegExp(`\\s${name}="[^"]*"`);
    if (attributePattern.test(element)) {
        return element.replace(attributePattern, ` ${name}="${value}"`);
    }

    const closing = element.endsWith('/>') ? '/>' : '>';
    return `${element.slice(0, -closing.length)} ${name}="${value}"${closing}`;
}

function makeAbsolutePrintArea(printArea: string): string {
    const match = /^([A-Z]+)(\d+):([A-Z]+)(\d+)$/.exec(printArea);
    if (!match) {
        throw new PDFConversionError(
            'PDF_WORKBOOK_INVALID',
            `The configured PDF print area ${printArea} is invalid.`,
        );
    }

    return `$${match[1]}$${match[2]}:$${match[3]}$${match[4]}`;
}

function normalizeWorkbookXml(
    workbookXml: string,
    layout: PDFFormLayout,
): string {
    const worksheetNameAttribute = `name="${escapeXmlText(layout.worksheetName)}"`;
    if (!workbookXml.includes(worksheetNameAttribute)) {
        throw new PDFConversionError(
            'PDF_WORKBOOK_INVALID',
            `The expected worksheet ${layout.worksheetName} is missing from the PDF workbook.`,
        );
    }

    let normalized = workbookXml.replace(
        /<workbookView\b[^>]*\/>/,
        (view) => setXmlAttribute(
            setXmlAttribute(view, 'firstSheet', '0'),
            'activeTab',
            '0',
        ),
    );

    const escapedSheetName = escapeXmlText(layout.worksheetName.replace(/'/g, "''"));
    const printAreaName = [
        '<definedName name="_xlnm.Print_Area" localSheetId="0">',
        `'${escapedSheetName}'!${makeAbsolutePrintArea(layout.printArea)}`,
        '</definedName>',
    ].join('');
    const existingPrintAreaPattern = /<definedName\b(?=[^>]*\bname="_xlnm\.Print_Area")[^>]*>[\s\S]*?<\/definedName>/g;

    if (/<definedNames>/.test(normalized)) {
        normalized = normalized.replace(existingPrintAreaPattern, '');
        normalized = normalized.replace(
            '</definedNames>',
            `${printAreaName}</definedNames>`,
        );
    } else {
        normalized = normalized.replace(
            '</sheets>',
            `</sheets><definedNames>${printAreaName}</definedNames>`,
        );
    }

    return normalized;
}

function ensureFitToPage(worksheetXml: string): string {
    if (/<pageSetUpPr\b[^>]*\/>/.test(worksheetXml)) {
        return worksheetXml.replace(
            /<pageSetUpPr\b[^>]*\/>/,
            (setup) => setXmlAttribute(setup, 'fitToPage', '1'),
        );
    }

    if (/<sheetPr\b[^>]*>/.test(worksheetXml)) {
        return worksheetXml.replace(
            '</sheetPr>',
            '<pageSetUpPr fitToPage="1"/></sheetPr>',
        );
    }

    if (/<sheetPr\b[^>]*\/>/.test(worksheetXml)) {
        return worksheetXml.replace(
            /<sheetPr\b([^>]*)\/>/,
            '<sheetPr$1><pageSetUpPr fitToPage="1"/></sheetPr>',
        );
    }

    return worksheetXml.replace(
        /<worksheet\b([^>]*)>/,
        '<worksheet$1><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>',
    );
}

function normalizeWorksheetXml(
    worksheetXml: string,
    layout: PDFFormLayout,
): string {
    let normalized = worksheetXml;

    if (/<dimension\b[^>]*\/>/.test(normalized)) {
        normalized = normalized.replace(
            /<dimension\b[^>]*\/>/,
            `<dimension ref="${layout.printArea}"/>`,
        );
    } else {
        normalized = normalized.replace(
            /<worksheet\b([^>]*)>/,
            `<worksheet$1><dimension ref="${layout.printArea}"/>`,
        );
    }

    normalized = ensureFitToPage(normalized);
    normalized = normalized.replace(
        /<sheetView\b[^>]*>/,
        (view) => setXmlAttribute(view, 'tabSelected', '1'),
    );

    if (/<printOptions\b[^>]*\/>/.test(normalized)) {
        normalized = normalized.replace(
            /<printOptions\b[^>]*\/>/,
            (options) => setXmlAttribute(options, 'horizontalCentered', '1'),
        );
    } else {
        normalized = normalized.replace(
            /<pageMargins\b/,
            '<printOptions horizontalCentered="1"/><pageMargins',
        );
    }

    if (!/<pageSetup\b[^>]*\/>/.test(normalized)) {
        throw new PDFConversionError(
            'PDF_WORKBOOK_INVALID',
            `The worksheet ${layout.worksheetName} has no page setup configuration.`,
        );
    }

    normalized = normalized.replace(
        /<pageSetup\b[^>]*\/>/,
        (pageSetup) => {
            let setup = pageSetup
                .replace(/\s+scale="[^"]*"/, '')
                .replace(/\s+r:id="[^"]*"/, '');
            setup = setXmlAttribute(setup, 'paperSize', '9');
            setup = setXmlAttribute(setup, 'orientation', 'portrait');
            setup = setXmlAttribute(setup, 'fitToWidth', '1');
            setup = setXmlAttribute(setup, 'fitToHeight', '1');
            return setup;
        },
    );

    return normalized
        .replace(/<rowBreaks\b[\s\S]*?<\/rowBreaks>/g, '')
        .replace(/<colBreaks\b[\s\S]*?<\/colBreaks>/g, '');
}

async function stripPrinterSpecificPackageParts(zip: JSZip): Promise<void> {
    for (const partPath of Object.keys(zip.files)) {
        if (/^xl\/printerSettings\//.test(partPath)) {
            zip.remove(partPath);
        }
    }

    const relationshipPaths = Object.keys(zip.files).filter(
        (partPath) => /^xl\/worksheets\/_rels\/sheet\d+\.xml\.rels$/.test(partPath),
    );
    await Promise.all(relationshipPaths.map(async (partPath) => {
        const relationshipPart = zip.file(partPath);
        if (!relationshipPart) return;

        const relationshipsXml = await relationshipPart.async('string');
        zip.file(
            partPath,
            relationshipsXml.replace(
                /<Relationship\b(?=[^>]*(?:Type="[^"]*\/printerSettings"|Target="[^"]*printerSettings[^"]*"))[^>]*\/>/g,
                '',
            ),
        );
    }));

    const contentTypesPart = zip.file('[Content_Types].xml');
    if (contentTypesPart) {
        const contentTypesXml = await contentTypesPart.async('string');
        zip.file(
            '[Content_Types].xml',
            contentTypesXml.replace(
                /<(?:Default|Override)\b(?=[^>]*(?:printerSettings|\/xl\/printerSettings\/))[^>]*\/>/g,
                '',
            ),
        );
    }
}

export async function prepareWorkbookForPdf(
    xlsxBuffer: Buffer,
    formType: PDFFormType,
): Promise<Buffer> {
    const layout = PDF_FORM_LAYOUTS[formType];

    try {
        const zip = await JSZip.loadAsync(xlsxBuffer);
        const workbookPart = zip.file('xl/workbook.xml');
        if (!workbookPart) {
            throw new PDFConversionError(
                'PDF_WORKBOOK_INVALID',
                'The XLSX workbook metadata is missing.',
            );
        }

        const worksheetPaths = Object.keys(zip.files).filter(
            (partPath) => /^xl\/worksheets\/sheet\d+\.xml$/.test(partPath),
        );
        if (worksheetPaths.length !== 1) {
            throw new PDFConversionError(
                'PDF_WORKBOOK_INVALID',
                `Expected one worksheet for PDF export, but found ${worksheetPaths.length}.`,
            );
        }

        const worksheetPart = zip.file(worksheetPaths[0]);
        if (!worksheetPart) {
            throw new PDFConversionError(
                'PDF_WORKBOOK_INVALID',
                'The XLSX worksheet data is missing.',
            );
        }

        const [workbookXml, worksheetXml] = await Promise.all([
            workbookPart.async('string'),
            worksheetPart.async('string'),
        ]);

        zip.file('xl/workbook.xml', normalizeWorkbookXml(workbookXml, layout));
        zip.file(
            worksheetPaths[0],
            normalizeWorksheetXml(worksheetXml, layout),
        );
        await stripPrinterSpecificPackageParts(zip);

        return zip.generateAsync({
            type: 'nodebuffer',
            compression: 'DEFLATE',
            compressionOptions: { level: 6 },
        });
    } catch (error) {
        if (error instanceof PDFConversionError) throw error;
        throw new PDFConversionError(
            'PDF_WORKBOOK_INVALID',
            'The XLSX workbook could not be prepared for PDF conversion.',
            { cause: error },
        );
    }
}

function isManagedTempDirectory(tempDirectory: string): boolean {
    const tempRoot = path.resolve(os.tmpdir());
    const resolvedDirectory = path.resolve(tempDirectory);
    return (
        resolvedDirectory.startsWith(`${tempRoot}${path.sep}`)
        && path.basename(resolvedDirectory).startsWith(TEMP_DIRECTORY_PREFIX)
    );
}

async function removeManagedTempDirectory(tempDirectory: string): Promise<void> {
    if (!isManagedTempDirectory(tempDirectory)) return;
    await rm(tempDirectory, { recursive: true, force: true });
}

export async function convertXlsxBufferToPdf(
    xlsxBuffer: Buffer,
    safeBaseFilename: string,
    formType: PDFFormType,
): Promise<Buffer> {
    try {
        await access(LIBREOFFICE_PATH);
    } catch (error) {
        throw new PDFConversionError(
            'LIBREOFFICE_NOT_FOUND',
            `LibreOffice was not found at ${LIBREOFFICE_PATH}.`,
            { cause: error },
        );
    }

    const tempRoot = path.resolve(os.tmpdir());
    const tempDirectory = await mkdtemp(path.join(tempRoot, TEMP_DIRECTORY_PREFIX));
    const profileDirectory = path.join(tempDirectory, 'libreoffice-profile');
    const baseFilename = sanitizeBaseFilename(safeBaseFilename);
    const xlsxPath = path.join(tempDirectory, `${baseFilename}.xlsx`);
    const pdfPath = path.join(tempDirectory, `${baseFilename}.pdf`);

    try {
        await mkdir(profileDirectory);
        const pdfWorkbook = await prepareWorkbookForPdf(xlsxBuffer, formType);
        await writeFile(xlsxPath, pdfWorkbook);

        const profileUrl = pathToFileURL(profileDirectory).href;
        try {
            await execFileAsync(
                LIBREOFFICE_PATH,
                [
                    `-env:UserInstallation=${profileUrl}`,
                    '--headless',
                    '--nologo',
                    '--nodefault',
                    '--nolockcheck',
                    '--nofirststartwizard',
                    '--convert-to',
                    'pdf:calc_pdf_Export',
                    '--outdir',
                    tempDirectory,
                    xlsxPath,
                ],
                {
                    timeout: CONVERSION_TIMEOUT_MS,
                    windowsHide: true,
                    maxBuffer: 10 * 1024 * 1024,
                },
            );
        } catch (error) {
            const detail = error instanceof Error ? error.message : String(error);
            throw new PDFConversionError(
                'PDF_CONVERSION_FAILED',
                `LibreOffice failed to convert the XLSX workbook: ${detail}`,
                { cause: error },
            );
        }

        let pdfBuffer: Buffer;
        try {
            pdfBuffer = Buffer.from(await readFile(pdfPath));
        } catch (error) {
            throw new PDFConversionError(
                'PDF_CONVERSION_FAILED',
                'LibreOffice completed without creating the expected PDF file.',
                { cause: error },
            );
        }

        if (
            pdfBuffer.length === 0
            || pdfBuffer.subarray(0, 5).toString('ascii') !== '%PDF-'
        ) {
            throw new PDFConversionError(
                'PDF_OUTPUT_INVALID',
                'LibreOffice produced an empty or invalid PDF file.',
            );
        }

        return pdfBuffer;
    } finally {
        await removeManagedTempDirectory(tempDirectory).catch(() => undefined);
    }
}

export const pdfConversionService = {
    convertXlsxBufferToPdf,
};
