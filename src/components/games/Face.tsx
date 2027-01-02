const FACES = ["bg-yellow", "bg-pink", "bg-lavender", "bg-mint", "bg-blush"];
const faceOf = (name: string) => FACES[[...name].reduce((n, c) => n + c.charCodeAt(0), 0) % FACES.length];

/** Each player is the TeenovateX face on their own colour. */
export default function Face({ name, size }: { name: string; size: string }) {
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full border border-ink ${faceOf(name)}`} style={{ width: size, height: size }} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/logo-black.svg" alt="" className="h-[58%] w-auto" />
    </span>
  );
}
