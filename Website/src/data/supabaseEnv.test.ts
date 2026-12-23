import { afterEach, describe, expect, it } from "vitest";
import { phoneSavedFiles, readPublicSupabaseEnv, readSupabaseEnv } from "./supabaseEnv";

const FLAG = "PHONE_SAVED_FILES";

describe("phoneSavedFiles", () => {
  const previous = process.env[FLAG];

  afterEach(() => {
    if (previous === undefined) delete process.env[FLAG];
    else process.env[FLAG] = previous;
  });

  it("hides Supabase keys so the phone tests read the saved JSON", () => {
    process.env[FLAG] = "1";
    expect(phoneSavedFiles()).toBe(true);
    expect(readSupabaseEnv()).toBeNull();
    expect(readPublicSupabaseEnv()).toBeNull();
  });
});
