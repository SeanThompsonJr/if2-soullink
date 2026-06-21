import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type IncomingMon = {
  slot: number;
  isFused?: boolean;
  headId: number;
  bodyId?: number | null;
  variant?: string | null;
  nickname: string;
  level?: number;
  status?: string; // alive | fainted
};

type SyncBody = {
  token?: string;
  party?: IncomingMon[];
};

function clean(m: IncomingMon) {
  const isFused = Boolean(m.isFused && m.bodyId != null);
  return {
    slot: Number(m.slot),
    isFused,
    headId: Number(m.headId),
    bodyId: isFused ? Number(m.bodyId) : null,
    variant: m.variant ? String(m.variant) : null,
    nickname: String(m.nickname ?? "").slice(0, 60) || "—",
    level: Number.isFinite(Number(m.level)) ? Number(m.level) : 1,
    status: m.status === "fainted" ? "fainted" : "alive",
  };
}

export async function POST(req: NextRequest) {
  let body: SyncBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const token = body.token?.trim();
  if (!token) return NextResponse.json({ error: "Missing token" }, { status: 401 });

  const user = await prisma.user.findUnique({ where: { pushToken: token } });
  if (!user) return NextResponse.json({ error: "Invalid token" }, { status: 401 });

  if (!Array.isArray(body.party)) {
    return NextResponse.json({ error: "Missing party array" }, { status: 400 });
  }

  const incoming = body.party
    .filter((m) => m && m.headId != null)
    .map(clean)
    .slice(0, 6);

  // Existing mons for this user. We reuse rows so SoulLinks stay attached
  // across syncs (reorders, swap-outs, level-ups) instead of being orphaned.
  const existing = await prisma.mon.findMany({ where: { userId: user.id } });
  const used = new Set<string>();

  function findMatch(inc: ReturnType<typeof clean>): string | null {
    const avail = existing.filter((e) => !used.has(e.id));
    // 1) exact identity: same fusion + same nickname
    let hit = avail.find(
      (e) =>
        e.headId === inc.headId &&
        e.bodyId === inc.bodyId &&
        e.nickname === inc.nickname,
    );
    // 2) same fusion (nickname may have been changed in-game)
    if (!hit) hit = avail.find((e) => e.headId === inc.headId && e.bodyId === inc.bodyId);
    // 3) same slot among currently-active mons (nickname + species both changed)
    if (!hit) hit = avail.find((e) => e.slot === inc.slot && e.status !== "boxed");
    return hit?.id ?? null;
  }

  const ops: Promise<unknown>[] = [];

  for (const inc of incoming) {
    const matchId = findMatch(inc);
    if (matchId) {
      used.add(matchId);
      ops.push(
        prisma.mon.update({
          where: { id: matchId },
          data: {
            slot: inc.slot,
            isFused: inc.isFused,
            headId: inc.headId,
            bodyId: inc.bodyId,
            variant: inc.variant,
            nickname: inc.nickname,
            level: inc.level,
            status: inc.status,
          },
        }),
      );
    } else {
      ops.push(
        prisma.mon.create({
          data: { userId: user.id, ...inc },
        }),
      );
    }
  }

  // Active mons not seen this sync → mark boxed (keep the row so links survive).
  for (const e of existing) {
    if (!used.has(e.id) && e.status !== "boxed") {
      ops.push(
        prisma.mon.update({
          where: { id: e.id },
          data: { status: "boxed", slot: -1 },
        }),
      );
    }
  }

  await prisma.$transaction(ops as never);

  return NextResponse.json({ ok: true, synced: incoming.length, user: user.displayName });
}
