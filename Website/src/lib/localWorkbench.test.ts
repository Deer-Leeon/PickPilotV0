import { describe, expect, it } from "vitest";
import { localWorkbench } from "./localWorkbench";

describe("localWorkbench", () => {
  it("is the local server on localhost, loopback, or a private address", () => {
    expect(localWorkbench("localhost:3002")).toBe(true);
    expect(localWorkbench("127.0.0.1:3002")).toBe(true);
    expect(localWorkbench("[::1]:3002")).toBe(true);
    expect(localWorkbench("10.0.0.4:3002")).toBe(true);
    expect(localWorkbench("172.16.0.1:3002")).toBe(true);
    expect(localWorkbench("172.31.255.255:3002")).toBe(true);
    expect(localWorkbench("192.168.1.20:3002")).toBe(true);
  });

  it("stays closed on a public host, another port, or a missing port", () => {
    expect(localWorkbench("pickpilot.lj-buchmiller.com")).toBe(false);
    expect(localWorkbench("pickpilot.lj-buchmiller.com:3002")).toBe(false);
    expect(localWorkbench("localhost:3000")).toBe(false);
    expect(localWorkbench("localhost:3220")).toBe(false);
    expect(localWorkbench("192.168.1.20:3220")).toBe(false);
    expect(localWorkbench("localhost")).toBe(false);
    expect(localWorkbench("8.8.8.8:3002")).toBe(false);
    expect(localWorkbench("172.15.0.1:3002")).toBe(false);
    expect(localWorkbench("172.32.0.1:3002")).toBe(false);
    expect(localWorkbench("localhost.evil.com:3002")).toBe(false);
    expect(localWorkbench("[fe80::1]:3002")).toBe(false);
    expect(localWorkbench(null)).toBe(false);
    expect(localWorkbench("")).toBe(false);
  });
});
