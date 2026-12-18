'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  CheckSquare,
  ChevronDown,
  FlaskConical,
  HelpCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { ThemeToggle } from '@/components/ThemeToggle';

export function Navbar() {
  const pathname = usePathname();
  const [toolsOpen, setToolsOpen] = useState(false);

  const primaryLinks = [
    { label: 'Concepts', href: '/security/authviz/concepts', icon: BookOpen },
    { label: 'Lab', href: '/security/authviz/lab', icon: FlaskConical },
    { label: 'Problems', href: '/security/authviz/problems', icon: CheckSquare },
  ];

  const toolsLinks = [
    { label: 'Security Flashcards', href: '/security/authviz/flashcards', icon: HelpCircle },
    { label: 'RFC Cheat Sheet', href: '/security/authviz/cheatsheet', icon: Bookmark },
  ];

  const isToolsActive = toolsLinks.some(
    (t) => pathname === t.href || pathname?.startsWith(t.href + '/')
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/80 bg-background/95 backdrop-blur-md transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Hub backlink & Logo */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-4">
          <Link
            href="/topics"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border/80 text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CSCosmos</span>
          </Link>

          <Link href="/security/authviz" aria-label="AuthCosmos Identity & Authentication Architecture" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-emerald-700 text-white font-mono font-extrabold flex items-center justify-center text-sm shadow-xs group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="hidden sm:flex flex-col">
              <span className="font-extrabold text-sm tracking-tight text-foreground flex items-center gap-1">
                AuthCosmos <Sparkles className="w-3 h-3 text-emerald-500" />
              </span>
              <span className="text-[10px] font-mono text-muted-foreground -mt-0.5">
                Identity &amp; Authentication Architecture
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Nav links (Concepts, Lab, Problems) */}
        <nav className="flex items-center gap-1" aria-label="Primary">
          {primaryLinks.map((item) => {
            const Icon = item.icon;
            // Match exact href or sub-routes (e.g. /security/authviz/concepts/..., /security/authviz/lab, /security/authviz/*-lab)
            const isActive =
              pathname === item.href ||
              (item.href === '/security/authviz/concepts' && pathname?.startsWith('/security/authviz/concepts')) ||
              (item.href === '/security/authviz/lab' &&
                (pathname?.startsWith('/security/authviz/lab') || pathname?.endsWith('-lab'))) ||
              (item.href === '/security/authviz/problems' && pathname?.startsWith('/security/authviz/problems'));

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            );
          })}

          {/* Tools Dropdown */}
          <div className="relative">
            <button
              type="button"
              aria-label="Tools"
              aria-expanded={toolsOpen}
              onClick={() => setToolsOpen((prev) => !prev)}
              onBlur={() => setTimeout(() => setToolsOpen(false), 200)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                isToolsActive
                  ? 'bg-emerald-700/15 text-emerald-800 dark:text-emerald-400 border border-emerald-500/30'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
              }`}
            >
              <span className="hidden sm:inline">Tools</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {toolsOpen && (
              <div className="absolute right-0 mt-2 w-52 p-2 rounded-2xl bg-card border border-border shadow-lg space-y-1 z-50 animate-in fade-in slide-in-from-top-1">
                {toolsLinks.map((tool) => {
                  const Icon = tool.icon;
                  const isActive = pathname === tool.href;
                  return (
                    <Link
                      key={tool.href}
                      href={tool.href}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition ${
                        isActive
                          ? 'bg-emerald-700 text-white'
                          : 'text-foreground hover:bg-muted/60'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{tool.label}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </nav>

        {/* Right: Theme Toggle */}
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
