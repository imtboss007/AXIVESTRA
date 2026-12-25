import { Capacitor, registerPlugin, type PluginListenerHandle } from "@capacitor/core";

export type NativeFollowUpItem = {
  id: string;
  title: string;
  recordTitle: string;
  module: string;
  date: string;
  time: string;
  priority: string;
  status: string;
};

type FollowUpBridge = {
  syncSnapshot: (options: { items: NativeFollowUpItem[] }) => Promise<void>;
  requestNotificationPermission: () => Promise<{ granted: boolean }>;
  getPendingWidgetAction: () => Promise<{ action?: string }>;
  addListener: (eventName: "widgetAction", listener: (event: { action?: string }) => void) => Promise<PluginListenerHandle>;
};

const bridge = registerPlugin<FollowUpBridge>("AxivestraFollowUpBridge");

export async function syncNativeFollowUps(items: NativeFollowUpItem[]): Promise<void> {
  if (Capacitor.getPlatform() !== "android") return;
  const clean = items.filter(item => item && item.id && item.date && item.status !== "Completed" && item.status !== "Cancelled")
    .slice(0, 100);
  await bridge.syncSnapshot({ items: clean });
}

export async function requestNativeReminderPermission(): Promise<boolean> {
  if (Capacitor.getPlatform() !== "android") return true;
  const result = await bridge.requestNotificationPermission();
  return result.granted === true;
}

export async function getPendingWidgetAction(): Promise<string> {
  if (Capacitor.getPlatform() !== "android") return "";
  const result = await bridge.getPendingWidgetAction();
  return String(result.action || "");
}

export async function listenForWidgetActions(listener: (action: string) => void): Promise<PluginListenerHandle | null> {
  if (Capacitor.getPlatform() !== "android") return null;
  try {
    return await bridge.addListener("widgetAction", event => {
      const action = String(event.action || "");
      if (action) listener(action);
    });
  } catch {
    return null;
  }
}
