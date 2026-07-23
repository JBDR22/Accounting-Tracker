import type {
    BulkDeletePurchaseRequestsResult,
    PRImportConfirmPayload,
    PRImportConfirmResult,
    PRImportPreviewResponse,
    PurchaseRequest,
} from '../types';

// ==========================================
// CONFIG
// ==========================================

const API_BASE = 'http://localhost:5000/api';

/**
 * Reads the JWT from localStorage and returns the Authorization header.
 * The token will be present once the authentication flow is connected
 * (future milestone). Until then API calls return 401, which is expected.
 */
function getAuthHeader(): Record<string, string> {
    const token = localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
}

// ==========================================
// SHARED REQUEST HELPER
// ==========================================

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(`${API_BASE}${url}`, {
        headers: {
            'Content-Type': 'application/json',
            ...getAuthHeader(),
        },
        ...options,
    });

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? `Request failed with status ${response.status}`);
    }

    return response.json() as Promise<T>;
}

// ==========================================
// PR SERVICE — replaces localStorage
// ==========================================

export const getPurchaseRequests = async (): Promise<PurchaseRequest[]> => {
    return apiRequest<PurchaseRequest[]>('/purchase-requests');
};

export const previewPurchaseRequestImport = async (
    file: File,
): Promise<PRImportPreviewResponse> => {
    const response = await fetch(`${API_BASE}/purchase-requests/import/preview`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ...getAuthHeader(),
        },
        body: file,
    });

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? `Request failed with status ${response.status}`);
    }

    return response.json() as Promise<PRImportPreviewResponse>;
};

export const confirmPurchaseRequestImport = async (
    payload: PRImportConfirmPayload,
): Promise<PRImportConfirmResult> => {
    const result = await apiRequest<PRImportConfirmResult>('/purchase-requests/import/confirm', {
        method: 'POST',
        body: JSON.stringify(payload),
    });
    window.dispatchEvent(new Event('pr_saved'));
    return result;
};

export const downloadIARXlsx = async (purchaseRequestId: string): Promise<Blob> => {
    const response = await fetch(
        `${API_BASE}/purchase-requests/${encodeURIComponent(purchaseRequestId)}/iar.xlsx`,
        { headers: getAuthHeader() },
    );

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? `Request failed with status ${response.status}`);
    }

    return response.blob();
};

export const downloadRISXlsx = async (purchaseRequestId: string): Promise<Blob> => {
    const response = await fetch(
        `${API_BASE}/purchase-requests/${encodeURIComponent(purchaseRequestId)}/ris.xlsx`,
        { headers: getAuthHeader() },
    );

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? `Request failed with status ${response.status}`);
    }

    return response.blob();
};

export const downloadPurchaseRequestXlsx = async (purchaseRequestId: string): Promise<Blob> => {
    const response = await fetch(
        `${API_BASE}/purchase-requests/${encodeURIComponent(purchaseRequestId)}/pr.xlsx`,
        { headers: getAuthHeader() },
    );

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? `Request failed with status ${response.status}`);
    }

    return response.blob();
};

export const downloadPCVXlsx = async (purchaseRequestId: string): Promise<Blob> => {
    const response = await fetch(
        `${API_BASE}/purchase-requests/${encodeURIComponent(purchaseRequestId)}/pcv.xlsx`,
        { headers: getAuthHeader() },
    );

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? `Request failed with status ${response.status}`);
    }

    return response.blob();
};

async function downloadPdf(
    purchaseRequestId: string,
    documentType: 'pr' | 'ris' | 'iar' | 'pcv',
): Promise<Blob> {
    const response = await fetch(
        `${API_BASE}/purchase-requests/${encodeURIComponent(purchaseRequestId)}/${documentType}.pdf`,
        { headers: getAuthHeader() },
    );

    if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? `Request failed with status ${response.status}`);
    }

    return response.blob();
}

export const downloadPRPdf = async (purchaseRequestId: string): Promise<Blob> => {
    return downloadPdf(purchaseRequestId, 'pr');
};

export const downloadRISPdf = async (purchaseRequestId: string): Promise<Blob> => {
    return downloadPdf(purchaseRequestId, 'ris');
};

export const downloadIARPdf = async (purchaseRequestId: string): Promise<Blob> => {
    return downloadPdf(purchaseRequestId, 'iar');
};

export const downloadPCVPdf = async (purchaseRequestId: string): Promise<Blob> => {
    return downloadPdf(purchaseRequestId, 'pcv');
};

export const savePurchaseRequest = async (purchaseRequest: PurchaseRequest): Promise<void> => {
    await apiRequest<PurchaseRequest>('/purchase-requests', {
        method: 'POST',
        body: JSON.stringify(purchaseRequest),
    });
    window.dispatchEvent(new Event('pr_saved'));
};

export const updatePurchaseRequest = async (id: string, updatedPurchaseRequest: PurchaseRequest): Promise<void> => {
    await apiRequest<PurchaseRequest>(`/purchase-requests/${id}`, {
        method: 'PUT',
        body: JSON.stringify(updatedPurchaseRequest),
    });
    window.dispatchEvent(new Event('pr_saved'));
};

export const deletePurchaseRequest = async (id: string): Promise<void> => {
    await apiRequest<{ success: boolean }>(`/purchase-requests/${id}`, {
        method: 'DELETE',
    });
    window.dispatchEvent(new Event('pr_saved'));
};

export const bulkDeletePurchaseRequests = async (
    ids: string[],
): Promise<BulkDeletePurchaseRequestsResult> => {
    const result = await apiRequest<BulkDeletePurchaseRequestsResult>(
        '/purchase-requests/bulk-delete',
        {
            method: 'POST',
            body: JSON.stringify({ ids }),
        },
    );
    window.dispatchEvent(new Event('pr_saved'));
    return result;
};
