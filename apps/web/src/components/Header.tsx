"use client";
import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Layers, ArrowUpRight, Github, Menu, X } from "lucide-react";
import { repo } from "@/lib/site";

const pages = [
  ["/", "Fee calculator"],
  ["/amazon-2027", "Amazon 2027"],
  ["/sources", "Fee sources"],
  ["/developers", "Developers"],
];
export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <header className="siteHeader">
      <div className="wrap flex items-center justify-between gap-4">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <span>
            <Layers size={22} strokeWidth={2.4} />
          </span>
          OpenFeeLedger
        </Link>
        <nav id="navigation" aria-label="Main" className={open ? "navOpen" : ""}>
          {pages.map(([url, name]) => (
            <Link
              key={url}
              href={url}
              aria-current={path === url ? "page" : undefined}
              onClick={() => setOpen(false)}
            >
              {name}
              {url === "/amazon-2027" && <span className="new">NEW</span>}
            </Link>
          ))}
        </nav>
        <a className="github" href={repo} target="_blank" rel="noreferrer">
          <Github size={17} /> GitHub <ArrowUpRight size={14} />
        </a>
        <button
          className="toggle"
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
