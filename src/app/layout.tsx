import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ApexTrader | Premium Virtual Crypto Trading Platform",
  description: "Learn, analyze, and trade top cryptocurrencies (BTC, ETH, SOL) with a $10,000 demo account. Featuring real-time charts, limit orders, risk controls, and professional-grade performance analytics.",
  keywords: ["crypto trading simulator", "virtual trading", "bitcoin demo account", "crypto chart widget", "paper trading platform"],
  authors: [{ name: "ApexTrader Team" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} data-theme="dark">
      <body id="app-root-body">
        {children}
      </body>
    </html>
  );
}
