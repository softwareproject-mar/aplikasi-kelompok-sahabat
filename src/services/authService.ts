import { apiFetch } from "../lib/apiClient";
import { getDeviceId } from "./deviceService";

// Mirror from Flutter's ApiConfig endpoints
const endpoints = {
  requestOtp: "/auth/request-otp",
  register: "/auth/register",
  login: "/auth/login",
  logout: "/auth/logout",
  me: "/auth/me",
  forgotPassword: "/auth/forgot-password",
  verifyResetOtp: "/auth/verify-reset-otp",
  resetPassword: "/auth/reset-password",
} as const;

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token?: string;
  user?: {
    name?: string;
    email?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export async function login(payload: LoginPayload): Promise<LoginResponse> {
  const email = String(payload.email ?? "").trim();
  const password = String(payload.password ?? "");
  const deviceId = await getDeviceId();
  const result = await apiFetch<LoginResponse>(endpoints.login, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
    },
    body: JSON.stringify({ email, password, device_id: deviceId }),
  });

  return result;
}

export async function logout(): Promise<void> {
  await apiFetch(endpoints.logout, {
    method: "POST",
    auth: true,
  });
}

export async function me<TUser = any>(): Promise<TUser> {
  return apiFetch<TUser>(endpoints.me, {
    method: "GET",
    auth: true,
  });
}

export async function requestOtp(payload: any) {
  return apiFetch(endpoints.requestOtp, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function register(payload: any) {
  const deviceId = await getDeviceId();
  return apiFetch(endpoints.register, {
    method: "POST",
    body: JSON.stringify({
      ...payload,
      device_id: deviceId,
    }),
  });
}

export async function forgotPassword(payload: any) {
  return apiFetch(endpoints.forgotPassword, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function verifyResetOtp(payload: any) {
  return apiFetch(endpoints.verifyResetOtp, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function resetPassword(payload: any) {
  return apiFetch(endpoints.resetPassword, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

