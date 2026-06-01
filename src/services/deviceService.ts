import { Capacitor } from "@capacitor/core";
import { Device } from "@capacitor/device";

const FALLBACK_DEVICE_ID_KEY = "app_installation_device_id";

function randomId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `dev-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

function getOrCreateFallbackDeviceId(): string {
  const existing = window.localStorage.getItem(FALLBACK_DEVICE_ID_KEY);
  if (existing && existing.trim().length > 0) {
    return existing;
  }
  const generated = randomId();
  window.localStorage.setItem(FALLBACK_DEVICE_ID_KEY, generated);
  return generated;
}

export async function getDeviceId(): Promise<string> {
  const platform = Capacitor.getPlatform();
  if (platform === "web") {
    return getOrCreateFallbackDeviceId();
  }

  try {
    const id = await Device.getId();
    const value = String(id?.identifier ?? "").trim();
    if (value.length > 0) {
      return value;
    }
  } catch (error) {
    console.warn("[deviceService] Failed to read native device id", error);
  }

  return getOrCreateFallbackDeviceId();
}
