import { apiFetch } from "../lib/apiClient";

const basePath = "/activity-logs";

export interface ActivityLogDto {
  id: number;
  user_id: number;
  user_name: string | null;
  resource_type: string | null;
  resource_id: string | null;
  action_type: string;
  description: string | null;
  status: string;
  error_message: string | null;
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

interface PaginatedResponse<T> {
  data: T[];
  meta?: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export async function getActivityLogs(params?: {
  page?: number;
  per_page?: number;
  search?: string;
  status?: string;
  action_type?: string;
  date_from?: string;
  date_to?: string;
}): Promise<PaginatedResponse<ActivityLogDto>> {
  const searchParams = new URLSearchParams();
  if (params?.page) searchParams.set("page", String(params.page));
  if (params?.per_page) searchParams.set("per_page", String(params.per_page));
  if (params?.search?.trim()) searchParams.set("search", params.search.trim());
  if (params?.status) searchParams.set("status", params.status);
  if (params?.action_type) searchParams.set("action_type", params.action_type);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);

  const path =
    searchParams.toString().length > 0
      ? `${basePath}?${searchParams.toString()}`
      : basePath;

  return apiFetch<PaginatedResponse<ActivityLogDto>>(path, {
    method: "GET",
    auth: true,
  });
}

