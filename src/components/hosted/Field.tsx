import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

// Sign-up-sheet fields: a label and a ruled line instead of a box. Used on the event site and in Admin > Events.
const line = "w-full border-0 border-b border-ink/40 bg-transparent px-0 py-2 text-[17px] outline-none transition-colors placeholder:text-muted/60 hover:border-ink focus:border-rose focus:shadow-[0_1px_0_var(--rose)]";

export function LineField({ label, hint, className = "", ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode }) {
  return (
    <label className={`block text-sm font-medium ${className}`}>
      {label}
      <input {...props} className={`${line} font-normal`} />
      {hint && <span className="mt-1.5 block text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function LineArea({ label, className = "", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className={`block text-sm font-medium ${className}`}>
      {label}
      <textarea rows={4} {...props} className={`${line} resize-y font-normal leading-relaxed`} />
    </label>
  );
}

export function LineSelect({ label, value, onChange, options, required, className = "" }: { label: string; required?: boolean; value: string; onChange: (v: string) => void; options: { value: string; label: string }[]; className?: string }) {
  return (
    <label className={`block text-sm font-medium ${className}`}>
      {label}
      <select value={value} required={required} onChange={(e) => onChange(e.target.value)} className={`${line} font-normal`}>
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

export function Check({ checked, onChange, required, id, children }: { id?: string; checked: boolean; required?: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 text-[15px] leading-snug">
      <input id={id} type="checkbox" required={required} checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-ink" />
      <span className="min-w-0">{children}</span>
    </label>
  );
}
