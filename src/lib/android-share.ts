import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

export type IncomingShareFile = {
  name: string;
  mimeType: string;
  filePath: string;
  sizeBytes: number;
  error?: string;
};

export type IncomingSharePayload = {
  id: string;
  sharedAt: number;
  mimeType: string;
  text: string;
  subject: string;
  files: IncomingShareFile[];
};

type AxivestraShareReceiver = {
  getPendingShare: () => Promise<Partial<IncomingSharePayload>>;
  clearPendingShare: () => Promise<void>;
  addListener: (
    eventName: "sharedContent",
    listener: (payload: IncomingSharePayload) => void
  ) => Promise<PluginListenerHandle>;
};

const receiver = registerPlugin<AxivestraShareReceiver>("AxivestraShareReceiver");

function normalizePayload(value: Partial<IncomingSharePayload> | null | undefined): IncomingSharePayload | null {
  if (!value || !value.id) return null;
  return {
    id: String(value.id),
    sharedAt: Number(value.sharedAt || Date.now()),
    mimeType: String(value.mimeType || ""),
    text: String(value.text || ""),
    subject: String(value.subject || ""),
    files: Array.isArray(value.files) ? value.files.filter(file => file && (file.filePath || file.error)).map(file => ({
      name: String(file.name || "shared-file"),
      mimeType: String(file.mimeType || "application/octet-stream"),
      filePath: String(file.filePath || ""),
      sizeBytes: Number(file.sizeBytes || 0),
      error: file.error ? String(file.error) : undefined
    })) : []
  };
}

export async function getPendingAndroidShare(): Promise<IncomingSharePayload | null> {
  if (Capacitor.getPlatform() !== "android") return null;
  try { return normalizePayload(await receiver.getPendingShare()); }
  catch { return null; }
}

export async function listenForAndroidShares(
  listener: (payload: IncomingSharePayload) => void
): Promise<PluginListenerHandle | null> {
  if (Capacitor.getPlatform() !== "android") return null;
  try {
    return await receiver.addListener("sharedContent", payload => {
      const normalized = normalizePayload(payload);
      if (normalized) listener(normalized);
    });
  } catch { return null; }
}

export async function clearPendingAndroidShare(): Promise<void> {
  if (Capacitor.getPlatform() !== "android") return;
  try { await receiver.clearPendingShare(); } catch { /* native cache will expire with app cache */ }
}
