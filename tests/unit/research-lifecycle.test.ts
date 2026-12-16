import { describe, it, expect } from "vitest";
import { canTransitionResearch } from "@/lib/research/research-lifecycle";

describe("canTransitionResearch", () => {
  it("draft → queued succeeds", () => {
    expect(canTransitionResearch("draft", "queued")).toBe(true);
  });

  it("queued → running succeeds", () => {
    expect(canTransitionResearch("queued", "running")).toBe(true);
  });

  it("queued → cancelled succeeds", () => {
    expect(canTransitionResearch("queued", "cancelled")).toBe(true);
  });

  it("running → completed succeeds", () => {
    expect(canTransitionResearch("running", "completed")).toBe(true);
  });

  it("running → failed succeeds", () => {
    expect(canTransitionResearch("running", "failed")).toBe(true);
  });

  it("running → cancelled succeeds", () => {
    expect(canTransitionResearch("running", "cancelled")).toBe(true);
  });

  it("draft → completed fails", () => {
    expect(canTransitionResearch("draft", "completed")).toBe(false);
  });

  it("completed → running fails", () => {
    expect(canTransitionResearch("completed", "running")).toBe(false);
  });

  it("failed → queued fails", () => {
    expect(canTransitionResearch("failed", "queued")).toBe(false);
  });

  it("cancelled → queued fails", () => {
    expect(canTransitionResearch("cancelled", "queued")).toBe(false);
  });
});
