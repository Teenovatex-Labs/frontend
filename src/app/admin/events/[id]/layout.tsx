import type { ReactNode } from "react";
import EventFrame from "@/components/hosted/admin/EventFrame";

export default async function ManageEventLayout({ children, params }: { children: ReactNode; params: Promise<{ id: string }> }) {
  return <EventFrame id={(await params).id}>{children}</EventFrame>;
}
