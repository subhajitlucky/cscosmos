'use client';

import { useEffect, useState } from 'react';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Cloud,
  Github,
  GraduationCap,
  LayoutDashboard,
  Library,
  Menu,
  Moon,
  Sun,
  Terminal as LabIcon,
  X,
} from 'lucide-react';
import { useTheme } from '@/context/useTheme';
import { Link } from '@/components/visualizers/shared/RouterShim';
import { cn } from '@/lib/utils';

const BASE = '/devops/cloudcosmos';

const navigation = [
  { name: 'Dashboard', href: '/', match: ['', '/'], icon: LayoutDashboard },
  { name: 'Learning Path', href: '/learn', match: ['/learn'], icon: GraduationCap },
  { name: 'Architecture Library', href: '/concepts', match: ['/concepts'], icon: Library },
  { name: 'Cloud Lab', href: '/lab', match: ['/lab', '/playground'], icon: LabIcon },
] as const;

function isActive(pathname: string | null, item: (typeof navigation)[number]) {
  if (!pathname) return false;
  const relative = pathname.startsWith(BASE)
    ? pathname.slice(BASE.length) || '/'
    : pathname;
  if (item.href === '/') return relative === '/' || relative === '';
  return item.match.some(
    (prefix) => relative === prefix || relative.startsWith(`${prefix}/`),
  );
}

export function Layout({ children }: { children: React.ReactNode }) {
  const { resolvedTheme, setTheme } = useTheme();
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const isDark = resolvedTheme === 'dark';

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  return (
    <div className="cloudcosmos-root flex min-h-screen flex-col bg-background text-foreground transition-colors duration-300">
      {/* Background Decor */}
      <div
        className="blueprint-grid pointer-events-none fixed inset-0 z-0"
        aria-hidden="true"
      />

      <header
        className={cn(
          'cc-header relative z-30 w-full border-b transition-all duration-300',
          scrolled
            ? 'border-border bg-background/85 shadow-sm backdrop-blur-md'
            : 'border-transparent bg-background/40 backdrop-blur-sm',
        )}
      >
        <nav
          className="container mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6"
          aria-label="CloudCosmos navigation"
        >
          <div className="flex min-w-0 items-center gap-5 lg:gap-8">
            <Link to="/" className="group flex shrink-0 items-center gap-2">
              <span className="rounded-lg bg-primary/10 p-1.5 transition-colors group-hover:bg-primary/20">
                <Cloud className="h-5 w-5 text-primary" aria-hidden="true" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="text-lg font-bold tracking-tight">CloudCosmos</span>
                <span className="hidden font-mono text-[8px] font-bold uppercase tracking-[0.2em] text-muted-foreground sm:block">
                  Control Plane
                </span>
              </span>
            </Link>

            <div className="hidden items-center gap-0.5 md:flex">
              {navigation.map((item) => {
                const active = isActive(pathname, item);
                return (
                  <Link
                    key={item.name}
                    to={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-sm font-medium transition-all lg:px-4',
                      active
                        ? 'bg-primary/10 text-primary'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {item.name}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-accent"
              aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
            >
              {isDark ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <NextLink
              href="https://github.com/subhajitlucky/cscosmos#readme"
              target="_blank"
              rel="noreferrer"
              aria-label="CloudCosmos documentation on GitHub"
              className="hidden text-muted-foreground transition-colors hover:text-foreground sm:block"
            >
              <Github className="h-5 w-5" aria-hidden="true" />
            </NextLink>

            <button
              type="button"
              className="rounded-lg p-2 transition-colors hover:bg-accent md:hidden"
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="cloudcosmos-mobile-nav"
            >
              {isMobileMenuOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              id="cloudcosmos-mobile-nav"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="absolute inset-x-0 top-full z-40 overflow-hidden border-b border-border bg-background/95 backdrop-blur-xl md:hidden"
            >
              <nav className="flex flex-col gap-1 p-4" aria-label="CloudCosmos mobile">
                {navigation.map((item) => {
                  const active = isActive(pathname, item);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.name}
                      to={item.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        active
                          ? 'bg-primary/10 text-primary'
                          : 'text-muted-foreground hover:bg-muted/60 hover:text-foreground',
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main id="cloud-content" className="relative z-10 flex-1 pt-4">
        {children}
      </main>

      <footer className="relative z-10 border-t border-border bg-background">
        <div className="container mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
            <div className="flex flex-col items-center gap-3 md:items-start">
              <div className="flex items-center gap-2 text-lg font-bold tracking-tight">
                <span className="rounded-lg bg-primary/10 p-1.5 text-primary">
                  <Cloud className="h-4 w-4" aria-hidden="true" />
                </span>
                CloudCosmos
              </div>
              <p className="max-w-xs text-center text-sm leading-relaxed text-muted-foreground md:text-left">
                A visual-first control plane for mastering cloud architecture.
              </p>
            </div>

            <div className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm font-semibold">
              <Link to="/learn" className="text-muted-foreground transition-colors hover:text-primary">
                Learning Path
              </Link>
              <Link to="/concepts" className="text-muted-foreground transition-colors hover:text-primary">
                Library
              </Link>
              <Link to="/lab" className="text-muted-foreground transition-colors hover:text-primary">
                Cloud Lab
              </Link>
              <NextLink href="/topics" className="text-muted-foreground transition-colors hover:text-primary">
                CSCosmos Topics
              </NextLink>
            </div>
          </div>
          <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-border pt-6 text-xs text-muted-foreground sm:flex-row">
            <span>© 2026 CloudCosmos · Built on CSCosmos</span>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em]">
              29 primitives · 6 chapters · 1 live lab
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
