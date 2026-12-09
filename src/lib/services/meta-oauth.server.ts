import { assertAllowedAppOrigin } from "../security.server";
import { getSettingsMap } from "./settings.server";
import { buildOAuthState, parseOAuthState } from "./oauth-state.server";
import {
  ensureCustomerAccountColumns,
  upsertCustomerFromMeta,
} from "./customer-account.server";
import type { CustomerAuthUser } from "../customer-auth.server";

const FB_VERSION = "v21.0";
const FB_AUTH = `https://www.facebook.com/${FB_VERSION}/dialog/oauth`;
const FB_TOKEN = `https://graph.facebook.com/${FB_VERSION}/oauth/access_token`;
const FB_ME = `https://graph.facebook.com/${FB_VERSION}/me`;

const IG_AUTH = "https://api.instagram.com/oauth/authorize";
const IG_TOKEN = "https://api.instagram.com/oauth/access_token";
const IG_ME = `https://graph.instagram.com/${FB_VERSION}/me`;

export type MetaOAuthSecrets = {
  appId: string;
  appSecret: string;
  facebookEnabled: boolean;
  instagramEnabled: boolean;
};

export function facebookCallbackUrl(origin: string) {
  return `${origin.replace(/\/$/, "")}/auth/facebook/callback`;
}

export function instagramCallbackUrl(origin: string) {
  return `${origin.replace(/\/$/, "")}/auth/instagram/callback`;
}

export async function getMetaOAuthSecrets(): Promise<MetaOAuthSecrets> {
  const map = await getSettingsMap();
  const appId = (map.facebook_app_id ?? "").trim();
  const appSecret = (map.facebook_app_secret ?? "").trim();
  const hasCreds = Boolean(appId && appSecret);
  return {
    appId,
    appSecret,
    facebookEnabled: map.facebook_auth_enabled === "1" && hasCreds,
    instagramEnabled: map.instagram_auth_enabled === "1" && hasCreds,
  };
}

export async function buildFacebookAuthUrl(origin: string, returnTo = "/account") {
  const secrets = await getMetaOAuthSecrets();
  if (!secrets.facebookEnabled) {
    throw new Error("Facebook sign-in is not enabled. Ask the kitchen team to configure it.");
  }
  const safeOrigin = assertAllowedAppOrigin(origin, "Facebook sign-in");
  const state = buildOAuthState(returnTo);
  const params = new URLSearchParams({
    client_id: secrets.appId,
    redirect_uri: facebookCallbackUrl(safeOrigin),
    state,
    response_type: "code",
    scope: "email,public_profile",
  });
  return { url: `${FB_AUTH}?${params.toString()}`, state };
}

export async function buildInstagramAuthUrl(origin: string, returnTo = "/account") {
  const secrets = await getMetaOAuthSecrets();
  if (!secrets.instagramEnabled) {
    throw new Error("Instagram sign-in is not enabled. Ask the kitchen team to configure it.");
  }
  const safeOrigin = assertAllowedAppOrigin(origin, "Instagram sign-in");
  const state = buildOAuthState(returnTo);
  const params = new URLSearchParams({
    client_id: secrets.appId,
    redirect_uri: instagramCallbackUrl(safeOrigin),
    state,
    response_type: "code",
    scope: "instagram_business_basic",
  });
  return { url: `${IG_AUTH}?${params.toString()}`, state };
}

