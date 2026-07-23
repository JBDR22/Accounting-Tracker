import { Request, Response } from 'express';
import { prService } from '../services/pr.service';
import { IARExportError, iarExportService } from '../services/iar-export.service';
import { PRExportError, prExportService } from '../services/pr-export.service';
import { RISExportError, risExportService } from '../services/ris-export.service';
import { PCVExportError, pcvExportService } from '../services/pcv-export.service';
import {
    PDFConversionError,
    pdfConversionService,
} from '../services/pdf-conversion.service';
import { PRImportError, prImportService } from '../services/pr-import.service';

const XLSX_CONTENT_TYPE =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const PDF_CONTENT_TYPE = 'application/pdf';

function sanitizeFilenamePart(value: string): string {
    return Array.from(value.trim(), (character) => {
        const code = character.charCodeAt(0);
        return code <= 31 || code > 126 ? '-' : character;
    })
        .join('')
        .replace(/[<>:"/\\|?*]/g, '-')
        .replace(/[. ]+$/g, '')
        .replace(/-+/g, '-')
        .slice(0, 100);
}

function sendPdf(res: Response, buffer: Buffer, filename: string): void {
    res.setHeader('Content-Type', PDF_CONTENT_TYPE);
    res.setHeader(
        'Content-Disposition',
        `attachment; filename="${filename}"`,
    );
    res.status(200).send(buffer);
}

function sendPdfConversionError(error: unknown, res: Response): boolean {
    if (!(error instanceof PDFConversionError)) return false;
    res.status(500).json({ error: error.message });
    return true;
}

export const prController = {

    async previewImport(req: Request, res: Response): Promise<void> {
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
            res.status(400).json({ error: 'An XLSX file is required for import preview.' });
            return;
        }

        try {
            const preview = await prImportService.preview(req.body);
            res.status(200).json(preview);
        } catch (error: unknown) {
            if (error instanceof PRImportError && error.code === 'PR_IMPORT_INVALID_WORKBOOK') {
                res.status(422).json({ error: error.message, errors: error.issues });
                return;
            }

            console.error('[prController.previewImport]', error);
            res.status(500).json({ error: 'Failed to preview Purchase Request import.' });
        }
    },

    async confirmImport(req: Request, res: Response): Promise<void> {
        try {
            const result = await prImportService.confirm(req.body, req.user!.id);
            res.status(201).json(result);
        } catch (error: unknown) {
            if (error instanceof PRImportError) {
                if (error.code === 'PR_IMPORT_DUPLICATE') {
                    res.status(409).json({ error: error.message });
                    return;
                }
                if (error.code === 'PR_IMPORT_CONFIRM_INVALID') {
                    res.status(400).json({ error: error.message, errors: error.issues });
                    return;
                }
            }

            console.error('[prController.confirmImport]', error);
            res.status(500).json({ error: 'Failed to import Purchase Request.' });
        }
    },

    async downloadPurchaseRequestPdf(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }

        try {
            const result = await prExportService.exportByPurchaseRequestId(id);
            const prPart = sanitizeFilenamePart(result.prNumber) || String(id);
            const baseFilename = `PR-${prPart}`;
            const pdf = await pdfConversionService.convertXlsxBufferToPdf(
                result.buffer,
                baseFilename,
                'pr',
            );
            sendPdf(res, pdf, `${baseFilename}.pdf`);
        } catch (error: unknown) {
            if (error instanceof PRExportError) {
                if (error.code === 'PR_NOT_FOUND') {
                    res.status(404).json({ error: 'Purchase Request not found.' });
                    return;
                }
                if (error.code !== 'PR_TEMPLATE_INVALID') {
                    const status = error.code.endsWith('_REQUIRED') ? 400 : 422;
                    res.status(status).json({ error: 'Purchase Request data is not valid for PDF export.' });
                    return;
                }
            }
            if (sendPdfConversionError(error, res)) return;

            console.error('[prController.downloadPurchaseRequestPdf]', error);
            res.status(500).json({ error: 'Failed to generate Purchase Request PDF.' });
        }
    },

    async downloadRISPdf(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }

        try {
            const result = await risExportService.exportByPurchaseRequestId(id);
            const risPart = sanitizeFilenamePart(result.risNumber);
            const prPart = sanitizeFilenamePart(result.prNumber) || String(id);
            const baseFilename = risPart ? `RIS-${risPart}` : `RIS-PR-${prPart}`;
            const pdf = await pdfConversionService.convertXlsxBufferToPdf(
                result.buffer,
                baseFilename,
                'ris',
            );
            sendPdf(res, pdf, `${baseFilename}.pdf`);
        } catch (error: unknown) {
            if (error instanceof RISExportError) {
                if (error.code === 'PR_NOT_FOUND' || error.code === 'RIS_NOT_FOUND') {
                    res.status(404).json({
                        error: error.code === 'PR_NOT_FOUND'
                            ? 'Purchase Request not found.'
                            : 'RIS not found for this Purchase Request.',
                    });
                    return;
                }
                if (error.code !== 'RIS_TEMPLATE_INVALID') {
                    const status = error.code.endsWith('_REQUIRED') ? 400 : 422;
                    res.status(status).json({ error: 'RIS data is not valid for PDF export.' });
                    return;
                }
            }
            if (sendPdfConversionError(error, res)) return;

            console.error('[prController.downloadRISPdf]', error);
            res.status(500).json({ error: 'Failed to generate RIS PDF.' });
        }
    },

    async downloadIARPdf(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }

        try {
            const result = await iarExportService.exportByPurchaseRequestId(id);
            const iarPart = sanitizeFilenamePart(result.iarNumber);
            const prPart = sanitizeFilenamePart(result.prNumber) || String(id);
            const baseFilename = iarPart ? `IAR-${iarPart}` : `IAR-PR-${prPart}`;
            const pdf = await pdfConversionService.convertXlsxBufferToPdf(
                result.buffer,
                baseFilename,
                'iar',
            );
            sendPdf(res, pdf, `${baseFilename}.pdf`);
        } catch (error: unknown) {
            if (error instanceof IARExportError) {
                if (error.code === 'PR_NOT_FOUND' || error.code === 'IAR_NOT_FOUND') {
                    res.status(404).json({
                        error: error.code === 'PR_NOT_FOUND'
                            ? 'Purchase Request not found.'
                            : 'IAR not found for this Purchase Request.',
                    });
                    return;
                }
                if (error.code !== 'IAR_TEMPLATE_INVALID') {
                    const status = error.code.endsWith('_REQUIRED') ? 400 : 422;
                    res.status(status).json({ error: 'IAR data is not valid for PDF export.' });
                    return;
                }
            }
            if (sendPdfConversionError(error, res)) return;

            console.error('[prController.downloadIARPdf]', error);
            res.status(500).json({ error: 'Failed to generate IAR PDF.' });
        }
    },

    async downloadPCVPdf(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }

        try {
            const result = await pcvExportService.exportByPurchaseRequestId(id);
            const controlPart = sanitizeFilenamePart(result.controlNumber);
            const prPart = sanitizeFilenamePart(result.prNumber) || String(id);
            const baseFilename = controlPart ? `PCV-${controlPart}` : `PCV-PR-${prPart}`;
            const pdf = await pdfConversionService.convertXlsxBufferToPdf(
                result.buffer,
                baseFilename,
                'pcv',
            );
            sendPdf(res, pdf, `${baseFilename}.pdf`);
        } catch (error: unknown) {
            if (error instanceof PCVExportError) {
                if (error.code === 'PR_NOT_FOUND' || error.code === 'PCV_NOT_FOUND') {
                    res.status(404).json({
                        error: error.code === 'PR_NOT_FOUND'
                            ? 'Purchase Request not found.'
                            : 'PCV not found for this Purchase Request.',
                    });
                    return;
                }
                if (error.code !== 'PCV_TEMPLATE_INVALID') {
                    const status = error.code.endsWith('_REQUIRED') ? 400 : 422;
                    res.status(status).json({ error: 'PCV data is not valid for PDF export.' });
                    return;
                }
            }
            if (sendPdfConversionError(error, res)) return;

            console.error('[prController.downloadPCVPdf]', error);
            res.status(500).json({ error: 'Failed to generate PCV PDF.' });
        }
    },

    async downloadPCVXlsx(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }

        try {
            const result = await pcvExportService.exportByPurchaseRequestId(id);
            const controlPart = sanitizeFilenamePart(result.controlNumber);
            const prPart = sanitizeFilenamePart(result.prNumber) || String(id);
            const filename = controlPart
                ? `PCV-${controlPart}.xlsx`
                : `PCV-PR-${prPart}.xlsx`;

            res.setHeader('Content-Type', XLSX_CONTENT_TYPE);
            res.setHeader(
                'Content-Disposition',
                `attachment; filename="${filename}"`,
            );
            res.status(200).send(result.buffer);
        } catch (error: unknown) {
            if (error instanceof PCVExportError) {
                switch (error.code) {
                    case 'PR_NOT_FOUND':
                        res.status(404).json({ error: 'Purchase Request not found.' });
                        return;
                    case 'PCV_NOT_FOUND':
                        res.status(404).json({ error: 'PCV not found for this Purchase Request.' });
                        return;
                    case 'PCV_CONTROL_NUMBER_REQUIRED':
                        res.status(400).json({ error: 'PCV control number is required for export.' });
                        return;
                    case 'PCV_AMOUNT_INVALID':
                        res.status(422).json({ error: 'PCV amount is missing or invalid.' });
                        return;
                    case 'PCV_TOTAL_AMOUNT_GRANTED_INVALID':
                        res.status(422).json({ error: 'PCV total amount granted is invalid.' });
                        return;
                    case 'PCV_TOTAL_AMOUNT_PAID_INVALID':
                        res.status(422).json({ error: 'PCV total amount paid is invalid.' });
                        return;
                    case 'PCV_AMOUNT_REFUNDED_INVALID':
                        res.status(422).json({ error: 'PCV amount refunded or reimbursed is invalid.' });
                        return;
                }
            }

            console.error('[prController.downloadPCVXlsx]', error);
            res.status(500).json({ error: 'Failed to generate PCV workbook.' });
        }
    },

    async downloadRISXlsx(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }

        try {
            const result = await risExportService.exportByPurchaseRequestId(id);
            const risPart = sanitizeFilenamePart(result.risNumber);
            const prPart = sanitizeFilenamePart(result.prNumber) || String(id);
            const filename = risPart
                ? `RIS-${risPart}.xlsx`
                : `RIS-PR-${prPart}.xlsx`;

            res.setHeader('Content-Type', XLSX_CONTENT_TYPE);
            res.setHeader(
                'Content-Disposition',
                `attachment; filename="${filename}"`,
            );
            res.status(200).send(result.buffer);
        } catch (error: unknown) {
            if (error instanceof RISExportError) {
                switch (error.code) {
                    case 'PR_NOT_FOUND':
                        res.status(404).json({ error: 'Purchase Request not found.' });
                        return;
                    case 'RIS_NOT_FOUND':
                        res.status(404).json({ error: 'RIS not found for this Purchase Request.' });
                        return;
                    case 'RIS_NUMBER_REQUIRED':
                        res.status(400).json({ error: 'RIS number is required for export.' });
                        return;
                    case 'RIS_DIVISION_REQUIRED':
                        res.status(400).json({ error: 'Division is required for export.' });
                        return;
                    case 'RIS_OFFICE_REQUIRED':
                        res.status(400).json({ error: 'Office is required for export.' });
                        return;
                    case 'RIS_PURPOSE_REQUIRED':
                        res.status(400).json({ error: 'Purpose is required for export.' });
                        return;
                    case 'RIS_ITEMS_REQUIRED':
                        res.status(400).json({ error: 'At least one RIS item is required for export.' });
                        return;
                    case 'RIS_ITEM_LIMIT_EXCEEDED':
                        res.status(422).json({ error: 'RIS export supports no more than 20 items.' });
                        return;
                    case 'RIS_ITEM_QUANTITY_INVALID':
                        res.status(422).json({ error: 'An RIS item has an invalid requested quantity.' });
                        return;
                    case 'RIS_ITEM_ISSUE_QUANTITY_INVALID':
                        res.status(422).json({ error: 'An RIS item has an invalid issued quantity.' });
                        return;
                }
            }

            console.error('[prController.downloadRISXlsx]', error);
            res.status(500).json({ error: 'Failed to generate RIS workbook.' });
        }
    },

    async downloadPurchaseRequestXlsx(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }

        try {
            const result = await prExportService.exportByPurchaseRequestId(id);
            const prPart = sanitizeFilenamePart(result.prNumber);
            const filename = prPart
                ? `PR-${prPart}.xlsx`
                : `Purchase-Request-${id}.xlsx`;

            res.setHeader('Content-Type', XLSX_CONTENT_TYPE);
            res.setHeader(
                'Content-Disposition',
                `attachment; filename="${filename}"`,
            );
            res.status(200).send(result.buffer);
        } catch (error: unknown) {
            if (error instanceof PRExportError) {
                switch (error.code) {
                    case 'PR_NOT_FOUND':
                        res.status(404).json({ error: 'Purchase Request not found.' });
                        return;
                    case 'PR_NUMBER_REQUIRED':
                        res.status(400).json({ error: 'PR number is required for export.' });
                        return;
                    case 'PR_DATE_REQUIRED':
                        res.status(400).json({ error: 'PR date is required for export.' });
                        return;
                    case 'PR_DIVISION_REQUIRED':
                        res.status(400).json({ error: 'Division is required for export.' });
                        return;
                    case 'PR_OFFICE_REQUIRED':
                        res.status(400).json({ error: 'Office is required for export.' });
                        return;
                    case 'PR_PURPOSE_REQUIRED':
                        res.status(400).json({ error: 'Purpose is required for export.' });
                        return;
                    case 'PR_REQUESTOR_REQUIRED':
                        res.status(400).json({ error: 'Requestor is required for export.' });
                        return;
                    case 'PR_ITEMS_REQUIRED':
                        res.status(400).json({ error: 'At least one Purchase Request item is required for export.' });
                        return;
                    case 'PR_DATE_INVALID':
                        res.status(422).json({ error: 'PR date is invalid.' });
                        return;
                    case 'PR_ITEM_LIMIT_EXCEEDED':
                        res.status(422).json({ error: 'Purchase Request export supports no more than 22 items.' });
                        return;
                    case 'PR_ITEM_QUANTITY_INVALID':
                        res.status(422).json({ error: 'A Purchase Request item has an invalid quantity.' });
                        return;
                    case 'PR_ITEM_UNIT_COST_INVALID':
                        res.status(422).json({ error: 'A Purchase Request item has an invalid unit cost.' });
                        return;
                    case 'PR_ITEM_TOTAL_COST_INVALID':
                        res.status(422).json({ error: 'A Purchase Request item has an invalid total cost.' });
                        return;
                    case 'PR_GRAND_TOTAL_INVALID':
                        res.status(422).json({ error: 'The Purchase Request grand total is invalid.' });
                        return;
                }
            }

            console.error('[prController.downloadPurchaseRequestXlsx]', error);
            res.status(500).json({ error: 'Failed to generate Purchase Request workbook.' });
        }
    },

    async downloadIARXlsx(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }

        try {
            const result = await iarExportService.exportByPurchaseRequestId(id);
            const iarPart = sanitizeFilenamePart(result.iarNumber);
            const prPart = sanitizeFilenamePart(result.prNumber) || String(id);
            const filename = iarPart ? `IAR-${iarPart}.xlsx` : `IAR-PR-${prPart}.xlsx`;

            res.setHeader('Content-Type', XLSX_CONTENT_TYPE);
            res.setHeader(
                'Content-Disposition',
                `attachment; filename="${filename}"`,
            );
            res.status(200).send(result.buffer);
        } catch (error: unknown) {
            if (error instanceof IARExportError) {
                switch (error.code) {
                    case 'PR_NOT_FOUND':
                        res.status(404).json({ error: 'Purchase Request not found.' });
                        return;
                    case 'IAR_NOT_FOUND':
                        res.status(404).json({ error: 'IAR not found for this Purchase Request.' });
                        return;
                    case 'IAR_NUMBER_REQUIRED':
                        res.status(400).json({ error: 'IAR number is required.' });
                        return;
                    case 'IAR_ITEM_LIMIT_EXCEEDED':
                        res.status(422).json({ error: 'IAR export supports no more than 21 items.' });
                        return;
                    case 'IAR_ITEM_QUANTITY_INVALID':
                        res.status(422).json({ error: 'An IAR item has an invalid quantity.' });
                        return;
                }
            }

            console.error('[prController.downloadIARXlsx]', error);
            res.status(500).json({ error: 'Failed to generate IAR workbook.' });
        }
    },

    async getAll(req: Request, res: Response): Promise<void> {
        try {
            const prs = await prService.getAll();
            res.status(200).json(prs);
        } catch (error: any) {
            console.error('[prController.getAll]', error);
            res.status(500).json({ error: 'Internal server error.' });
        }
    },

    async getById(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }
        try {
            const pr = await prService.getById(id);
            res.status(200).json(pr);
        } catch (error: any) {
            switch (error.message) {
                case 'PR_NOT_FOUND':
                    res.status(404).json({ error: 'Purchase Request not found.' });
                    return;
                default:
                    console.error('[prController.getById]', error);
                    res.status(500).json({ error: 'Internal server error.' });
            }
        }
    },

    async create(req: Request, res: Response): Promise<void> {
        try {
            const pr = await prService.create({
                ...req.body,
                createdById: req.user!.id,  // injected by authMiddleware
            });
            res.status(201).json(pr);
        } catch (error: any) {
            switch (error.message) {
                case 'PR_NUMBER_DUPLICATE':
                    res.status(409).json({ error: 'A Purchase Request with this PR number already exists.' });
                    return;
                case 'VALIDATION_PR_NUMBER_REQUIRED':
                    res.status(400).json({ error: 'prNumber is required.' });
                    return;
                case 'VALIDATION_DATE_REQUIRED':
                    res.status(400).json({ error: 'date is required.' });
                    return;
                case 'VALIDATION_DIVISION_REQUIRED':
                    res.status(400).json({ error: 'division is required.' });
                    return;
                case 'VALIDATION_OFFICE_REQUIRED':
                    res.status(400).json({ error: 'office is required.' });
                    return;
                case 'VALIDATION_REQUESTOR_REQUIRED':
                    res.status(400).json({ error: 'requestor is required.' });
                    return;
                case 'VALIDATION_SUPPLIER_REQUIRED':
                    res.status(400).json({ error: 'supplier is required.' });
                    return;
                case 'VALIDATION_PURPOSE_REQUIRED':
                    res.status(400).json({ error: 'purpose is required.' });
                    return;
                case 'VALIDATION_ITEMS_REQUIRED':
                    res.status(400).json({ error: 'At least one item is required.' });
                    return;
                default:
                    console.error('[prController.create]', error);
                    res.status(500).json({ error: 'Internal server error.' });
            }
        }
    },

    async update(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }
        try {
            const pr = await prService.update(id, req.body);
            res.status(200).json(pr);
        } catch (error: any) {
            switch (error.message) {
                case 'PR_NOT_FOUND':
                    res.status(404).json({ error: 'Purchase Request not found.' });
                    return;
                case 'PR_NUMBER_DUPLICATE':
                    res.status(409).json({ error: 'A Purchase Request with this PR number already exists.' });
                    return;
                case 'VALIDATION_STATUS_INVALID':
                    res.status(400).json({ error: 'Invalid status value. Must be one of: Draft, Processing, Waiting for OR, Completed.' });
                    return;
                default:
                    console.error('[prController.update]', error);
                    res.status(500).json({ error: 'Internal server error.' });
            }
        }
    },

    async bulkDelete(req: Request, res: Response): Promise<void> {
        const ids: unknown = req.body?.ids;
        if (!Array.isArray(ids)) {
            res.status(400).json({ error: 'ids must be an array of Purchase Request ID strings.' });
            return;
        }
        if (ids.length === 0) {
            res.status(400).json({ error: 'Select at least one Purchase Request to delete.' });
            return;
        }
        if (ids.length > 100) {
            res.status(400).json({ error: 'No more than 100 Purchase Requests may be deleted at once.' });
            return;
        }
        if (ids.some((id) => typeof id !== 'string')) {
            res.status(400).json({ error: 'Every Purchase Request ID must be a string.' });
            return;
        }

        const uniqueIds = [...new Set(ids.map((id) => id.trim()))];
        const invalidId = uniqueIds.find((id) => {
            if (!/^[1-9]\d*$/.test(id)) return true;
            const parsed = Number(id);
            return !Number.isSafeInteger(parsed) || parsed > 2_147_483_647;
        });
        if (invalidId !== undefined) {
            res.status(400).json({ error: `Invalid Purchase Request ID: ${invalidId || '(blank)'}.` });
            return;
        }

        try {
            const result = await prService.bulkDelete(uniqueIds.map(Number));
            res.status(200).json({
                deletedCount: result.deletedCount,
                requestedCount: result.requestedCount,
                notFoundIds: result.notFoundIds.map(String),
            });
        } catch (error: unknown) {
            console.error('[prController.bulkDelete]', error);
            res.status(500).json({ error: 'Failed to delete the selected Purchase Requests.' });
        }
    },

    async remove(req: Request, res: Response): Promise<void> {
        const id = parseInt(String(req.params.id), 10);
        if (isNaN(id)) {
            res.status(400).json({ error: 'Invalid ID.' });
            return;
        }
        try {
            await prService.delete(id);
            res.status(200).json({ success: true });
        } catch (error: any) {
            switch (error.message) {
                case 'PR_NOT_FOUND':
                    res.status(404).json({ error: 'Purchase Request not found.' });
                    return;
                default:
                    console.error('[prController.remove]', error);
                    res.status(500).json({ error: 'Internal server error.' });
            }
        }
    },
};
