import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { REVISION_CHECK_MS, REVISION_FOLLOW_UP_MS, watchRevision } from "./revisionWatch";

describe("watchRevision", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  function watch(answers: { newest: number | null; loaded: number; visible: boolean }) {
    const refresh = vi.fn();
    const read = vi.fn(async () => answers.newest);
    return { refresh, read, handle: watchRevision({ read, loaded: () => answers.loaded, visible: () => answers.visible, refresh }) };
  }

  it("refreshes once for a new revision", async () => {
    const page = { newest: 5, loaded: 5, visible: true };
    const { refresh, handle } = watch(page);
    await vi.advanceTimersByTimeAsync(REVISION_CHECK_MS);
    expect(refresh).not.toHaveBeenCalled();
    page.newest = 6;
    refresh.mockImplementation(() => (page.loaded = 6));
    await vi.advanceTimersByTimeAsync(REVISION_CHECK_MS * 3);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledWith(6);
    handle.stop();
  });

  it("looks again soon when the refresh brought the old data back", async () => {
    const { refresh, handle } = watch({ newest: 6, loaded: 5, visible: true });
    await handle.check();
    await vi.advanceTimersByTimeAsync(REVISION_FOLLOW_UP_MS);
    expect(refresh).toHaveBeenCalledTimes(2);
    handle.stop();
  });

  it("asks nothing while hidden, and does nothing when the answer is missing or older", async () => {
    const page = { newest: null as number | null, loaded: 5, visible: false };
    const { refresh, read, handle } = watch(page);
    await vi.advanceTimersByTimeAsync(REVISION_CHECK_MS);
    expect(read).not.toHaveBeenCalled();
    page.visible = true;
    await handle.check();
    page.newest = 4;
    await handle.check();
    expect(refresh).not.toHaveBeenCalled();
    handle.stop();
    await vi.advanceTimersByTimeAsync(REVISION_CHECK_MS * 2);
    expect(read).toHaveBeenCalledTimes(2);
  });
});
