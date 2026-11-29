import { AppProviders } from "~/providers/app-providers";

// Public pages: static, auth resolves in the browser.
export default function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <AppProviders>{children}</AppProviders>;
}
