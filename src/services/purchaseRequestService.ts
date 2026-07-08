import type { PurchaseRequest } from '../data/mockData';

const STORAGE_KEY = 'purchaseRequests';

export const getPurchaseRequests = (): PurchaseRequest[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Failed to parse purchase requests from localStorage:', error);
    return [];
  }
};

export const savePurchaseRequest = (purchaseRequest: PurchaseRequest): void => {
  try {
    const existingPRs = getPurchaseRequests();
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...existingPRs, purchaseRequest]));
    window.dispatchEvent(new Event('pr_saved'));
  } catch (error) {
    console.error('Failed to save purchase request:', error);
  }
};

export const updatePurchaseRequest = (id: string, updatedPurchaseRequest: PurchaseRequest): void => {
  try {
    const existingPRs = getPurchaseRequests();
    const index = existingPRs.findIndex(pr => pr.id === id);
    if (index !== -1) {
      existingPRs[index] = updatedPurchaseRequest;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(existingPRs));
      window.dispatchEvent(new Event('pr_saved'));
    }
  } catch (error) {
    console.error('Failed to update purchase request:', error);
  }
};

export const deletePurchaseRequest = (id: string): void => {
  try {
    const existingPRs = getPurchaseRequests();
    const updatedPRs = existingPRs.filter(pr => pr.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedPRs));
    window.dispatchEvent(new Event('pr_saved'));
  } catch (error) {
    console.error('Failed to delete purchase request:', error);
  }
};

export const clearPurchaseRequests = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event('pr_saved'));
  } catch (error) {
    console.error('Failed to clear purchase requests:', error);
  }
};
