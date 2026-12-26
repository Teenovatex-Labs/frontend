// The front page of the event site.
export default function EventsHome() {
  return (
    <main className="wrap flex flex-1 flex-col pb-16 pt-[clamp(48px,12vh,140px)]">
      <div className="grid items-end gap-8 md:grid-cols-[1.4fr_1fr]">
        <h1 className="text-[clamp(56px,11vw,148px)] leading-[.95]">
          Come
          <br />
          <span className="highlight font-serif font-medium italic">hang out.</span>
        </h1>
        <p className="max-w-[360px] text-muted md:pb-4">Lab nights, workshops and meetups from TeenovateX Labs.</p>
      </div>
      <p className="mt-[clamp(48px,10vh,112px)] border-t border-ink pt-6 font-serif text-2xl italic">Nothing on the calendar just yet.</p>
    </main>
  );
}
