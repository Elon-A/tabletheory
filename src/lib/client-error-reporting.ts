/** Lightweight client error hook — replace with Sentry/etc. if you add one later. */
export function reportClientError(error: unknown, context: Record<string, unknown> = {}) {
  if (typeof window === "undefined") return;
  console.error("[client-error]", error, {
    route: window.location.pathname,
    ...context,
  });
}
