"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { hostedAdminApi, type EventDoc } from "@/lib/services";
import { keys } from "@/lib/labs";
import Skeleton from "@/components/ui/Skeleton";
import { Empty, useAct, useEvent } from "@/components/hosted/admin/shared";

export default function DocumentsPage() {
  const { event: e } = useEvent();
  const router = useRouter();
  const act = useAct();
  const q = useQuery({ queryKey: keys.hosted("manage", e.id, "documents"), queryFn: () => hostedAdminApi.documents(e.id) });
  const add = (file: File) => act.mutate({ run: () => hostedAdminApi.addDocument(e.id, file) }, { onSuccess: (d) => router.push(`/admin/events/${e.id}/documents/${(d as EventDoc).id}`) });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="max-w-[460px] text-muted">Upload a PDF, mark where to sign, and send it. For anyone under 18 it goes to their parent.</p>
        <label className={`btn btn-sm cursor-pointer focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-4 focus-within:outline-rose ${act.isPending ? "pointer-events-none opacity-60" : ""}`}>{act.isPending ? "Uploading…" : "Upload PDF"}<input type="file" accept="application/pdf" className="sr-only" onChange={(x) => { const f = x.target.files?.[0]; if (f) add(f); x.target.value = ""; }} /></label>
      </div>
      <div className="mt-8">
        {q.isPending ? <Skeleton className="h-32 w-full" /> : !q.data?.documents.length ? <Empty>{q.isError ? "The documents didn't load." : "Nothing to sign yet."}</Empty> : (
          <ul className="border-t border-line">{q.data.documents.map((d) => (
            <li key={d.id} className="border-b border-line"><Link href={`/admin/events/${e.id}/documents/${d.id}`} className="flex items-center justify-between gap-6 py-5 hover:text-rose"><span><span className="text-lg font-medium">{d.title}</span><span className="block text-sm text-muted">{d.required ? "Must be signed to get in" : "Optional"}</span></span><span className="shrink-0 text-sm">{d.sent_at ? `${d.signed} of ${d.total} signed` : "Not sent"}</span></Link></li>
          ))}</ul>
        )}
      </div>
    </>
  );
}
