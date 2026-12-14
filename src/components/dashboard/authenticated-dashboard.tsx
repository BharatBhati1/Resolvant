"use client";

import { createContext, useContext, type ReactNode } from "react";

export interface DashboardUser {
  name: string;
  email: string;
}

const DashboardUserContext = createContext<DashboardUser | null>(null);

export function DashboardUserProvider({
  user,
  children,
}: {
  user: DashboardUser;
  children: ReactNode;
}) {
  return (
    <DashboardUserContext.Provider value={user}>
      {children}
    </DashboardUserContext.Provider>
  );
}

export function useDashboardUser() {
  const user = useContext(DashboardUserContext);

  if (!user) {
    throw new Error(
      "useDashboardUser must be used within DashboardUserProvider.",
    );
  }

  return user;
}
