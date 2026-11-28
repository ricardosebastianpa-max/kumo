"use client";
import { useRouter } from "next/navigation";
import { Timeline, type TlRow } from "@/app/app/calendar/timeline";
export function RoadTimeline(p: { rows: TlRow[]; from: string; months: number; today: string }) {
  const router = useRouter();
  return <Timeline {...p} onOpen={(id) => router.push(`/app/calendar?e=${id}`)} onlyList toggleHref="/app/calendar?view=timeline" />;
}
