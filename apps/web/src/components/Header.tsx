"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Github,
  Menu,
  X,
  Calculator,
  ChartNoAxesCombined,
  BookOpen,
  SquareTerminal,
  Grip,
  Newspaper,
  Layers,
  Check,
  ScrollText,
} from "lucide-react";
import { repo } from "@/lib/site";
import BrandGlyph from "./BrandGlyph";

const pages = [
  { url: "/", label: "Fee calculator", icon: Calculator },
  { url: "/amazon-2027", label: "Amazon 2027", icon: ChartNoAxesCombined },
  { url: "/guides", label: "Guides", icon: Layers },
  { url: "/sources", label: "Fee sources", icon: BookOpen },
  { url: "/changelog", label: "Changelog", icon: ScrollText },
  { url: "/developers", label: "Developers", icon: SquareTerminal },
];

export default function Header() {
  const path = usePathname();
  const [menu, setMenu] = useState<"nav" | "apps" | null>(null);
  const header = useRef<HTMLElement>(null);
  const appsButton = useRef<HTMLButtonElement>(null);
  const navButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!menu) return;
    function outside(e: Event) {
      if (!header.current?.contains(e.target as Node)) setMenu(null);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMenu(null);
        const trigger = menu === "nav" ? navButton : appsButton;
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);
  const close = () => setMenu(null);
  return (
    <header className="siteHeader" ref={header}>
      <div className="wrap mast">
        <Link href="/" className="brand" onClick={close} aria-label="OpenFeeLedger home">
          <BrandGlyph />
          <div>
            OpenFee<span>Ledger</span>
          </div>
        </Link>
        <button
          ref={navButton}
          className="toggle"
          aria-label={menu === "nav" ? "Close navigation" : "Open navigation"}
          aria-expanded={menu === "nav"}
          aria-controls="navigation"
          onClick={() => setMenu(menu === "nav" ? null : "nav")}
        >
          {menu === "nav" ? <X /> : <Menu />}
        </button>
        <nav id="navigation" aria-label="Main" className={menu === "nav" ? "navOpen" : ""}>
          {pages.map(({ url, label, icon: Icon }) => (
            <Link href={url} key={url} aria-current={path === url ? "page" : undefined} onClick={close}>
              <Icon size={17} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="navTools">
          <a
            className="github"
            aria-label="GitHub repository"
            href={repo}
            target="_blank"
            rel="noreferrer"
            onClick={close}
          >
            <Github size={17} />
            <span>GitHub</span>
            <ArrowUpRight size={14} />
          </a>
          <button
            className="launcher"
            ref={appsButton}
            aria-label="Open Commerce Intelligence"
            title="Open Commerce Intelligence"
            aria-expanded={menu === "apps"}
            aria-controls={menu === "apps" ? "appLinks" : undefined}
            onClick={() => setMenu(menu === "apps" ? null : "apps")}
          >
            <Grip size={22} />
          </button>
          {menu === "apps" && (
            <div id="appLinks" className="switcher panel">
              <h2>Open Commerce Intelligence</h2>
              <Link href="/" onClick={close}>
                <BrandGlyph size={32} />
                <div>
                  OpenFeeLedger<small>Fees and contribution margins</small>
                </div>
                <Check size={16} />
              </Link>
              <a
                href="https://marketplacebeta.com/intelligence"
                onClick={close}
                target="_blank"
                rel="noreferrer"
              >
                <Newspaper />
                <div>
                  MarketplaceBeta<small>Marketplace research and news</small>
                </div>
                <ArrowUpRight size={16} />
              </a>
              <a
                href="https://marketplacebeta.com/open-intelligence"
                onClick={close}
                target="_blank"
                rel="noreferrer"
              >
                <Layers />
                About Open Intelligence
                <ArrowUpRight size={16} />
              </a>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
