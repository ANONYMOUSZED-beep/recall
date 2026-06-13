import { describe, expect, it } from "vitest";
import { defaultEngine as engine } from "./engine";
import type { EvaluableSave } from "./types";

function save(
  triggerType: EvaluableSave["triggerType"],
  triggerData: EvaluableSave["triggerData"],
  intentText = "",
): EvaluableSave {
  return { triggerType, triggerData, intentText };
}

const NOW = new Date("2026-06-12T12:00:00Z");
const iso = (offsetDays: number) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString();
};

describe("parse", () => {
  it("treats an explicit date as a time trigger", () => {
    const when = new Date("2026-07-01T00:00:00Z");
    const r = engine.parse("look at this later", when);
    expect(r.triggerType).toBe("time");
    expect(r.triggerData).toEqual({ kind: "time", fireAt: when.toISOString() });
  });

  it("parses 'in 2 weeks' into a future time trigger", () => {
    const r = engine.parse("remind me in 2 weeks to review this");
    expect(r.triggerType).toBe("time");
    if (r.triggerData.kind !== "time") throw new Error("expected time");
    const days = (new Date(r.triggerData.fireAt).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(13);
    expect(days).toBeLessThan(15);
  });

  it("classifies shopping language as a keyword trigger", () => {
    const r = engine.parse("when I'm buying a new laptop");
    expect(r.triggerType).toBe("keyword");
    if (r.triggerData.kind !== "keyword") throw new Error("expected keyword");
    expect(r.triggerData.keywords).toContain("laptop");
    expect(r.triggerData.keywords).not.toContain("when"); // stopword stripped
  });

  it("classifies non-shopping, non-time intent as manual", () => {
    const r = engine.parse("next time I'm cooking dinner");
    expect(r.triggerType).toBe("manual");
    if (r.triggerData.kind !== "keyword") throw new Error("expected keyword data");
    expect(r.triggerData.keywords).toEqual(expect.arrayContaining(["cooking", "dinner"]));
  });
});

describe("evaluate — time triggers", () => {
  it("surfaces a save whose time has passed", () => {
    const s = save("time", { kind: "time", fireAt: iso(-1) });
    const res = engine.evaluate([s], { now: NOW });
    expect(res).toHaveLength(1);
    expect(res[0].score).toBe(1);
  });

  it("surfaces a save due exactly now", () => {
    const s = save("time", { kind: "time", fireAt: NOW.toISOString() });
    expect(engine.evaluate([s], { now: NOW })).toHaveLength(1);
  });

  it("hides a save whose time is still in the future", () => {
    const s = save("time", { kind: "time", fireAt: iso(30) });
    expect(engine.evaluate([s], { now: NOW })).toHaveLength(0);
  });

  it("does not mix due time saves into a focused recall query", () => {
    const due = save("time", { kind: "time", fireAt: iso(-1) });
    const pasta = save("manual", { kind: "keyword", keywords: ["cooking", "dinner"] });
    const res = engine.evaluate([due, pasta], { now: NOW, query: "cooking dinner" });
    expect(res).toHaveLength(1);
    expect(res[0].save).toBe(pasta);
  });
});

describe("evaluate — keyword / shopping triggers", () => {
  const laptop = save("keyword", { kind: "keyword", keywords: ["buying", "laptop"] });

  it("surfaces shopping saves when on a shopping site", () => {
    const res = engine.evaluate([laptop], {
      now: NOW,
      isShoppingSite: true,
      siteHost: "amazon.com",
    });
    expect(res).toHaveLength(1);
    expect(res[0].reason).toContain("amazon.com");
  });

  it("does NOT auto-surface shopping saves off a shopping site", () => {
    expect(engine.evaluate([laptop], { now: NOW, isShoppingSite: false })).toHaveLength(0);
  });
});

describe("evaluate — manual recall search", () => {
  const pasta = save(
    "manual",
    { kind: "keyword", keywords: ["cooking", "dinner", "pasta"] },
    "next time I'm cooking dinner",
  );

  it("surfaces a manual save when the query fuzzy-matches", () => {
    // "cook" should match "cooking" via substring fuzziness.
    const res = engine.evaluate([pasta], { now: NOW, query: "cook something for dinner" });
    expect(res).toHaveLength(1);
    expect(res[0].reason).toContain("matches");
  });

  it("does not surface a manual save for an unrelated query", () => {
    expect(engine.evaluate([pasta], { now: NOW, query: "fix my bike tire" })).toHaveLength(0);
  });

  it("never auto-surfaces a manual save without a query", () => {
    expect(engine.evaluate([pasta], { now: NOW, isShoppingSite: true })).toHaveLength(0);
  });

  it("ranks the better keyword match higher", () => {
    const strong = save("manual", { kind: "keyword", keywords: ["pasta", "dinner"] });
    const weak = save("manual", { kind: "keyword", keywords: ["pasta", "bike", "garden", "taxes"] });
    const res = engine.evaluate([weak, strong], { now: NOW, query: "pasta dinner" });
    expect(res[0].save).toBe(strong);
  });
});
