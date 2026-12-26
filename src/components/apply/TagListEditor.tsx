"use client";

import { useState, type KeyboardEvent } from "react";
import { XIcon } from "@animateicons/react/lucide/x-icon";

const MAX_ITEMS = 16;

/** Enter adds a list of tags; commas keep multiword phrases together. */
export default function TagListEditor({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState("");

  const add = () => {
    const entries = (draft.includes(",") ? draft.split(",") : draft.split(/\s+/))
      .map((entry) => entry.trim())
      .filter(Boolean);
    if (!entries.length) return;
    const next = [...value];
    for (const entry of entries) {
      if (next.length >= MAX_ITEMS) break;
      if (!next.some((item) => item.toLocaleLowerCase() === entry.toLocaleLowerCase())) next.push(entry);
    }
    if (next.length !== value.length) onChange(next);
    setDraft("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      add();
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-sm font-medium">{label}</label>
      <div className="flex flex-wrap gap-2 rounded-md border border-ink bg-cream p-2.5">
        {value.map((item) => (
          <span key={item} className="flex items-center gap-1 rounded-full border border-ink bg-white px-2.5 py-1 text-sm">
            {item}
            <button type="button" onClick={() => onChange(value.filter((v) => v !== item))} aria-label={`Remove ${item}`} className="text-muted hover:text-rose">
              <XIcon size={12} />
            </button>
          </span>
        ))}
        {value.length < MAX_ITEMS && (
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={handleKeyDown}
            onBlur={add}
            placeholder={placeholder}
            aria-label={label}
            aria-describedby={`${label.replace(/\W+/g, "-").toLowerCase()}-hint`}
            className="min-w-[120px] flex-1 bg-transparent px-1 py-1 text-sm outline-none"
          />
        )}
      </div>
      <p id={`${label.replace(/\W+/g, "-").toLowerCase()}-hint`} className="text-xs text-muted">
        Separate words with spaces, or use commas to keep phrases together. Press Enter to add them all (up to {MAX_ITEMS}).
      </p>
    </div>
  );
}
