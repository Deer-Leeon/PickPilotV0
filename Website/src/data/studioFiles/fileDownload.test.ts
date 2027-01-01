import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FileUnavailable, firstOfFiles, patientDownload, storageWaits, studioFileReader } from "./fileDownload";
import { encodeStudioFile } from "./format";

const waits = { file: 5_000, secondTry: 2_000, fileLimit: 15_000 };
const never = () => new Promise<never>(() => undefined);
const after = <T>(ms: number, value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

beforeEach(() => void vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("storageWaits", () => {
  it("tries again before the page gives up, and downloads on after it", () => {
    for (const local of [false, true]) {
      const { file, secondTry, fileLimit } = storageWaits(local);
      expect(secondTry).toBeLessThan(file);
      expect(file).toBeLessThan(fileLimit);
    }
    expect(storageWaits(true).file).toBeGreaterThan(storageWaits(false).file);
  });
});

describe("patientDownload", () => {
  it("asks once when the answer is quick, and leaves no timer behind", async () => {
    const attempt = vi.fn(async () => "file");
    expect(await patientDownload(attempt, waits)).toBe("file");
    expect(attempt).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("asks again at once after a failure", async () => {
    const attempt = vi.fn(async () => "file").mockRejectedValueOnce(new Error("reset"));
    expect(await patientDownload(attempt, waits)).toBe("file");
    expect(attempt).toHaveBeenCalledTimes(2);
  });

  it("starts a second request beside a stalled one and calls off the loser", async () => {
    const signals: AbortSignal[] = [];
    const found = patientDownload((signal) => (signals.push(signal) === 1 ? never() : Promise.resolve("file")), waits);
    await vi.advanceTimersByTimeAsync(waits.secondTry - 1);
    expect(signals).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(await found).toBe("file");
    expect(signals.map((signal) => signal.aborted)).toEqual([true, false]);
  });

  it("still takes the first answer when the second fails", async () => {
    const attempt = vi.fn(() => Promise.reject<string>(new Error("reset"))).mockImplementationOnce(() => after(3_000, "file"));
    const found = patientDownload(attempt, waits);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(await found).toBe("file");
  });

  it("answers null when both fail or neither answers", async () => {
    expect(await patientDownload(() => Promise.reject(new Error("gone")), waits)).toBeNull();
    const attempt = vi.fn<(signal: AbortSignal) => Promise<never>>(never);
    const found = patientDownload(attempt, waits);
    await vi.advanceTimersByTimeAsync(waits.fileLimit);
    expect(await found).toBeNull();
    expect(attempt.mock.calls.every(([signal]) => signal.aborted)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("studioFileReader", () => {
  const { hash, body } = encodeStudioFile({ points: 31 });
  const reader = (download: (hash: string) => Promise<Uint8Array | null>, more: Partial<Parameters<typeof studioFileReader>[0]> = {}) =>
    studioFileReader({ label: "Studio file", packed: () => null, download, shared: null, waits, ...more });

  it("reads the deploy's copy without asking Storage", async () => {
    const download = vi.fn(async () => body);
    expect(await reader(download, { packed: () => body })(hash)).toEqual({ points: 31 });
    expect(download).not.toHaveBeenCalled();
  });

  it("downloads a file once for readers who ask together and later", async () => {
    const download = vi.fn(async () => body);
    const read = reader(download);
    expect(await Promise.all([read(hash), read(hash)])).toEqual([{ points: 31 }, { points: 31 }]);
    await read(hash);
    expect(download).toHaveBeenCalledTimes(1);
  });

  it("lets a page go on without a slow file and keeps it for the next", async () => {
    const download = vi.fn(() => after(8_000, body));
    const read = reader(download);
    const first = expect(read(hash)).rejects.toBeInstanceOf(FileUnavailable);
    await vi.advanceTimersByTimeAsync(waits.file);
    await first;
    const second = expect(read(hash)).rejects.toBeInstanceOf(FileUnavailable);
    await vi.advanceTimersByTimeAsync(0);
    await second;
    await vi.advanceTimersByTimeAsync(3_000);
    expect(await read(hash)).toEqual({ points: 31 });
    expect(download).toHaveBeenCalledTimes(1);
  });

  it("asks again after a miss", async () => {
    const download = vi.fn(async (): Promise<Uint8Array | null> => body).mockResolvedValueOnce(null);
    const read = reader(download);
    await expect(read(hash)).rejects.toBeInstanceOf(FileUnavailable);
    expect(await read(hash)).toEqual({ points: 31 });
  });

  it("reads through the shared cache when there is one, and gives up on one that hangs", async () => {
    const download = vi.fn(async () => body);
    const shared = vi.fn(async (): Promise<string | null> => Buffer.from(body).toString("base64")).mockImplementationOnce(never);
    const read = reader(download, { shared });
    const first = expect(read(hash)).rejects.toBeInstanceOf(FileUnavailable);
    await vi.advanceTimersByTimeAsync(waits.fileLimit + 5_000);
    await first;
    expect(await read(hash)).toEqual({ points: 31 });
    expect(download).not.toHaveBeenCalled();
  });

  it("drops the file read longest ago", async () => {
    const download = vi.fn(async () => body);
    const read = reader(download);
    for (let index = 0; index <= 60; index += 1) await read(`file-${index}`);
    await read("file-60");
    expect(download).toHaveBeenCalledTimes(61);
    await read("file-0");
    expect(download).toHaveBeenCalledTimes(62);
  });
});

describe("firstOfFiles", () => {
  it("opens the next copy and warns once about a file that is late", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const read = async (name: string) => {
      if (name === "new") throw new FileUnavailable("Studio file new did not download.");
      return name;
    };
    expect(await firstOfFiles("Studio file", "shell", ["new", "old"], read)).toBe("old");
    expect(await firstOfFiles("Studio file", "shell", ["new"], read)).toBeNull();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("reports a broken file as an error", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const broken = () => Promise.reject(new Error("broken"));
    expect(await firstOfFiles("Studio file", "shell", ["a"], broken)).toBeNull();
    expect(error).toHaveBeenCalledTimes(1);
  });
});
