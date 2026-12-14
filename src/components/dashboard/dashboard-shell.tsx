"use client";

import { useState, type ReactNode } from "react";
import { Menu } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DashboardSidebar } from "@/components/dashboard/dashboard-sidebar";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";

interface DashboardShellProps {
  userName: string;
  children: ReactNode;
}

export function DashboardShell({ userName, children }: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <DashboardHeader userName={userName} />

      <div className="flex min-h-[calc(100vh-4rem)]">
        <DashboardSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <div className="min-w-0 flex-1">
          <div className="flex h-12 items-center border-b px-4 md:hidden">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
            >
              <Menu className="size-5" />
            </Button>

            <span className="ml-2 text-sm font-medium">Navigation</span>
          </div>

          <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
