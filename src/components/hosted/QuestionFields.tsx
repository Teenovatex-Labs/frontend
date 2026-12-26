import type { EventQuestion } from "@/lib/services";
import { Check, LineArea, LineField, LineSelect } from "./Field";

// The organizer's own questions, as the guest sees them. Shared by registration, invitations and the admin preview.
export default function QuestionFields({ questions, answers, onAnswer }: { questions: EventQuestion[]; answers: Record<string, string>; onAnswer: (id: string, value: string) => void }) {
  return (
    <>
      {questions.map((q) => {
        const label = `${q.label || "Your question"}${q.required ? "" : " (optional)"}`;
        const value = answers[q.id] ?? "";
        const common = { label, value, required: q.required, onChange: (e: { target: { value: string } }) => onAnswer(q.id, e.target.value) };
        const hint = q.hint && <span className="mt-1.5 block text-xs text-muted">{q.hint}</span>;
        const options = (q.options ?? []).filter((o) => o.trim());
        if (q.type === "long") return <div key={q.id}><LineArea {...common} rows={3} maxLength={2000} />{hint}</div>;
        if (q.type === "select") return <div key={q.id}><LineSelect label={label} value={value} required={q.required} onChange={(v) => onAnswer(q.id, v)} options={[{ value: "", label: "Choose one" }, ...options.map((o) => ({ value: o, label: o }))]} />{hint}</div>;
        if (q.type === "checkbox") return <div key={q.id}><Check checked={value === "true"} required={q.required} onChange={(v) => onAnswer(q.id, v ? "true" : "")}>{label}{hint}</Check></div>;
        if (q.type === "multi") {
          const picked = value.split("\n").filter(Boolean);
          return (
            <fieldset key={q.id}>
              <legend className="text-sm font-medium">{label}</legend>{hint}
              <div className="mt-3 space-y-3">{options.map((o) => <Check key={o} checked={picked.includes(o)} onChange={(v) => onAnswer(q.id, options.filter((x) => (x === o ? v : picked.includes(x))).join("\n"))}>{o}</Check>)}</div>
            </fieldset>
          );
        }
        return <LineField key={q.id} {...common} hint={q.hint} maxLength={1000} {...(q.type === "phone" && { type: "tel", autoComplete: "tel" })} {...(q.type === "link" && { inputMode: "url" as const, placeholder: "github.com/you" })} />;
      })}
    </>
  );
}

/** An answer as plain text, for lists and exports. */
export const answerText = (q: EventQuestion, a: string | undefined) => (!a ? "" : q.type === "checkbox" ? "Yes" : q.type === "multi" ? a.split("\n").join(", ") : a);
