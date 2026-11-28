import type { ReactNode } from "react";
import { LandingSurface } from "~/components/landing-surface";
import type { InitialAuth } from "~/lib/initial-auth";
import { AuthProvider } from "./auth-provider";
import { DemoPortfoliosProvider } from "./demo-portfolios-provider";

export function AppProviders({
  children,
  initialAuth = null,
}: {
  children: ReactNode;
  initialAuth?: InitialAuth | null;
}) {
  return (
    <AuthProvider initialAuth={initialAuth}>
      <LandingSurface>
        <DemoPortfoliosProvider>{children}</DemoPortfoliosProvider>
      </LandingSurface>
    </AuthProvider>
  );
}
