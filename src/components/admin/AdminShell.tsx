"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/context/AuthContext";
import { adminApi, admissionsAdminApi } from "@/lib/services";
import { keys } from "@/lib/labs";
import { can } from "@/lib/roles";
import { adminSurface } from "@/lib/surfaces/admin";
import SurfaceGate from "@/components/surface/SurfaceGate";
import OrganizerShell from "@/components/hosted/admin/OrganizerShell";
import AdminSignIn from "./AdminSignIn";

// Everything under /admin. The menu lives in src/lib/surfaces/admin.ts and is filtered by
// permission; SurfaceGate handles sign-in and the no-access screens. This file only supplies the
// live counts shown on the menu.
export default function AdminShell({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const onEvents = /^\/admin\/events(\/|$)/.test(usePathname() ?? "");
  const stats = useQuery({ queryKey: keys.admin("stats"), queryFn: adminApi.stats, enabled: can(user, "analytics.read"), refetchInterval: 60_000 });
  const appStats = useQuery({ queryKey: keys.admin("applications-stats"), queryFn: () => admissionsAdminApi.stats(), enabled: can(user, "applications.review"), refetchInterval: 60_000 });

  // Event organizers are members who run one event. They get the Events pages and no other part of the console;
  // the API gives them only the events they were added to.
  if (user && !can(user, "staff.access") && onEvents) return <OrganizerShell>{children}</OrganizerShell>;

  const badges = { openReports: stats.data?.open_reports ?? 0, unclaimedApplications: appStats.data?.unclaimed ?? 0 };
  return (
    <SurfaceGate surface={adminSurface} signIn={<AdminSignIn />} badges={badges} quiet={onEvents}>
      {children}
    </SurfaceGate>
  );
}
