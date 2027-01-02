import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Quiz from "@/components/games/Quiz";
import { findGame, GAMES } from "@/content/games";
import { gamePictures } from "@/lib/gamePictures";

export const dynamicParams = false;
export const generateStaticParams = () => GAMES.map((g) => ({ event: g.slug }));
export async function generateMetadata({ params }: { params: Promise<{ event: string }> }): Promise<Metadata> {
  const game = findGame((await params).event);
  return { title: `${game?.talk ?? "Games"} | TeenovateX Labs` };
}

export default async function Page({ params }: { params: Promise<{ event: string }> }) {
  const game = findGame((await params).event);
  if (!game) notFound();
  return <Quiz game={game} pictures={gamePictures(game)} />;
}
