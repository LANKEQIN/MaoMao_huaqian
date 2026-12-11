import { describe, expect, it } from "vitest";
import { pruneSelection, toggleSelectAll, toggleSelection } from "./batchSelection";

describe("batch selection", () => {
  it("toggles one note without mutating the previous set", () => {
    const before = new Set(["a"]);

    expect([...toggleSelection(before, "b")]).toEqual(["a", "b"]);
    expect([...toggleSelection(before, "a")]).toEqual([]);
    expect([...before]).toEqual(["a"]);
  });

  it("selects everything, or clears when everything is selected", () => {
    expect([...toggleSelectAll(new Set(["a"]), ["a", "b"])]).toEqual(["a", "b"]);
    expect([...toggleSelectAll(new Set(["a", "b"]), ["a", "b"])]).toEqual([]);
  });

  it("drops selected notes that no longer exist", () => {
    const selection = new Set(["a", "gone"]);

    expect([...pruneSelection(selection, ["a"])]).toEqual(["a"]);
  });

  it("returns the same set when nothing needs pruning", () => {
    const selection = new Set(["a"]);

    expect(pruneSelection(selection, ["a", "b"])).toBe(selection);
  });
});
