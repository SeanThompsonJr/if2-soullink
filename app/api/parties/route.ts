import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";
import { dexUrl, spriteCandidates } from "@/lib/sprites";

export const runtime = "nodejs";

export async function GET() {
  const me = await getSessionUserId();

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "asc" },
    include: {
      mons: { orderBy: [{ status: "asc" }, { slot: "asc" }] },
    },
  });

  const links = await prisma.soulLink.findMany({ orderBy: { createdAt: "asc" } });

  const players = users.map((u) => ({
    id: u.id,
    displayName: u.displayName,
    isMe: u.id === me,
    mons: u.mons.map((m) => {
      const ids = {
        isFused: m.isFused,
        headId: m.headId,
        bodyId: m.bodyId,
        variant: m.variant,
      };
      return {
        id: m.id,
        slot: m.slot,
        isFused: m.isFused,
        headId: m.headId,
        bodyId: m.bodyId,
        variant: m.variant,
        nickname: m.nickname,
        level: m.level,
        status: m.status,
        sprites: spriteCandidates(ids),
        dexUrl: dexUrl(ids),
      };
    }),
  }));

  return NextResponse.json({ me, players, links });
}