export async function completeFacebookOAuth(input: {
  code: string;
  state: string;
  origin: string;
}): Promise<{ user: CustomerAuthUser; returnTo: string }> {
  const parsed = parseOAuthState(input.state);
  if (!parsed) throw new Error("Facebook sign-in expired. Please try again.");

  const secrets = await getMetaOAuthSecrets();
  if (!secrets.facebookEnabled) throw new Error("Facebook sign-in is not enabled.");
  const safeOrigin = assertAllowedAppOrigin(input.origin, "Facebook sign-in");

  const tokenUrl = new URL(FB_TOKEN);
  tokenUrl.searchParams.set("client_id", secrets.appId);
  tokenUrl.searchParams.set("client_secret", secrets.appSecret);
  tokenUrl.searchParams.set("redirect_uri", facebookCallbackUrl(safeOrigin));
  tokenUrl.searchParams.set("code", input.code);

  const tokenRes = await fetch(tokenUrl.toString());
  if (!tokenRes.ok) {
    const text = await tokenRes.text().catch(() => "");
    console.error("Facebook token exchange failed", tokenRes.status, text);
    throw new Error(
      "Could not complete Facebook sign-in. Check App ID/secret, redirect URI, and email permission.",
    );
  }
  const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: { message?: string } };
  if (!tokenJson.access_token) {
    throw new Error(tokenJson.error?.message || "Facebook did not return an access token.");
  }

  const meUrl = new URL(FB_ME);
  meUrl.searchParams.set("fields", "id,name,email");
  meUrl.searchParams.set("access_token", tokenJson.access_token);
  const profileRes = await fetch(meUrl.toString());
  if (!profileRes.ok) throw new Error("Could not load your Facebook profile.");
  const profile = (await profileRes.json()) as {
    id?: string;
    name?: string;
    email?: string;
  };

  if (!profile.id) throw new Error("Facebook profile was incomplete.");

  await ensureCustomerAccountColumns();
  const user = await upsertCustomerFromMeta({
    provider: "facebook",
    providerId: profile.id,
    email: profile.email?.trim().toLowerCase() || null,
    name: profile.name?.trim() || profile.email?.split("@")[0] || "Guest",
  });

  return { user, returnTo: parsed.returnTo };
}

export async function completeInstagramOAuth(input: {
  code: string;
  state: string;
  origin: string;
}): Promise<{ user: CustomerAuthUser; returnTo: string }> {
  const parsed = parseOAuthState(input.state);
  if (!parsed) throw new Error("Instagram sign-in expired. Please try again.");

  const secrets = await getMetaOAuthSecrets();
  if (!secrets.instagramEnabled) throw new Error("Instagram sign-in is not enabled.");
  const safeOrigin = assertAllowedAppOrigin(input.origin, "Instagram sign-in");

  const tokenRes = await fetch(IG_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: secrets.appId,
      client_secret: secrets.appSecret,
      grant_type: "authorization_code",
      redirect_uri: instagramCallbackUrl(safeOrigin),
      code: input.code,
    }),
  });
  if (!tokenRes.ok) {
    const text = await tokenRes.text().catch(() => "");
    console.error("Instagram token exchange failed", tokenRes.status, text);
    throw new Error(
      "Could not complete Instagram sign-in. Check App ID/secret, redirect URI, and Instagram API product.",
    );
  }
  const tokenJson = (await tokenRes.json()) as {
    access_token?: string;
    user_id?: number | string;
    error_message?: string;
  };
  if (!tokenJson.access_token) {
    throw new Error(tokenJson.error_message || "Instagram did not return an access token.");
  }

  const meUrl = new URL(IG_ME);
  meUrl.searchParams.set("fields", "user_id,username,name");
  meUrl.searchParams.set("access_token", tokenJson.access_token);
  const profileRes = await fetch(meUrl.toString());
  if (!profileRes.ok) throw new Error("Could not load your Instagram profile.");
  const profile = (await profileRes.json()) as {
    user_id?: string | number;
    username?: string;
    name?: string;
  };

  const igId = String(profile.user_id ?? tokenJson.user_id ?? "");
  if (!igId) throw new Error("Instagram profile was incomplete.");

  await ensureCustomerAccountColumns();
  const user = await upsertCustomerFromMeta({
    provider: "instagram",
    providerId: igId,
    email: null,
    name:
      profile.name?.trim() ||
      (profile.username ? `@${profile.username}` : "") ||
      "Guest",
  });

  return { user, returnTo: parsed.returnTo };
}
