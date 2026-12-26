"use client";

import { useEffect, useState } from "react";

export const COVER_TYPES = "image/jpeg,image/png,image/webp";

export default function CoverPicker({ current, file, onPick, className = "" }: { current?: string | null; file?: File | null; onPick: (f: File) => void; className?: string }) {
  const [preview, setPreview] = useState<string | null>(null);
  useEffect(() => {
    if (!file) return setPreview(null);
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const src = preview ?? current;
  return (
    <label className={`group relative block aspect-[2/1] cursor-pointer overflow-hidden border border-ink bg-white focus-within:outline focus-within:outline-[3px] focus-within:outline-offset-4 focus-within:outline-rose ${className}`}>
      <input type="file" accept={COVER_TYPES} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) onPick(f); e.target.value = ""; }} />
      {src ? <img src={src} alt="Cover" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center p-4 text-center text-sm"><span><span className="font-semibold underline underline-offset-4">Add a cover</span><span className="mt-1 block text-muted">A wide banner, 1600 by 800 is ideal, up to 5 MB</span></span></span>}
      {src && <span className="absolute inset-x-0 bottom-0 bg-ink px-3 py-2 text-center text-xs font-medium text-cream transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 md:opacity-0">Change cover</span>}
    </label>
  );
}
