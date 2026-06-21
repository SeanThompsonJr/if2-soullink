import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSessionUserId } from "@/lib/auth";

export const runtime = "nodejs";

type Ctx = { params: Promise<{ id: string }> };

// Reassign endpoints / rename / mark dead-or-alive.
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const me = await getSessionUserId();
  if (!me) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const data: Record<string, unknown> = {};
  if (typeof body.sharedName === "string") {
    data.sharedName = body.sharedName.slice(0, 60) || "Linked pair";
  }
  if (body.status === "alive" || body.status === "dead") {
    data.status = body.status;
  }
  // Reassign either side to a different mon.
  if (body.monAId) data.monAId = String(body.monAId);
  if (body.monBId) data.monBId = String(body.monBId);

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
  }

  // If reassigning, re-validate the pair spans both players.
  if (data.monAId || data.monBId) {
    const current = await prisma.soulLink.findUnique({ where: { id } });
    if (!current) return NextResponse.json({ error: "Link not found" }, { status: 404 });
    const aId = (data.monAId as string) ?? current.monAId;
    const bId = (data.monBId as string) ?? current.monBId;
    if (aId === bId) {
      return NextResponse.json({ error: "Cannot link a mon to itself" }, { status: 400 });
    }
    const [a, b] = await Promise.all([
      prisma.mon.findUnique({ where: { id: aId } }),
      prisma.mon.findUnique({ where: { id: bId } }),
    ]);
    if (!a || !b) return NextResponse.json({ error: "Mon not found" }, { status: 404 });
    if (a.userId === b.userId) {
      return NextResponse.json(
        { error: "A link must join one mon from each player" },
        { status: 400 },
      );
    }
  }

  const link = await prisma.soulLink.update({ where: { id }, data });
  return NextResponse.json({ ok: true, link });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const me = await getSessionUserId();
  if (!me) return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const { id } = await params;
  await prisma.soulLink.delete({ where: { id } }).catch(() => null);
  return NextResponse.json({ ok: true });
}
