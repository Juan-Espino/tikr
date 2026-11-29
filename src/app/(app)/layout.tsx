import { getInitialAuth } from "~/lib/auth-server";
import { AppProviders } from "~/providers/app-providers";

// App pages: start with server-verified auth so private portfolios and their
// market requests do not wait on browser session and token round trips.
export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <AppProviders initialAuth={await getInitialAuth()}>{children}</AppProviders>
  );
}
