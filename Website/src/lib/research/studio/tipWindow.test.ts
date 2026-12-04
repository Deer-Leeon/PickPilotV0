import { describe, expect, it } from "vitest";
import { easternClock, tipWindow } from "./tipWindow";

describe("studio tip window", () => {
  it("reads the Eastern clock and the two windows from the posted tip", () => {
    expect(easternClock("2026-11-14T00:30:00Z")).toBe("7:30 PM");
    expect(tipWindow("2026-11-14T00:30:00Z")).toBe("Early window");
    expect(tipWindow("2026-11-14T01:00:00Z")).toBe("Early window");
    expect(tipWindow("2026-11-14T01:30:00Z")).toBe("Early window");
    expect(tipWindow("2026-11-14T02:00:00Z")).toBeNull();
    expect(tipWindow("2026-11-14T02:30:00Z")).toBe("Late window");
    expect(tipWindow("2026-11-14T03:00:00Z")).toBe("Late window");
    expect(tipWindow("2026-11-14T03:30:00Z")).toBe("Late window");
  });
});
