import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { finishGoogleLogin } from "@/lib/api/backend.functions";

export const Route = createFileRoute("/auth/google/callback")({
  validateSearch: (search: Record<string, unknown>) => ({
    code: typeof search.code === "string" ? search.code : "",
    state: typeof search.state === "string" ? search.state : "",
    error: typeof search.error === "string" ? search.error : "",
  }),
  component: GoogleCallbackPage,
});

function GoogleCallbackPage() {
  const search = Route.useSearch();
  const [message, setMessage] = useState("Completing Google sign-in…");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const fail = (msg: string) => {
      setMessage(msg);
      window.location.replace(`/account?oauthError=${encodeURIComponent(msg)}`);
    };

    const run = async () => {
      if (search.error) {
        fail(
          search.error === "access_denied"
            ? "Google sign-in was cancelled."
            : search.error,
        );
        return;
      }
      if (!search.code || !search.state) {
        fail("Google sign-in did not complete.");
        return;
      }

      try {
        const result = await finishGoogleLogin({
          data: {
            code: search.code,
            state: search.state,
            origin: window.location.origin,
          },
        });
        const returnTo =
          result.returnTo?.startsWith("/") && !result.returnTo.startsWith("//")
            ? result.returnTo
            : "/account";
        window.location.replace(returnTo);
      } catch (err) {
        fail(err instanceof Error ? err.message : "Google sign-in failed.");
      }
    };

    void run();
  }, [search.code, search.error, search.state]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-6">
      <p className="text-sm text-muted-foreground text-center max-w-sm">{message}</p>
    </div>
  );
}
