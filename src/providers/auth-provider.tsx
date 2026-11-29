"use client";
import { ConvexReactClient } from "convex/react";
import { ConvexBetterAuthProvider } from "@convex-dev/better-auth/react";
import { authClient } from "~/lib/auth-client";
import { InitialAuthContext, type InitialAuth } from "~/lib/initial-auth";
import { AccountDeletionProvider } from "./account-deletion-provider";
import { DiscoveryProvider } from "./discovery-provider";
import type { ReactNode } from "react";

const url = process.env.NEXT_PUBLIC_CONVEX_URL;
const client = url ? new ConvexReactClient(url) : null;
export function AuthProvider({
  children,
  initialAuth = null,
}: {
  children: ReactNode;
  initialAuth?: InitialAuth | null;
}) {
  return client ? (
    <InitialAuthContext.Provider value={initialAuth}>
      <ConvexBetterAuthProvider
        client={client}
        authClient={authClient}
        initialToken={initialAuth?.token ?? null}
      >
        <AccountDeletionProvider>
          <DiscoveryProvider>{children}</DiscoveryProvider>
        </AccountDeletionProvider>
      </ConvexBetterAuthProvider>
    </InitialAuthContext.Provider>
  ) : (
    children
  );
}
