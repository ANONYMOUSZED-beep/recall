import { PrismaClient } from "@prisma/client";
import { LOCAL_USER_ID } from "../src/lib/auth";
import type { TriggerData, TriggerType } from "../src/lib/triggers/types";

const prisma = new PrismaClient();

function daysFromNow(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString();
}

type SeedSave = {
  url: string;
  title: string;
  description?: string;
  faviconUrl?: string;
  imageUrl?: string;
  intentText: string;
  triggerType: TriggerType;
  triggerData: TriggerData;
  // For demo realism: how long ago it was saved, and whether already surfaced.
  createdDaysAgo: number;
  lastSurfacedDaysAgo?: number;
  status?: "active" | "archived" | "done";
};

// ~8 fake saves spanning all three trigger types. A couple are deliberately
// "ready to fire now" so the homepage isn't empty on first run.
const saves: SeedSave[] = [
  // TIME — already due (saved 3 weeks ago, fired 7 days ago)
  {
    url: "https://www.nngroup.com/articles/usability-heuristics/",
    title: "10 Usability Heuristics for User Interface Design",
    description: "Jakob Nielsen's foundational principles for interaction design.",
    faviconUrl: "https://www.nngroup.com/favicon.ico",
    intentText: "review before the design review in two weeks",
    triggerType: "time",
    triggerData: { kind: "time", fireAt: daysFromNow(-7) },
    createdDaysAgo: 21,
  },
  // TIME — due today
  {
    url: "https://taxfoundation.org/data/all/federal/2024-tax-brackets/",
    title: "2024 Federal Income Tax Brackets",
    description: "Updated brackets and standard deduction figures.",
    intentText: "remind me in 1 month when I do my taxes",
    triggerType: "time",
    triggerData: { kind: "time", fireAt: daysFromNow(0) },
    createdDaysAgo: 30,
  },
  // TIME — not yet due (stays hidden)
  {
    url: "https://www.timeout.com/tokyo/things-to-do",
    title: "Best Things To Do in Tokyo",
    description: "Neighborhood-by-neighborhood guide.",
    imageUrl: "https://media.timeout.com/images/tokyo-hero.jpg",
    intentText: "if I visit Tokyo — trip is planned for next spring",
    triggerType: "time",
    triggerData: { kind: "time", fireAt: daysFromNow(120) },
    createdDaysAgo: 5,
  },

  // KEYWORD / shopping — laptop (fires on shopping sites or matching search)
  {
    url: "https://www.rtings.com/laptop/reviews/best/laptops",
    title: "The 7 Best Laptops - Spring 2024 Reviews",
    description: "Independent, lab-tested laptop recommendations.",
    faviconUrl: "https://www.rtings.com/favicon.ico",
    intentText: "when I'm buying a new laptop",
    triggerType: "keyword",
    triggerData: { kind: "keyword", keywords: ["buying", "laptop"] },
    createdDaysAgo: 12,
  },
  // KEYWORD / shopping — headphones
  {
    url: "https://www.soundguys.com/best-noise-cancelling-headphones-19061/",
    title: "The best noise cancelling headphones",
    intentText: "shopping for noise cancelling headphones for the flight",
    triggerType: "keyword",
    triggerData: { kind: "keyword", keywords: ["shopping", "noise", "cancelling", "headphones"] },
    createdDaysAgo: 40,
    lastSurfacedDaysAgo: 10,
  },
  // KEYWORD / shopping — standing desk (already marked done, proves filtering)
  {
    url: "https://www.wirecutter.com/reviews/the-best-standing-desks/",
    title: "The Best Standing Desks",
    intentText: "buy a standing desk for the home office",
    triggerType: "keyword",
    triggerData: { kind: "keyword", keywords: ["buy", "standing", "desk"] },
    createdDaysAgo: 60,
    status: "done",
  },

  // MANUAL — surfaced only via the recall search box
  {
    url: "https://www.seriouseats.com/the-best-weeknight-pasta-recipes",
    title: "21 Fast Weeknight Pasta Recipes",
    description: "Dinner on the table in 30 minutes or less.",
    intentText: "next time I'm cooking dinner and out of ideas",
    triggerType: "manual",
    triggerData: { kind: "keyword", keywords: ["cooking", "dinner", "pasta", "recipes"] },
    createdDaysAgo: 8,
  },
  // MANUAL — gift ideas
  {
    url: "https://www.uncommongoods.com/gifts/by-recipient/gifts-for-mom",
    title: "Unique Gifts for Mom",
    intentText: "when I need a gift idea for mom's birthday",
    triggerType: "manual",
    triggerData: { kind: "keyword", keywords: ["gift", "mom", "birthday"] },
    createdDaysAgo: 15,
  },
];

async function main() {
  await prisma.save.deleteMany({ where: { userId: LOCAL_USER_ID } });

  for (const s of saves) {
    const createdAt = new Date();
    createdAt.setDate(createdAt.getDate() - s.createdDaysAgo);

    let lastSurfacedAt: Date | null = null;
    if (s.lastSurfacedDaysAgo != null) {
      lastSurfacedAt = new Date();
      lastSurfacedAt.setDate(lastSurfacedAt.getDate() - s.lastSurfacedDaysAgo);
    }

    await prisma.save.create({
      data: {
        url: s.url,
        title: s.title,
        description: s.description ?? null,
        faviconUrl: s.faviconUrl ?? null,
        imageUrl: s.imageUrl ?? null,
        intentText: s.intentText,
        triggerType: s.triggerType,
        triggerData: JSON.stringify(s.triggerData),
        status: s.status ?? "active",
        lastSurfacedAt,
        createdAt,
        userId: LOCAL_USER_ID,
      },
    });
  }

  const count = await prisma.save.count({ where: { userId: LOCAL_USER_ID } });
  console.log(`Seeded ${count} saves for ${LOCAL_USER_ID}.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
