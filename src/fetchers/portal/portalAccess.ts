// ─── Portal Service Access ──────────────────────────────────
// portal-service answers only the holder of its API secret (its
// ApiSecretMiddleware; owner, 2026-11-16, asked whether
// api.portal.rod.dev should require the admin sign-in: "Yes").
// tools-service is one of its two holders, for the infrastructure
// and web analytics tools: every call carries the secret, read from
// CONFIG at each request, and a tool without it is not configured
// rather than refused by the service.

import { AUTH_HEADERS } from "@rodrigo-barraza/utilities-library/taxonomy";
import CONFIG from "../../config.ts";

/** Whether portal-service can be called: its URL and its API secret. */
export function isPortalReachable(): boolean {
  return Boolean(CONFIG.PORTAL_SERVICE_URL && CONFIG.PORTAL_SERVICE_API_SECRET);
}

/** portal-service's base URL; throws (at call time) naming what is missing. */
export function portalBaseUrl(): string {
  const baseUrl = CONFIG.PORTAL_SERVICE_URL;
  if (!baseUrl) throw new Error("PORTAL_SERVICE_URL is not configured");
  if (!CONFIG.PORTAL_SERVICE_API_SECRET) {
    throw new Error("PORTAL_SERVICE_API_SECRET is not configured");
  }
  return baseUrl;
}

/** The headers every call to portal-service carries, read at each request. */
export function portalHeaders(): Record<string, string> {
  return {
    Accept: "application/json",
    [AUTH_HEADERS.apiSecret]: CONFIG.PORTAL_SERVICE_API_SECRET ?? "",
  };
}
