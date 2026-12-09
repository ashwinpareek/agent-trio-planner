import Link from "next/link";
import { AGENTS } from "@/lib/types";
import { AgentShape } from "./AgentShape";

export function Header() {
  return (
    <header className="container site-header">
      <Link href="/" className="brand" aria-label="Agent Trio home">
        <span className="brand-shapes" aria-hidden="true">
          {AGENTS.map((id) => (
            <AgentShape key={id} agent={id} size={14} />
          ))}
        </span>
        Agent Trio
      </Link>
      <nav aria-label="Primary">
        <a href="#planner" className="pill">
          Plan an event
        </a>
        <a href="https://github.com/ashwinpareek/agent-trio-planner" className="pill" rel="noopener noreferrer" target="_blank">
          Source
        </a>
      </nav>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="container site-footer">
      <p>
        Built by Ashwin Pareek for PromptWars × Syntax Squad · Gemini · Firebase · Next.js. Plans are AI suggestions; confirm prices
        and bookings with vendors.
      </p>
    </footer>
  );
}
