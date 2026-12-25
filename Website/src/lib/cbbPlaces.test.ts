import { describe, expect, it } from "vitest";
import { cbbCampus, cbbCity } from "./cbbPlaces";

describe("college places", () => {
  it("puts Duke in Durham and Florida in Gainesville", () => {
    expect(cbbCampus("150")).toMatchObject({ city: "Durham", state: "NC" });
    expect(cbbCampus("cbb-150")?.coords[1]).toBeGreaterThan(35.9);
    expect(cbbCampus("cbb-150")?.coords[1]).toBeLessThan(36.1);
    expect(cbbCampus("57")).toMatchObject({ city: "Gainesville", state: "FL" });
    expect(cbbCampus("cbb-57")?.coords[0]).toBeLessThan(-82);
  });

  it("places the Miami–Florida neutral floor in Tampa, not Gainesville", () => {
    const tampa = cbbCity("Tampa", "FL");
    const gainesville = cbbCampus("57");
    expect(tampa).not.toBeNull();
    expect(gainesville).not.toBeNull();
    expect(tampa!.coords[0]).toBeLessThan(-82.4);
    expect(Math.abs(tampa!.coords[1] - gainesville!.coords[1])).toBeGreaterThan(1);
  });

  it("includes Hawaiʻi and leaves an unknown city blank", () => {
    expect(cbbCampus("62")).toMatchObject({ city: "Honolulu", state: "HI", timeZone: "Pacific/Honolulu" });
    expect(cbbCity("Nowhere", "ZZ")).toBeNull();
    expect(cbbCampus("missing")).toBeNull();
  });
});
