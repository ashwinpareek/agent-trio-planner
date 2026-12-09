import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import "./globals.css";

const inter = Inter_Tight({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Agent Trio · AI Event Planner",
  description:
    "Three AI agents (Mastermind, Workhorse and Devil's Advocate) plan your event: a checked schedule, budget split and checklist.",
};

export const viewport: Viewport = { themeColor: "#1e1e1e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <a href="#main" className="skip-link">
          Skip to planner
        </a>
        {children}
      </body>
    </html>
  );
}
