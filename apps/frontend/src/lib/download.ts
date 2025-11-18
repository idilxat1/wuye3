const isDesktop = typeof window !== "undefined" && Boolean(window.__TAURI_IPC__);

export async function saveOrDownloadFile(
  data: ArrayBuffer,
  filename: string,
  mimeType: string,
  filters?: { name: string; extensions: string[] }[]
): Promise<boolean> {
  if (isDesktop) {
    const { save } = await import("@tauri-apps/api/dialog");
    const { writeBinaryFile } = await import("@tauri-apps/api/fs");
    const filePath = await save({
      defaultPath: filename,
      filters
    });
    if (!filePath) {
      return false;
    }
    await writeBinaryFile({
      path: filePath,
      contents: new Uint8Array(data)
    });
    return true;
  }

  const blob = new Blob([data], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
  return true;
}
