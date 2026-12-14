"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  LogOut,
  Loader2,
  Settings,
  LayoutDashboard,
  Menu,
  X,
} from "lucide-react";

import { signOut } from "@/lib/auth/auth-client";
import { Button } from "@/components/ui/button";

interface DashboardHeaderProps {
  userName: string;
}

export function DashboardHeader({ userName }: DashboardHeaderProps) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    setIsLoggingOut(true);
    setError("");

    try {
      const { error: logoutError } = await signOut();

      if (logoutError) {
        setError("Unable to sign out. Please try again.");
        setIsLoggingOut(false);
        return;
      }

      router.replace("/sign-in");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
      setIsLoggingOut(false);
    }
  };

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Link
          href="/dashboard"
          className="text-xl font-bold tracking-tight"
          onClick={closeMenu}
        >
          Relevant
        </Link>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-4 md:flex">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
          >
            <LayoutDashboard className="size-4" />
            Dashboard
          </Link>

          <span className="text-sm text-muted-foreground">{userName}</span>

          <Link
            href="/dashboard/settings"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium hover:bg-accent"
          >
            <Settings className="size-4" />
            Settings
          </Link>

          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            disabled={isLoggingOut}
          >
            {isLoggingOut ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <LogOut className="size-4" />
            )}
            {isLoggingOut ? "Signing out..." : "Sign out"}
          </Button>
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-label={
            isMenuOpen ? "Close dashboard menu" : "Open dashboard menu"
          }
          aria-expanded={isMenuOpen}
          aria-controls="mobile-dashboard-navigation"
          className="inline-flex size-9 items-center justify-center rounded-md hover:bg-accent md:hidden"
        >
          {isMenuOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {/* Mobile navigation */}
      {isMenuOpen && (
        <div
          id="mobile-dashboard-navigation"
          className="border-t bg-background p-4 md:hidden"
        >
          <div className="mb-3 px-3 py-2">
            <p className="text-sm font-medium">{userName}</p>
            <p className="text-xs text-muted-foreground">Your workspace</p>
          </div>

          <div className="flex flex-col gap-1">
            <Link
              href="/dashboard"
              onClick={closeMenu}
              className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-accent"
            >
              <LayoutDashboard className="size-4" />
              Dashboard
            </Link>

            <Link
              href="/dashboard/settings"
              onClick={closeMenu}
              className="flex items-center gap-3 rounded-md px-3 py-3 text-sm hover:bg-accent"
            >
              <Settings className="size-4" />
              Settings
            </Link>

            <div className="my-2 border-t" />

            <Button
              variant="outline"
              size="sm"
              className="w-full justify-center"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <LogOut className="size-4" />
              )}
              {isLoggingOut ? "Signing out..." : "Sign out"}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <p className="px-6 pb-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </header>
  );
}
