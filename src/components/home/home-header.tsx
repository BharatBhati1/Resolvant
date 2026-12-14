"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Menu, X } from "lucide-react";

export function HomeHeader() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
      <nav className="relative flex h-16 items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="text-xl font-bold tracking-tight"
          onClick={closeMenu}
        >
          Relevant
        </Link>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-8 md:flex">
          <Link
            href="/#features"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            Features
          </Link>
          <Link
            href="/#how-it-works"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            How it works
          </Link>
          <Link
            href="/#about"
            className="text-sm text-muted-foreground hover:text-foreground"
          >
            About
          </Link>
        </div>

        <div className="hidden items-center gap-2 md:flex">
          <Link
            href="/sign-in"
            className="inline-flex h-9 items-center justify-center rounded-md px-3 text-sm font-medium hover:bg-accent"
          >
            Sign in
          </Link>

          <Link
            href="/sign-up"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90"
          >
            Get started
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-label={
            isMenuOpen ? "Close navigation menu" : "Open navigation menu"
          }
          aria-expanded={isMenuOpen}
          aria-controls="mobile-home-navigation"
          className="inline-flex size-9 items-center justify-center rounded-md hover:bg-accent md:hidden"
        >
          {isMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>

        {/* Mobile navigation */}
        {isMenuOpen && (
          <div
            id="mobile-home-navigation"
            className="absolute inset-x-0 top-16 border-b bg-background p-4 shadow-lg md:hidden"
          >
            <div className="flex flex-col gap-1">
              <Link
                href="/#features"
                onClick={closeMenu}
                className="rounded-md px-3 py-3 text-sm hover:bg-accent"
              >
                Features
              </Link>

              <Link
                href="/#how-it-works"
                onClick={closeMenu}
                className="rounded-md px-3 py-3 text-sm hover:bg-accent"
              >
                How it works
              </Link>

              <Link
                href="/#about"
                onClick={closeMenu}
                className="rounded-md px-3 py-3 text-sm hover:bg-accent"
              >
                About
              </Link>

              <div className="my-2 border-t" />

              <Link
                href="/sign-in"
                onClick={closeMenu}
                className="rounded-md px-3 py-3 text-sm hover:bg-accent"
              >
                Sign in
              </Link>

              <Link
                href="/sign-up"
                onClick={closeMenu}
                className="flex items-center justify-center gap-2 rounded-md bg-primary px-3 py-3 text-sm font-medium text-primary-foreground"
              >
                Get started
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
