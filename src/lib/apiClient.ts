import { Capacitor, CapacitorHttp } from "@capacitor/core";
import type { HttpHeaders } from "@capacitor/core";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL as string | undefined;

if (!API_BASE_URL) {
  console.warn(
    "[apiClient] VITE_API_BASE_URL is not defined. API calls will fail until it is set."
  );
} else {
  console.info("[apiClient] API_BASE_URL =", API_BASE_URL);
}

export interface ApiRequestOptions extends RequestInit {
  auth?: boolean;
}

export function buildApiUrl(path: string): string {
  return (
    (API_BASE_URL?.replace(/\/+$/, "") ?? "") + "/" + path.replace(/^\/+/, "")
  );
}

/** Header untuk unduhan biner (Excel/PDF); jangan pakai Accept JSON. */
function buildBinaryRequestHeaders(options: ApiRequestOptions): Headers {
  const headers = new Headers(options.headers ?? {});
  headers.set("Accept", "*/*");
  if (options.auth) {
    const token = window.localStorage.getItem("auth_token");
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }
  return headers;
}

function buildRequestHeaders(options: ApiRequestOptions): Headers {
  const headers = new Headers(options.headers ?? {});
  headers.set("Accept", "application/json");
  if (
    !headers.has("Content-Type") &&
    options.body &&
    !(options.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (options.auth) {
    const token = window.localStorage.getItem("auth_token");
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  return headers;
}

function headersToRecord(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

function getCapContentType(headers: HttpHeaders): string {
  if (!headers) return "";
  return (
    (headers["Content-Type"] as string) ||
    (headers["content-type"] as string) ||
    ""
  );
}

function throwNetworkError(url: string): never {
  console.warn("[apiClient] Network error. URL:", url);
  const networkError = new Error(
    "Tidak dapat terhubung ke server. Periksa koneksi internet dan pastikan backend aktif."
  ) as Error & { status?: number; body?: unknown };
  networkError.status = 0;
  networkError.body = { message: networkError.message };
  throw networkError;
}

async function parseFetchResponse<T>(response: Response): Promise<T> {
  if (response.status === 401) {
    window.localStorage.removeItem("auth_token");
  }

  const rawText = await response.text();
  const trimmed = rawText.trim();

  const contentType = response.headers.get("Content-Type") ?? "";
  const looksLikeJson =
    contentType.includes("application/json") ||
    (trimmed.startsWith("{") && trimmed.endsWith("}")) ||
    (trimmed.startsWith("[") && trimmed.endsWith("]"));

  if (!response.ok) {
    let errorBody: unknown;
    if (trimmed && looksLikeJson) {
      try {
        errorBody = JSON.parse(trimmed);
      } catch {
        errorBody = { message: trimmed };
      }
    } else if (trimmed) {
      errorBody = { message: trimmed };
    }
    const error: any = new Error(
      (errorBody as any)?.message ||
        (errorBody as any)?.error ||
        `Request failed with status ${response.status}`
    );
    error.status = response.status;
    error.body = errorBody;
    throw error;
  }

  if (response.status === 204 || response.status === 205 || trimmed === "") {
    return undefined as T;
  }

  if (!looksLikeJson) {
    return trimmed as T;
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    return trimmed as T;
  }
}

async function runFetch<T>(url: string, options: ApiRequestOptions): Promise<T> {
  const headers = buildRequestHeaders(options);
  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers,
      body: options.body,
      credentials: options.credentials,
      mode: options.mode ?? "cors",
      cache: options.cache,
      redirect: options.redirect,
      referrer: options.referrer,
      integrity: options.integrity,
      keepalive: options.keepalive,
      signal: options.signal,
    });
  } catch (e) {
    const err = e as Error;
    if (err?.message === "Failed to fetch" || err?.name === "TypeError") {
      throwNetworkError(url);
    }
    throw e;
  }
  return parseFetchResponse<T>(response);
}

function normalizeCapErrorBody(data: unknown, isJsonHint: boolean): unknown {
  if (data !== null && typeof data === "object") {
    return data;
  }
  if (typeof data === "string" && data.length > 0 && isJsonHint) {
    try {
      return JSON.parse(data);
    } catch {
      return undefined;
    }
  }
  return undefined;
}

async function parseCapacitorHttpResponse<T>(
  status: number,
  data: unknown,
  headers: HttpHeaders
): Promise<T> {
  if (status === 401) {
    window.localStorage.removeItem("auth_token");
  }

  const contentType = getCapContentType(headers);
  const isJsonContentType = contentType.includes("application/json");
  const looksLikeJsonObject =
    data !== null &&
    typeof data === "object" &&
    !(data instanceof ArrayBuffer);

  const isJson = isJsonContentType || looksLikeJsonObject;

  if (status < 200 || status >= 300) {
    const errorBody = normalizeCapErrorBody(
      data,
      isJsonContentType || typeof data === "string"
    );
    const errObj = (errorBody ?? {}) as Record<string, unknown>;
    const error: any = new Error(
      (typeof errObj.message === "string" && errObj.message) ||
        (typeof errObj.error === "string" && errObj.error) ||
        `Request failed with status ${status}`
    );
    error.status = status;
    error.body = errorBody ?? data;
    throw error;
  }

  if (status === 204) {
    return undefined as T;
  }

  if (!isJsonContentType && typeof data === "string") {
    return data as T;
  }

  if (typeof data === "string") {
    try {
      return JSON.parse(data) as T;
    } catch {
      return data as T;
    }
  }

  return data as T;
}

function handleCapacitorRequestError(e: unknown, url: string): never {
  const err = e as Error;
  if (err?.message === "Failed to fetch" || err?.name === "TypeError") {
    throwNetworkError(url);
  }
  if (
    typeof err?.message === "string" &&
    (err.message.includes("Network") ||
      err.message.includes("network") ||
      err.message.includes("connection"))
  ) {
    throwNetworkError(url);
  }
  throw e;
}

/** Format multipart body untuk native layer (sama konsep dengan native-bridge Capacitor). */
type CapMultipartEntry = {
  key: string;
  value: string;
  type: "string" | "base64File";
  contentType?: string;
  fileName?: string;
};

function blobOrFileToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const r = reader.result as string;
      const comma = r.indexOf(",");
      resolve(comma >= 0 ? r.slice(comma + 1) : r);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

async function formDataToCapacitorEntries(
  formData: FormData
): Promise<{ entries: CapMultipartEntry[]; boundary: string }> {
  const boundary = `capform_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`;
  const entries: CapMultipartEntry[] = [];

  for (const [key, value] of formData.entries()) {
    if (value instanceof File) {
      const b64 = await blobOrFileToBase64(value);
      entries.push({
        key,
        value: b64,
        type: "base64File",
        contentType: value.type || "application/octet-stream",
        fileName: value.name || "photo.jpg",
      });
    } else if (value instanceof Blob) {
      const b64 = await blobOrFileToBase64(value);
      entries.push({
        key,
        value: b64,
        type: "base64File",
        contentType: value.type || "application/octet-stream",
        fileName: "upload.bin",
      });
    } else {
      entries.push({
        key,
        value: String(value),
        type: "string",
      });
    }
  }

  return { entries, boundary };
}

/**
 * Di Android/iOS, fetch() + FormData dari WebView sering gagal (CORS / multipart),
 * padahal CapacitorHttp + JSON sudah jalan. Kirim multipart lewat native HTTP.
 */
async function runCapacitorHttpFormData<T>(
  url: string,
  options: ApiRequestOptions
): Promise<T> {
  const body = options.body;
  if (!(body instanceof FormData)) {
    throw new Error("[apiClient] runCapacitorHttpFormData requires FormData body");
  }

  const headers = buildRequestHeaders(options);
  headers.delete("Content-Type");

  const { entries, boundary } = await formDataToCapacitorEntries(body);
  headers.set("Content-Type", `multipart/form-data; boundary=${boundary}`);

  const method = options.method ?? "POST";

  try {
    const resp = await CapacitorHttp.request({
      url,
      method,
      headers: headersToRecord(headers),
      data: entries,
      dataType: "formData",
    });

    return parseCapacitorHttpResponse<T>(resp.status, resp.data, resp.headers);
  } catch (e) {
    handleCapacitorRequestError(e, url);
  }
}

function parseFilenameFromContentDisposition(
  header: string | null | undefined
): string | undefined {
  if (!header || typeof header !== "string") return undefined;
  const starMatch = header.match(/filename\*=UTF-8''([^;\s]+)/i);
  if (starMatch?.[1]) {
    try {
      return decodeURIComponent(starMatch[1].replace(/"/g, ""));
    } catch {
      return starMatch[1];
    }
  }
  const quoted = header.match(/filename\s*=\s*"([^"]+)"/i);
  if (quoted?.[1]) return quoted[1];
  const plain = header.match(/filename\s*=\s*([^;\s]+)/i);
  if (plain?.[1]) return plain[1].replace(/^"|"$/g, "");
  return undefined;
}

function getHeaderCaseInsensitive(
  headers: HttpHeaders,
  name: string
): string | undefined {
  const lower = name.toLowerCase();
  for (const k of Object.keys(headers)) {
    if (k.toLowerCase() === lower) {
      return headers[k] as string;
    }
  }
  return undefined;
}

function arrayBufferFromCapacitorData(data: unknown): ArrayBuffer {
  if (data instanceof ArrayBuffer) return data;
  if (data instanceof Uint8Array) {
    return data.buffer.slice(
      data.byteOffset,
      data.byteOffset + data.byteLength
    );
  }
  if (typeof data === "string") {
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }
  throw new Error("Format response biner tidak dikenal.");
}

/**
 * Unduh URL absolut (mis. foto /storage) dan kembalikan object URL untuk img src.
 * Di native memakai CapacitorHttp agar tidak kena blokir mixed content WebView (https app + http gambar).
 */
export async function fetchAbsoluteUrlAsBlobUrl(absoluteUrl: string): Promise<string> {
  if (Capacitor.getPlatform() === "web") {
    let response: Response;
    try {
      response = await fetch(absoluteUrl, {
        method: "GET",
        mode: "cors",
        credentials: "omit",
        cache: "no-store",
      });
    } catch (e) {
      const err = e as Error;
      if (err?.message === "Failed to fetch" || err?.name === "TypeError") {
        throwNetworkError(absoluteUrl);
      }
      throw e;
    }
    if (!response.ok) {
      throw new Error(`Gagal memuat gambar (HTTP ${response.status})`);
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  }

  try {
    const resp = await CapacitorHttp.request({
      url: absoluteUrl,
      method: "GET",
      headers: { Accept: "image/*,*/*" },
      responseType: "arraybuffer",
    });
    if (resp.status < 200 || resp.status >= 300) {
      throw new Error(`Gagal memuat gambar (HTTP ${resp.status})`);
    }
    const contentType = getCapContentType(resp.headers) || "image/jpeg";
    const buffer = arrayBufferFromCapacitorData(resp.data);
    const blob = new Blob([buffer], { type: contentType });
    return URL.createObjectURL(blob);
  } catch (e) {
    handleCapacitorRequestError(e, absoluteUrl);
  }
}

async function runCapacitorHttpBinary(
  url: string,
  options: ApiRequestOptions
): Promise<{ rawData: unknown; contentDisposition?: string }> {
  const headers = buildBinaryRequestHeaders(options);
  const method = options.method ?? "GET";

  try {
    const resp = await CapacitorHttp.request({
      url,
      method,
      headers: headersToRecord(headers),
      responseType: "arraybuffer",
    });

    if (resp.status === 401) {
      window.localStorage.removeItem("auth_token");
    }

    if (resp.status < 200 || resp.status >= 300) {
      let message = `Export gagal (${resp.status})`;
      if (typeof resp.data === "string") {
        try {
          const j = JSON.parse(resp.data) as { message?: string };
          if (typeof j.message === "string") message = j.message;
        } catch {
          /* ignore */
        }
      }
      const err = new Error(message) as Error & { status?: number };
      err.status = resp.status;
      throw err;
    }

    const cd = getHeaderCaseInsensitive(resp.headers, "Content-Disposition");
    return {
      rawData: resp.data,
      contentDisposition: cd,
    };
  } catch (e) {
    handleCapacitorRequestError(e, url);
  }
}

async function runCapacitorHttp<T>(
  url: string,
  options: ApiRequestOptions
): Promise<T> {
  const headers = buildRequestHeaders(options);
  const method = options.method ?? "GET";

  let data: unknown = undefined;
  if (options.body != null && typeof options.body === "string") {
    try {
      data = JSON.parse(options.body);
    } catch {
      data = options.body;
    }
  }

  try {
    const resp = await CapacitorHttp.request({
      url,
      method,
      headers: headersToRecord(headers),
      ...(data !== undefined ? { data } : {}),
    });

    return parseCapacitorHttpResponse<T>(resp.status, resp.data, resp.headers);
  } catch (e) {
    handleCapacitorRequestError(e, url);
  }
}

export async function apiFetch<T = unknown>(
  path: string,
  options: ApiRequestOptions = {}
): Promise<T> {
  const url = buildApiUrl(path);

  if (Capacitor.getPlatform() === "web") {
    return runFetch<T>(url, options);
  }

  if (options.body instanceof FormData) {
    return runCapacitorHttpFormData<T>(url, options);
  }

  return runCapacitorHttp<T>(url, options);
}

/**
 * GET biner (Excel/PDF) dengan auth. Web: fetch + Blob; native: CapacitorHttp arraybuffer.
 */
export async function apiFetchBinary(
  path: string,
  options: ApiRequestOptions = {}
): Promise<{ blob: Blob; filename: string }> {
  const url = buildApiUrl(path);

  const isPdf = path.includes("/pdf");
  const defaultName = isPdf ? "Anggota_export.pdf" : "Anggota_export.xlsx";
  const mime = isPdf
    ? "application/pdf"
    : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

  if (Capacitor.getPlatform() === "web") {
    const headers = buildBinaryRequestHeaders(options);
    let response: Response;
    try {
      response = await fetch(url, {
        method: options.method ?? "GET",
        headers,
        credentials: options.credentials,
        mode: options.mode ?? "cors",
        signal: options.signal,
      });
    } catch (e) {
      const err = e as Error;
      if (err?.message === "Failed to fetch" || err?.name === "TypeError") {
        throwNetworkError(url);
      }
      throw e;
    }

    if (response.status === 401) {
      window.localStorage.removeItem("auth_token");
    }

    if (!response.ok) {
      const text = await response.text();
      let message = `Export gagal (${response.status})`;
      try {
        const j = JSON.parse(text) as { message?: string };
        if (typeof j.message === "string") message = j.message;
      } catch {
        /* ignore */
      }
      const err = new Error(message) as Error & { status?: number };
      err.status = response.status;
      throw err;
    }

    const blob = await response.blob();
    const cd = response.headers.get("Content-Disposition");
    const filename = parseFilenameFromContentDisposition(cd) ?? defaultName;
    return { blob, filename };
  }

  // Android/iOS stabilization: hindari transfer binary besar ke JS bridge.
  // Buka endpoint export langsung via browser eksternal dengan token query.
  const nativeToken =
    options.auth === true ? window.localStorage.getItem("auth_token") : null;
  const hasQuery = url.includes("?");
  const externalUrl =
    nativeToken && nativeToken.length > 0
      ? `${url}${hasQuery ? "&" : "?"}auth_token=${encodeURIComponent(nativeToken)}`
      : url;
  const nativeBlob = new Blob([], { type: mime });
  (
    nativeBlob as Blob & { __nativeExternalUrl?: string; __nativeFilename?: string }
  ).__nativeExternalUrl = externalUrl;
  (
    nativeBlob as Blob & { __nativeExternalUrl?: string; __nativeFilename?: string }
  ).__nativeFilename = defaultName;
  return { blob: nativeBlob, filename: defaultName };

}
