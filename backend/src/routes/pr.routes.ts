import { raw, Router } from 'express';
import { prController } from '../controllers/pr.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();
const XLSX_CONTENT_TYPE =
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

// All Purchase Request routes require a valid JWT.
router.use(authMiddleware);

// GET    /api/purchase-requests        → list all
// POST   /api/purchase-requests        → create new (status always "Draft")
// GET    /api/purchase-requests/:id    → get single
// PUT    /api/purchase-requests/:id    → update
// DELETE /api/purchase-requests/:id    → delete

router.get('/',    prController.getAll);
router.post('/',   prController.create);
router.post(
    '/import/preview',
    raw({ type: XLSX_CONTENT_TYPE, limit: '5mb' }),
    prController.previewImport,
);
router.post('/import/confirm', prController.confirmImport);
router.post('/bulk-delete', prController.bulkDelete);
router.get('/:id/ris.xlsx', prController.downloadRISXlsx);
router.get('/:id/pr.xlsx', prController.downloadPurchaseRequestXlsx);
router.get('/:id/iar.xlsx', prController.downloadIARXlsx);
router.get('/:id/pcv.xlsx', prController.downloadPCVXlsx);
router.get('/:id/pr.pdf', prController.downloadPurchaseRequestPdf);
router.get('/:id/ris.pdf', prController.downloadRISPdf);
router.get('/:id/iar.pdf', prController.downloadIARPdf);
router.get('/:id/pcv.pdf', prController.downloadPCVPdf);
router.get('/:id', prController.getById);
router.put('/:id', prController.update);
router.delete('/:id', prController.remove);

export default router;
