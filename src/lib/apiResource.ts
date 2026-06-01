/**
 * Normalisasi response Laravel JsonResource: { data: { ... } } → payload flat.
 * Tidak meng-unwrap jika `data` berupa array (pagination).
 */
export function unwrapApiResource<T>(input: unknown): T {
  if (input !== null && typeof input === "object" && "data" in input) {
    const wrapped = (input as { data: unknown }).data;
    if (
      wrapped !== null &&
      typeof wrapped === "object" &&
      !Array.isArray(wrapped)
    ) {
      return wrapped as T;
    }
  }
  return input as T;
}

/** ID sementara untuk React key / state; tidak menggantikan primary key server. */
export function toSafeClientId(
  parts: Array<string | null | undefined>
): string {
  for (const p of parts) {
    const s = p != null ? String(p).trim() : "";
    if (s) return s;
  }
  return `tmp-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

/** Pesan error dari apiFetch / Laravel validation / akses (403). */
export function formatApiErrorMessage(e: unknown): string {
  const err = e as {
    message?: string;
    status?: number;
    body?: {
      message?: string;
      errors?: Record<string, string[] | string>;
    };
  };
  const errors = err?.body?.errors;
  if (errors && typeof errors === "object") {
    const firstKey = Object.keys(errors)[0];
    if (firstKey) {
      const val = errors[firstKey];
      if (Array.isArray(val) && val[0]) return String(val[0]);
      if (typeof val === "string" && val) return val;
    }
  }
  if (err?.body?.message && typeof err.body.message === "string") {
    return err.body.message;
  }
  if (err?.status === 403) {
    return "Anda tidak memiliki akses ke data ini.";
  }
  if (err?.message) return err.message;
  return "Terjadi kesalahan. Silakan coba lagi.";
}
