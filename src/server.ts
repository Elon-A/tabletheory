import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { handleMobileApi } from "./lib/api/mobile-api.server";
import { handleSeoFiles } from "./lib/seo-files.server";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!body.includes('"unhandled":true') || !body.includes('"message":"HTTPError"')) {
    return response;
  }

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

let backgroundJobsStarted = false;

function startBackgroundJobs() {
  if (backgroundJobsStarted) return;
  backgroundJobsStarted = true;
  // Weekly meal plans → orders (idempotent; every 30 min on the long-running Node server)
  void import("./lib/services/operations.server")
    .then((m) => m.startMealPlanScheduler())
    .catch((err) => console.error("[jobs] could not start meal plan scheduler", err));
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    startBackgroundJobs();
    try {
      const seo = handleSeoFiles(request);
      if (seo) return seo;

      const api = await handleMobileApi(request);
      if (api) return api;

      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      return await normalizeCatastrophicSsrResponse(response);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
