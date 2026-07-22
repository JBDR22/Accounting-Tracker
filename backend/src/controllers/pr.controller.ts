import { Request, Response } from 'express';
import { prService } from '../services/pr.service';
import { IARExportError, iarExportService } from '../services/iar-export.service';

const XLSX_CONTENT_TYPE =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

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

export const prController = {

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
