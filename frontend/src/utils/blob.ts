const PDF_PREVIEW_URL_REVOKE_DELAY_MS = 5 * 60 * 1000;

export function downloadBlobAsFile(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');

  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();

  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
}

export function openPdfPreviewWindow(): Window | null {
  const previewWindow = window.open('', '_blank');
  if (!previewWindow) return null;

  previewWindow.opener = null;
  previewWindow.document.title = 'Preparing official PDF...';
  previewWindow.document.body.style.fontFamily = 'system-ui, sans-serif';
  previewWindow.document.body.style.padding = '2rem';
  previewWindow.document.body.textContent = 'Preparing official PDF...';
  return previewWindow;
}

export function showPdfBlobInPreview(
  previewWindow: Window,
  pdfBlob: Blob,
): boolean {
  if (previewWindow.closed) return false;

  const objectUrl = URL.createObjectURL(pdfBlob);
  try {
    previewWindow.location.replace(objectUrl);
  } catch {
    URL.revokeObjectURL(objectUrl);
    return false;
  }

  window.setTimeout(
    () => URL.revokeObjectURL(objectUrl),
    PDF_PREVIEW_URL_REVOKE_DELAY_MS,
  );
  return true;
}
