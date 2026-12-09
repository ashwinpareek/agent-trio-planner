import Link from "next/link";
import { Logo } from "./Logo";

export function Header({ live = true }: { live?: boolean }) {
  return (
    <header className="topbar">
      <div className="container topbar-inner">
        <Link href="/" className="brand" aria-label="Occasio home">
          <Logo />
        </Link>
        <div className="topbar-right">
          <Link href="/#how" className="link-btn">
            How it works
          </Link>
          <Link href="/plan" className="link-btn link-cta">
            Plan an event
          </Link>
          <span className="status-pill">
            <span className="status-dot" aria-hidden="true" />
            {live ? "3 agents online" : "Agents"}
          </span>
          <a
            href="https://github.com/ashwinpareek/agent-trio-planner"
            className="link-btn"
            rel="noopener noreferrer"
            target="_blank"
          >
            Source
          </a>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="container site-footer">
      <span className="logo-small">
        <Logo />
      </span>
      <p>
        Event plans by three AI agents · Gemini · Firebase · Next.js. Plans are suggestions; confirm prices and bookings
        with vendors.
      </p>
    </footer>
  );
}
