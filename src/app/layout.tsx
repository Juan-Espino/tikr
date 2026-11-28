import "~/styles/globals.css";
import { Toaster } from "~/components/ui/sonner";

import { Analytics } from "@vercel/analytics/next";
import { type Metadata } from "next";
import { Manrope } from "next/font/google";

export const metadata: Metadata = {
  title: "Tikr",
  description:
    "Build hypothetical portfolios with an explicitly labeled local sample-data demo.",
  icons: {
    icon: [{ url: "/favicon.ico?v=2", type: "image/x-icon" }],
    apple: "/brand/tikr-icon.png",
  },
};

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope-sans",
});

// Providers live in the (site) and (app) group layouts so public pages stay
// static while app routes can start with server-verified auth.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${manrope.variable}`}>
      <body>
        {children}
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
