import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "Trial Simulation - AI-Powered Courtroom Training",
  description: "Sharpen your cross-examination skills with AI-powered witness simulation powered by Google Gemini 2.5 Flash",
  keywords: ["trial simulation", "cross-examination", "legal training", "AI courtroom", "witness simulation"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans`}>{children}</body>
    </html>
  );
}
