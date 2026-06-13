import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUserId } from "@/lib/auth";
import { engine } from "@/lib/triggers";
import { toDTO } from "@/lib/serialize";

// Known shopping hosts for the MVP's "shopping intent" detector. The extension
// can also pass ?shopping=1 directly; this list lets the manual UI and tests
// resolve a host without the extension.
const SHOPPING_HOSTS = [
  "amazon.", "bestbuy.", "walmart.", "target.", "ebay.", "etsy.",
  "newegg.", "bhphotovideo.", "wayfair.", "homedepot.", "ikea.",
];

function isShoppingHost(host: string): boolean {
  const h = host.toLowerCase();
  return SHOPPING_HOSTS.some((s) => h.includes(s));
}

// GET /api/saves/relevant
//   ?query=cooking dinner     → manual recall search (matches keyword + manual)
//   ?context=amazon.com       → extension reports current site host
//   ?shopping=1               → force shopping context
//
// Returns saves the trigger engine decides should surface RIGHT NOW, each with
// a score and a human-readable reason for the UI nudge. Marks them surfaced.
export async function GET(req: NextRequest) {
  const userId = getCurrentUserId();
  const { searchParams } = new URL(req.url);

  const query = searchParams.get("query")?.trim() || undefined;
  const context = searchParams.get("context")?.trim() || undefined;
  const forceShopping = searchParams.get("shopping") === "1";

  const rows = await prisma.save.findMany({
    where: { userId, status: "active" },
    orderBy: { createdAt: "desc" },
  });
  const dtos = rows.map(toDTO);

  const scored = engine.evaluate(dtos, {
    now: new Date(),
    query,
    siteHost: context,
    isShoppingSite: forceShopping || (context ? isShoppingHost(context) : false),
  });

  // Record that these surfaced (transient state — see schema note on `status`).
  if (scored.length > 0) {
    await prisma.save.updateMany({
      where: { id: { in: scored.map((s) => s.save.id) } },
      data: { lastSurfacedAt: new Date() },
    });
  }

  return NextResponse.json({
    results: scored.map((s) => ({ ...s.save, score: s.score, reason: s.reason })),
  });
}
