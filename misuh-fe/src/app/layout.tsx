import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { AppShell } from "@/components/AppShell";

export const metadata: Metadata = {
  // Home (and the sign-in gate on it) is "MISUH!"; every other page is "<page> • MISUH!".
  title: { default: "MISUH!", template: "%s • MISUH!" },
  applicationName: "MISUH!",
  appleWebApp: { title: "MISUH!", statusBarStyle: "black-translucent" },
  description: "Let your thoughts out, without worrying what others think.",
  robots: { index: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#101010" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <AppShell>{children}</AppShell>
        </StoreProvider>
      </body>
    </html>
  );
}
