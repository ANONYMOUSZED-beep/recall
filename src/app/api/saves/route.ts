import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { engine } from "@/lib/triggers";
import { toDTO } from "@/lib/serialize";

// GET /api/saves            → active saves (default)
// GET /api/saves?view=all   → everything except archived, newest first
// GET /api/saves?status=done|archived|active → filter by status
export async function GET(req: NextRequest) {
  const userId = getCurrentUserId();
  const { searchParams } = new URL(req.url);
  const view = searchParams.get("view");
  const status = searchParams.get("status");

  const where: { userId: string; status?: string | { not: string } } = { userId };
  if (status) {
    where.status = status;
  } else if (view === "all") {
    where.status = { not: "archived" };
  } else {
    where.status = "active";
  }

  const rows = await prisma.save.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ saves: rows.map(toDTO) });
}

// POST /api/saves
// Body: { url, title, intentText, description?, faviconUrl?, imageUrl?, reminderDate? }
// The engine parses intentText (+ optional explicit reminderDate) into a trigger.
export async function POST(req: NextRequest) {
  const userId = getCurrentUserId();

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
  }

  const url = typeof body.url === "string" ? body.url.trim() : "";
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const intentText = typeof body.intentText === "string" ? body.intentText.trim() : "";

  if (!url || !title || !intentText) {
    return NextResponse.json(
      { error: "url, title, and intentText are required" },
      { status: 400 },
    );
  }

  const explicitDate =
    typeof body.reminderDate === "string" && body.reminderDate
      ? new Date(body.reminderDate)
      : undefined;
  if (explicitDate && Number.isNaN(explicitDate.getTime())) {
    return NextResponse.json({ error: "invalid reminderDate" }, { status: 400 });
  }

  const { triggerType, triggerData } = engine.parse(intentText, explicitDate);

  const row = await prisma.save.create({
    data: {
      url,
      title,
      intentText,
      description: typeof body.description === "string" ? body.description : null,
      faviconUrl: typeof body.faviconUrl === "string" ? body.faviconUrl : null,
      imageUrl: typeof body.imageUrl === "string" ? body.imageUrl : null,
      triggerType,
      triggerData: JSON.stringify(triggerData),
      userId,
    },
  });

  return NextResponse.json({ save: toDTO(row) }, { status: 201 });
}
