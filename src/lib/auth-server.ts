import "server-only";
import { convexBetterAuthNextJs } from "@convex-dev/better-auth/nextjs";
import { getSessionCookie } from "better-auth/cookies";
import { fetchQuery } from "convex/nextjs";
import { headers } from "next/headers";
import { api } from "../../convex/_generated/api";
import type { InitialAuth, InitialPortfolios } from "./initial-auth";

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const convexSiteUrl = process.env.NEXT_PUBLIC_CONVEX_SITE_URL;
const server =
  convexUrl && convexSiteUrl
    ? convexBetterAuthNextJs({
        convexUrl,
        convexSiteUrl,
        // Reuse the Convex JWT cookie Better Auth refreshes on every session
        // check; only fall back to a token round trip when it is missing or
        // expired. Convex still verifies every token it receives.
        jwtCache: { enabled: true, isAuthError: () => false },
      })
    : null;

function claims(token: string) {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"),
    ) as { sub?: unknown; sessionId?: unknown; exp?: unknown };
    return typeof payload.sub === "string" &&
      typeof payload.sessionId === "string" &&
      typeof payload.exp === "number"
      ? { sub: payload.sub, sessionId: payload.sessionId, exp: payload.exp }
      : null;
  } catch {
    return null;
  }
}

// The first page of the account's portfolios, so cards (and their market
// requests) can render at hydration. Convex verifies the token and the owner;
// rows carry the server-verified sessionAccountId the client filters on.
// Only a complete list is used; larger accounts wait for the live query.
async function firstPortfolioPage(
  token: string,
): Promise<InitialPortfolios | null> {
  try {
    const result = await fetchQuery(
      api.portfolios.list,
      { paginationOpts: { numItems: 100, cursor: null }, sessionKey: "ssr" },
      { token, url: convexUrl },
    );
    return result.isDone ? result.page : null;
  } catch {
    return null;
  }
}

/** Starting auth for app routes, or null for guests and on any failure. */
export async function getInitialAuth(): Promise<InitialAuth | null> {
  if (!server) return null;
  try {
    // Guests have no session cookie; skip the token round trip entirely.
    if (!getSessionCookie(new Headers(await headers()))) return null;
    const token = await server.getToken();
    const parsed = token ? claims(token) : null;
    if (!token || !parsed || parsed.exp * 1000 <= Date.now() + 30_000)
      return null;
    return {
      token,
      userId: parsed.sub,
      sessionId: parsed.sessionId,
      expiresAt: parsed.exp * 1000,
      // Not awaited: the page streams and hydrates immediately, and the rows
      // are used only if they arrive before the live Convex query.
      portfolios: firstPortfolioPage(token),
    };
  } catch {
    return null;
  }
}
