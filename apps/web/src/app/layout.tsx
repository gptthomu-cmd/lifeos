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

export const metadata: Metadata = {
  title: "THOMU Life OS",
  description: "YOUR LIFE. YOUR SYSTEM. YOUR FUTURE.",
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
