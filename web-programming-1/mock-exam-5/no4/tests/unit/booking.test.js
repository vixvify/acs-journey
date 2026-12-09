import { describe, it, expect } from "vitest";
import { isOverlapping, isValidDuration } from "../../app";

describe("valid duration", () => {
  it("reject when booking time under 30", () => {
    expect(isValidDuration(540, 569)).toBe(false);
  });
  it("accept when booking time equal 30", () => {
    expect(isValidDuration(540, 570)).toBe(true);
  });
  it("accept when booking time greater 30", () => {
    expect(isValidDuration(540, 571)).toBe(true);
  });
  it("accept when booking time under 120", () => {
    expect(isValidDuration(540, 659)).toBe(true);
  });
  it("accept when booking time equal 120", () => {
    expect(isValidDuration(540, 660)).toBe(true);
  });
  it("reject when booking time greater 120", () => {
    expect(isValidDuration(540, 661)).toBe(false);
  });
  it("reject when booking time same start and end", () => {
    expect(isValidDuration(540, 540)).toBe(false);
  });
  it("reject when booking time end greater start", () => {
    expect(isValidDuration(600, 540)).toBe(false);
  });
});

describe("overlaps", () => {
  it("reject when booking same room in overlaps time", () => {
    expect(isOverlapping(540, 600, 570, 630)).toBe(true);
  });
  it("accept when booking same room in not overlap time", () => {
    expect(isOverlapping(540, 600, 600, 660)).toBe(false);
  });
  it("reject when booking same room in same time", () => {
    expect(isOverlapping(540, 600, 540, 600)).toBe(true);
  });
  it("accept when booking same room in other time", () => {
    expect(isOverlapping(540, 600, 630, 660)).toBe(false);
  });
});
