import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

export const runtime = "nodejs";

// Create a soul-link pairing two mons (one from each player).
export async function POST(req: NextRequest) {
  const me = await getSessionUserId();
  if (!me) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const { monAId, monBId, sharedName } = await req.json().catch(() => ({}));
  if (!monAId || !monBId) {
    return NextResponse.json({ error: "monAId and monBId required" }, { status: 400 });
  }
  if (monAId === monBId) {
    return NextResponse.json({ error: "Cannot link a mon to itself" }, { status: 400 });
  }

  const [a, b] = await Promise.all([
    prisma.mon.findUnique({ where: { id: monAId } }),
    prisma.mon.findUnique({ where: { id: monBId } }),
  ]);
  if (!a || !b) return NextResponse.json({ error: "Mon not found" }, { status: 404 });
  if (a.userId === b.userId) {
    return NextResponse.json(
      { error: "A link must join one mon from each player" },
      { status: 400 },
    );
  }

  const link = await prisma.soulLink.create({
    data: {
      monAId,
      monBId,
      sharedName: String(sharedName ?? "").slice(0, 60) || "Linked pair",
    },
  });

  return NextResponse.json({ ok: true, link });
}
