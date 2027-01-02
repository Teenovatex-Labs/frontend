import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Host from "@/components/games/Host";
import { findGame, GAMES } from "@/content/games";

export const dynamicParams = false;
export const generateStaticParams = () => GAMES.map((g) => ({ event: g.slug }));
export async function generateMetadata({ params }: { params: Promise<{ event: string }> }): Promise<Metadata> {
  const game = findGame((await params).event);
  return { title: `${game?.talk ?? "Games"}: host | TeenovateX Labs`, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ event: string }> }) {
  const game = findGame((await params).event);
  if (!game) notFound();
  return <Host game={game} />;
}
