import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { toDTO } from "@/lib/serialize";

const ALLOWED_STATUS = new Set(["active", "archived", "done"]);

// PATCH /api/saves/:id   Body: { status: "active" | "archived" | "done" }
// The only mutation the UI needs: mark a surfaced save done or archive it.
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const userId = getCurrentUserId();
  const { id } = await params;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const status = typeof body.status === "string" ? body.status : "";
  if (!ALLOWED_STATUS.has(status)) {
    return NextResponse.json(
      { error: `status must be one of: ${[...ALLOWED_STATUS].join(", ")}` },
      { status: 400 },
    );
  }

  // Scope by userId so a future multi-user setup can't cross-update.
  const existing = await prisma.save.findFirst({ where: { id, userId } });
  if (!existing) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const row = await prisma.save.update({ where: { id }, data: { status } });
  return NextResponse.json({ save: toDTO(row) });
}
