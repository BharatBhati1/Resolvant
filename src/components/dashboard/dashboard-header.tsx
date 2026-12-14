"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2, Settings } from "lucide-react";
import Link from "next/link";

import { signOut } from "@/lib/auth/auth-client";
import { Button } from "@/components/ui/button";

interface DashboardHeaderProps {
  userName: string;
}

export function DashboardHeader({ userName }: DashboardHeaderProps) {
  const router = useRouter();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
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

  return (
    <header className="border-b">
      <div className="flex h-16 items-center justify-between px-6">
        <span className="text-xl font-bold">Relevant</span>

        <div className="flex items-center gap-4">
          <span className="text-sm text-muted-foreground">{userName}</span>

          <Link
            href="/dashboard/settings"
            className="inline-flex h-8 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            <Settings className="size-4" />
            <span>Settings</span>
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

            <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
          </Button>
        </div>
      </div>

      {error && (
        <p className="px-6 pb-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
    </header>
  );
}
