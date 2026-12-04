import { describe, expect, it } from "vitest";
import { GLOSSARY, explainGrade, explainStat } from "@/lib/glossary";
import { GRADE_ORDER } from "@/lib/research/grades";
import { STAT_IDS } from "@/lib/research/stats";

describe("glossary", () => {
  it("defines every term it lists", () => {
    for (const entry of Object.values(GLOSSARY)) {
      expect(entry.term.length).toBeGreaterThan(0);
      expect(entry.definition.length).toBeGreaterThan(10);
    }
  });

  it("explains every stat code a prop can carry", () => {
    for (const stat of STAT_IDS) {
      expect(explainStat(stat).definition.length).toBeGreaterThan(3);
    }
    expect(explainStat("RA").definition).toBe("Rebounds + assists");
    expect(explainStat("PRA").definition).toBe("Points + rebounds + assists");
    expect(explainStat("3PM").definition).toBe("Made threes");
  });

  it("places every grade on the scale", () => {
    for (const grade of GRADE_ORDER) {
      expect(explainGrade(grade).term).toBe(`Grade ${grade}`);
    }
    expect(explainGrade("A").definition).toContain("A is the top of 8");
    expect(explainGrade("B+").definition).toContain("B+ is 3rd of 8");
  });
});
