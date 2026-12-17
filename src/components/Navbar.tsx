import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NestivaLogo } from './NestivaLogo';
import type { UserProfile } from '../types/nestiva';

interface NavbarProps {
  currentPath: string;
  currentUser: UserProfile | null;
  demoRoleLabel: string | null;
  onNavigate: (path: string) => void;
  onOpenPortal: () => void;
}

export function Navbar({
  currentPath,
  currentUser,
  demoRoleLabel,
  onNavigate,
  onOpenPortal,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const portalLabel = currentUser
    ? 'My Portal'
    : demoRoleLabel
      ? 'Portal'
      : 'Sign In';

  const go = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  const navLinkClass = (path: string) => {
    const active =
      path === '/'
        ? currentPath === '/'
        : currentPath === path || currentPath.startsWith(`${path}/`);
    return `transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer ${
      active ? 'text-[#B5CE4B] underline underline-offset-4' : 'hover:text-white'
    }`;
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#14281D]/94 backdrop-blur-md border-b border-white/10">
      <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
          className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#B5CE4B] rounded shrink-0"
          aria-label="NESTIVA Home"
        >
          <NestivaLogo tone="light" />
        </a>

        {/* Zone 2: Concise single-line Multi-Page Nav Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-white/85"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
            className={navLinkClass('/')}
          >
            Home
          </a>
          <a
            href="/buy"
            onClick={(e) => {
              e.preventDefault();
              go('/buy');
            }}
            className={navLinkClass('/buy')}
          >
            Buy Properties
          </a>
          <a
            href="/search"
            onClick={(e) => {
              e.preventDefault();
              go('/search');
            }}
            className={navLinkClass('/search')}
          >
            Advanced Search
          </a>
          <a
            href="/advisors"
            onClick={(e) => {
              e.preventDefault();
              go('/advisors');
            }}
            className={navLinkClass('/advisors')}
          >
            Advisors
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenPortal();
            }}
            className={navLinkClass('/dashboard')}
          >
            {portalLabel}
          </button>
        </nav>

        {/* Zone 3: 1 Primary CTA Button */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="/list-property"
            onClick={(e) => {
              e.preventDefault();
              go('/list-property');
            }}
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#B5CE4B] hover:bg-[#A3BE37] text-[#111E16] text-xs font-semibold tracking-tight transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            List Property
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-white hover:bg-white/10 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden bg-[#14281D] border-t border-white/10 px-6 py-4 space-y-2">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
            className="block py-2.5 text-sm font-medium text-white/90 hover:text-[#B5CE4B]"
          >
            Home
          </a>
          <a
            href="/buy"
            onClick={(e) => {
              e.preventDefault();
              go('/buy');
            }}
            className="block py-2.5 text-sm font-medium text-white/90 hover:text-[#B5CE4B]"
          >
            Buy Properties
          </a>
          <a
            href="/search"
            onClick={(e) => {
              e.preventDefault();
              go('/search');
            }}
            className="block py-2.5 text-sm font-medium text-white/90 hover:text-[#B5CE4B]"
          >
            Advanced Search
          </a>
          <a
            href="/advisors"
            onClick={(e) => {
              e.preventDefault();
              go('/advisors');
            }}
            className="block py-2.5 text-sm font-medium text-white/90 hover:text-[#B5CE4B]"
          >
            Advisors &amp; About
          </a>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenPortal();
            }}
            className="block w-full text-left py-2.5 text-sm font-medium text-[#B5CE4B]"
          >
            {portalLabel}
          </button>
          <a
            href="/list-property"
            onClick={(e) => {
              e.preventDefault();
              go('/list-property');
            }}
            className="block w-full text-center mt-2 px-4 py-2.5 rounded-lg bg-[#B5CE4B] text-[#111E16] text-sm font-semibold"
          >
            List Property
          </a>
        </div>
      )}
    </header>
  );
}
