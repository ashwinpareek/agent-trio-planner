import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk", display: "swap" });

export const metadata: Metadata = {
  title: "Agent Trio · AI Event Planner",
  description:
    "Three AI agents (Mastermind, Workhorse and Devil's Advocate) plan your event: a checked schedule, budget split and checklist.",
};

export const viewport: Viewport = { themeColor: "#0c0b10", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
      <body>
        <a href="#main" className="skip-link">
          Skip to planner
        </a>
        {children}
      </body>
    </html>
  );
}
