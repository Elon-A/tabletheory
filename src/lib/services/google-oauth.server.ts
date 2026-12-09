import { assertAllowedAppOrigin } from "../security.server";
import { getSettingsMap } from "./settings.server";
import { buildOAuthState, parseOAuthState } from "./oauth-state.server";
import {
  ensureCustomerAccountColumns,
  upsertCustomerFromGoogle,
} from "./customer-account.server";
import type { CustomerAuthUser } from "../customer-auth.server";

const GOOGLE_AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const GOOGLE_TOKEN = "https://oauth2.googleapis.com/token";
const GOOGLE_USERINFO = "https://www.googleapis.com/oauth2/v3/userinfo";

export type GoogleOAuthSecrets = {
  enabled: boolean;
  clientId: string;
  clientSecret: string;
};

export function googleCallbackUrl(origin: string) {
  return `${origin.replace(/\/$/, "")}/auth/google/callback`;
}

export async function getGoogleOAuthSecrets(): Promise<GoogleOAuthSecrets> {
  const map = await getSettingsMap();
  const clientId = (map.google_client_id ?? "").trim();
  const clientSecret = (map.google_client_secret ?? "").trim();
  const enabled = map.google_auth_enabled === "1" && Boolean(clientId && clientSecret);
  return { enabled, clientId, clientSecret };
}

export async function buildGoogleAuthUrl(origin: string, returnTo = "/account") {
  const secrets = await getGoogleOAuthSecrets();
  if (!secrets.enabled) {
    throw new Error("Google sign-in is not enabled. Ask the kitchen team to configure it.");
  }
  const safeOrigin = assertAllowedAppOrigin(origin, "Google sign-in");
  const state = buildOAuthState(returnTo);
  const params = new URLSearchParams({
    client_id: secrets.clientId,
    redirect_uri: googleCallbackUrl(safeOrigin),
    response_type: "code",
    scope: "openid email profile",
    access_type: "online",
    prompt: "select_account",
    state,
  });
  return { url: `${GOOGLE_AUTH}?${params.toString()}`, state };
}

export async function completeGoogleOAuth(input: {
  code: string;
  state: string;
  origin: string;
}): Promise<{ user: CustomerAuthUser; returnTo: string }> {
  const parsed = parseOAuthState(input.state);
  if (!parsed) throw new Error("Google sign-in expired. Please try again.");

  const secrets = await getGoogleOAuthSecrets();
  if (!secrets.enabled) throw new Error("Google sign-in is not enabled.");
  const safeOrigin = assertAllowedAppOrigin(input.origin, "Google sign-in");

  const tokenRes = await fetch(GOOGLE_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: input.code,
      client_id: secrets.clientId,
      client_secret: secrets.clientSecret,
      redirect_uri: googleCallbackUrl(safeOrigin),
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) {
    const text = await tokenRes.text().catch(() => "");
    console.error("Google token exchange failed", tokenRes.status, text);
    throw new Error("Could not complete Google sign-in. Check Client ID/secret and redirect URI.");
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) throw new Error("Google did not return an access token.");

  const profileRes = await fetch(GOOGLE_USERINFO, {
    headers: { Authorization: `Bearer ${tokenJson.access_token}` },
  });
  if (!profileRes.ok) throw new Error("Could not load your Google profile.");
  const profile = (await profileRes.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean | string;
    name?: string;
  };

  if (!profile.sub) throw new Error("Google profile was incomplete.");
  if (!profile.email) throw new Error("Your Google account needs a public email address.");
  const verified =
    profile.email_verified === true || profile.email_verified === "true";
  if (!verified) throw new Error("Please verify your Google email, then try again.");

  await ensureCustomerAccountColumns();
  const user = await upsertCustomerFromGoogle({
    googleId: profile.sub,
    email: profile.email,
    name: profile.name?.trim() || profile.email.split("@")[0] || "Guest",
  });

  return { user, returnTo: parsed.returnTo };
}
