import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const inter = Geist({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Trio · AI Event Planner",
  description:
    "Three AI agents (Mastermind, Workhorse and Devil's Advocate) plan your event: a checked schedule, budget split and checklist.",
};

export const viewport: Viewport = { themeColor: "#eef0f4", width: "device-width", initialScale: 1 };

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
