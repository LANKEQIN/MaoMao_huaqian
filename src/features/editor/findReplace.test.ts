import { describe, expect, it } from "vitest";
import {
  findMatchOffsets,
  findQueryFromSelection,
  nextMatchIndexAfter,
  replaceAt,
  replaceEvery,
  stepMatchIndex,
} from "./findReplace";

describe("findMatchOffsets", () => {
  it("finds every non-overlapping match", () => {
    expect(findMatchOffsets("aabaab", "aa", true)).toEqual([0, 3]);
    expect(findMatchOffsets("aaaa", "aa", true)).toEqual([0, 2]);
  });

  it("ignores case unless matchCase is on", () => {
    expect(findMatchOffsets("Cat cat CAT", "cat", false)).toEqual([0, 4, 8]);
    expect(findMatchOffsets("Cat cat CAT", "cat", true)).toEqual([4]);
  });

  it("returns nothing for an empty query or no match", () => {
    expect(findMatchOffsets("abc", "", false)).toEqual([]);
    expect(findMatchOffsets("abc", "z", false)).toEqual([]);
  });

  it("keeps offsets on the original text when lowercasing changes length", () => {
    const value = "xİy İx";

    expect(value.toLowerCase().length).toBeGreaterThan(value.length);
    expect(findMatchOffsets(value, "İ", false)).toEqual([1, 4]);
    expect(findMatchOffsets(value, "i̇", false)).toEqual([1, 4]);
  });
});

describe("stepMatchIndex", () => {
  it("wraps around at both ends", () => {
    expect(stepMatchIndex(0, 3, -1)).toBe(2);
    expect(stepMatchIndex(2, 3, 1)).toBe(0);
    expect(stepMatchIndex(1, 3, 1)).toBe(2);
    expect(stepMatchIndex(0, 0, 1)).toBe(-1);
  });
});

describe("nextMatchIndexAfter", () => {
  it("picks the first match at or after the position", () => {
    expect(nextMatchIndexAfter([0, 10, 20], 10)).toBe(1);
    expect(nextMatchIndexAfter([0, 10, 20], 11)).toBe(2);
  });

  it("wraps to the first match when nothing follows", () => {
    expect(nextMatchIndexAfter([0, 10], 25)).toBe(0);
    expect(nextMatchIndexAfter([], 0)).toBe(-1);
  });
});

describe("replaceAt", () => {
  it("replaces only the given match", () => {
    const value = "one two one two";
    const offsets = findMatchOffsets(value, "one", false);

    expect(replaceAt(value, offsets, 1, "one", "1")).toEqual({
      result: "one two 1 two",
      replaced: 1,
      selectStart: 8,
      selectEnd: 11,
      inserted: "1",
      cursorStart: 8,
      cursorEnd: 9,
    });
  });

  it("returns null for an invalid index", () => {
    expect(replaceAt("abc", [], 0, "a", "b")).toBeNull();
  });
});

describe("replaceEvery", () => {
  it("rewrites the span from first to last match in one edit", () => {
    const value = "a-aa-aaa";
    const offsets = findMatchOffsets(value, "aa", true);

    expect(replaceEvery(value, offsets, "aa", "b")).toEqual({
      result: "a-b-ba",
      replaced: 2,
      selectStart: 2,
      selectEnd: 7,
      inserted: "b-b",
      cursorStart: 2,
      cursorEnd: 3,
    });
  });

  it("supports an empty replacement and longer replacements", () => {
    const value = "x1y x2z";
    const offsets = findMatchOffsets(value, "x", false);

    expect(replaceEvery(value, offsets, "x", "")?.result).toBe("1y 2z");
    expect(replaceEvery(value, offsets, "x", "xx")?.result).toBe("xx1y xx2z");
  });

  it("returns null when there is nothing to replace", () => {
    expect(replaceEvery("abc", [], "a", "b")).toBeNull();
  });
});

describe("findQueryFromSelection", () => {
  it("uses single-line selections only", () => {
    expect(findQueryFromSelection("cat")).toBe("cat");
    expect(findQueryFromSelection("two\nlines")).toBe("");
    expect(findQueryFromSelection("")).toBe("");
  });
});
