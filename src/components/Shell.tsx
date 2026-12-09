import Link from "next/link";
import { AGENT_META } from "./agentMeta";

export function Header() {
  return (
    <header className="container site-header">
      <Link href="/" className="brand" style={{ color: "inherit", textDecoration: "none" }} aria-label="Agent Trio home">
        <span className="brand-dots" aria-hidden="true">
          {Object.values(AGENT_META).map((m) => (
            <span key={m.name} style={{ background: m.color }} />
          ))}
        </span>
        Agent Trio
      </Link>
      <span className="pill">Gemini · Firebase · Next.js</span>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="container site-footer">
      Built by Ashwin Pareek for PromptWars × Syntax Squad. Plans are AI-generated suggestions; confirm prices and bookings with vendors.
    </footer>
  );
}
