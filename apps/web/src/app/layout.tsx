import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppStateProvider } from "@/components/providers/app-state-provider";
import { ThomuMotionProvider } from "@/components/providers/motion-provider";
import { AppShell } from "@/components/layout/app-shell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const appUrl = (
  process.env.NEXT_PUBLIC_APP_URL || "https://lifeos-ebon-delta.vercel.app"
).replace(/\/$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "THOMU Life OS — Personal, Financial & Business Operating System",
    template: "%s | THOMU Life OS",
  },
  description:
    "Unified AI-powered Personal & Business Operating System connecting daily planning, exact-decimal INR finance, NKT Business OS, Second Brain, and interactive 3D universes.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    url: appUrl,
    siteName: "THOMU Life OS",
    title: "THOMU Life OS — One Ecosystem. One Control Center.",
    description:
      "Personal Life OS, AI CFO (INR), NKT Business OS, Second Brain, and 3D Spatial Universe.",
  },
  twitter: {
    card: "summary_large_image",
    title: "THOMU Life OS",
    description: "YOUR LIFE. YOUR SYSTEM. YOUR FUTURE.",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "THOMU Life OS",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0D0F12",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-bg-primary font-sans text-text-primary antialiased">
        <ThomuMotionProvider>
          <AppStateProvider>
            <AppShell>{children}</AppShell>
          </AppStateProvider>
        </ThomuMotionProvider>
      </body>
    </html>
  );
}
