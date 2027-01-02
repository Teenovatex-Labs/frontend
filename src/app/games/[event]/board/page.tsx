import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Board from "@/components/games/Board";
import { findGame, GAMES } from "@/content/games";

export const dynamicParams = false;
export const generateStaticParams = () => GAMES.map((g) => ({ event: g.slug }));
export async function generateMetadata({ params }: { params: Promise<{ event: string }> }): Promise<Metadata> {
  const game = findGame((await params).event);
  return { title: `${game?.talk ?? "Games"}: big screen | TeenovateX Labs`, robots: { index: false } };
}

export default async function Page({ params }: { params: Promise<{ event: string }> }) {
  const game = findGame((await params).event);
  if (!game) notFound();
  return <Board game={game} />;
}
