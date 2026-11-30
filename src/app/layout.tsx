import type { Metadata } from "next";
import { Fraunces, Inter, Geist_Mono } from "next/font/google";
import "./globals.css";

const serifFont = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
  display: "swap",
});

const sansFont = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
});

const monoFont = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
});

import { AuthProvider } from "@/context/AuthContext";

export const metadata: Metadata = {
  title: "AgriConnect — Premium B2B Agricultural Marketplace",
  description: "A secure and transparent digital marketplace for local farmers and commercial buyers. Bridging quality, price discovery, and local commerce.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${serifFont.variable} ${sansFont.variable} ${monoFont.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-organic-canvas text-[#1C1A16] selection:bg-[#C9962C]/20 selection:text-[#C9962C]">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
