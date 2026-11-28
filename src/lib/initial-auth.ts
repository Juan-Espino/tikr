"use client";
import { createContext, useContext } from "react";
import type { FunctionReturnType } from "convex/server";
import { authClient } from "~/lib/auth-client";
import type { api } from "../../convex/_generated/api";

// Server-verified starting auth for app routes. It lets the Convex client and
// the portfolio providers start at hydration instead of waiting for the
// browser's /get-session and /convex/token round trips. The live Better Auth
// session replaces it as soon as it loads; a signed-out result wins.
export type InitialAuth = {
  token: string;
  userId: string;
  sessionId: string;
  expiresAt: number;
  /**
   * Streams the complete first page of the account's portfolios (null to wait
   * for the live query). Never awaited on the server, so it cannot delay the page.
   */
  portfolios: Promise<InitialPortfolios | null>;
};
export type InitialPortfolios = FunctionReturnType<
  typeof api.portfolios.list
>["page"];
export const InitialAuthContext = createContext<InitialAuth | null>(null);

export type ActiveSession = {
  user: { id: string };
  session: { id: string; expiresAt: Date | string | number };
};

/** The live session, or the server-provided one while the live one is pending. */
export function useActiveSession() {
  const session = authClient.useSession();
  const initial = useContext(InitialAuthContext);
  const fallback: ActiveSession | null =
    session.isPending && !session.data && initial
      ? {
          user: { id: initial.userId },
          session: { id: initial.sessionId, expiresAt: initial.expiresAt },
        }
      : null;
  return { session, fallback };
}

/** Request scope for market caches; stable across session hydration. */
export function useSessionScope() {
  const { session, fallback } = useActiveSession();
  return session.data?.session.id ?? fallback?.session.id ?? "guest";
}
