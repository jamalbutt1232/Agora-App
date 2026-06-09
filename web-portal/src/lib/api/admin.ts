/**
 * Admin API — migrated from AgoraWeb-master (Argon React admin portal).
 * Existing backend routes under /admin/* (adminCore + adminAuth blueprints).
 */
import { apiFormPost } from "./client";
import type { AdminLoginResponse } from "@/types/admin";

export async function adminLogin(email: string, password: string) {
  return apiFormPost<AdminLoginResponse>("/admin/login", {
    body: { email, pass: password },
    loginRequest: true,
  });
}

/** Legacy: user count header stat — GET /admin/getUserCount */
export async function fetchAdminUserCount(token: string) {
  return apiFormPost<unknown>("/admin/getUserCount", { token, body: {} });
}

/** Legacy: public figures list — POST /admin/getPublicFigures */
export async function fetchAdminPublicFigures(token: string) {
  return apiFormPost<unknown[]>("/admin/getPublicFigures", { token, body: {} });
}

// Milestone 4 — TODO: wire when backend implements politician application endpoints
// export async function fetchPoliticianApplications(token: string, filters) { ... }
