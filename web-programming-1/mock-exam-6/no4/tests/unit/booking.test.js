import { describe, it, expect } from "vitest";
import { isValidDuration, isOverlap } from "../../app";

describe("valid duration", () => {
  it("accept when normal time", () => {
    expect(isValidDuration(50)).toBe(true);
  });
  it("accept when use least time", () => {
    expect(isValidDuration(30)).toBe(true);
  });
  it("accept when use max time", () => {
    expect(isValidDuration(120)).toBe(true);
  });
  it("reject when use time below 30", () => {
    expect(isValidDuration(29)).toBe(false);
  });
  it("reject when use time more than 120", () => {
    expect(isValidDuration(121)).toBe(false);
  });
  it("reject when time is string", () => {
    expect(isValidDuration("abc")).toBe(false);
  });
});

describe("overlaps", () => {
  it("reject when booking same room in overlaps time", () => {
    expect(isOverlap(540, 600, 570, 630)).toBe(true);
  });
  it("accept when booking same room in not overlap time", () => {
    expect(isOverlap(540, 600, 600, 660)).toBe(false);
  });
  it("accept when booking same room in other time", () => {
    expect(isOverlap(540, 600, 630, 660)).toBe(false);
  });
});
