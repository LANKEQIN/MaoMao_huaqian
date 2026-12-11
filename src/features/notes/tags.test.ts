import { describe, expect, it } from "vitest";
import {
  checkTagLimit,
  filterNotesByTag,
  MAX_TAGS_PER_NOTE,
  parseTagInput,
  summarizeTags,
} from "./tags";
import type { NoteMetadata } from "./types";

const make = (id: string, tags: string[]): NoteMetadata => ({
  id,
  title: id,
  fileName: `${id}.md`,
  category: "",
  createdAt: "2026-12-11T00:00:00Z",
  updatedAt: "2026-12-11T00:00:00Z",
  wordCount: 1,
  preview: id,
  pinned: false,
  tags,
});

describe("tags", () => {
  it("splits tag input on commas and semicolons, trimming and dropping duplicates", () => {
    expect(parseTagInput(" 工作 ,待办，工作；； TODO  ")).toEqual(["工作", "待办", "TODO"]);
    expect(parseTagInput("  ")).toEqual([]);
  });

  it("treats tags that differ only by case as the same tag", () => {
    expect(parseTagInput("Rust, rust, RUST")).toEqual(["Rust"]);
  });

  it("keeps spaces inside a tag", () => {
    expect(parseTagInput("项目 A,项目 B")).toEqual(["项目 A", "项目 B"]);
  });

  it("reports the first limit a tag list breaks", () => {
    expect(checkTagLimit(["标".repeat(24)])).toBeNull();
    expect(checkTagLimit(["标".repeat(25)])).toBe("tooLong");

    const twelve = Array.from({ length: MAX_TAGS_PER_NOTE }, (_, index) => `标签${index}`);
    expect(checkTagLimit(twelve)).toBeNull();
    expect(checkTagLimit([...twelve, "多出来的"])).toBe("tooMany");
  });

  it("counts each tag per note and orders by usage then name", () => {
    const notes = [
      make("a", ["待办", "工作"]),
      make("b", ["工作"]),
      make("c", ["灵感", "工作"]),
      make("d", []),
    ];

    expect(summarizeTags(notes)).toEqual([
      { name: "工作", count: 3 },
      { name: "待办", count: 1 },
      { name: "灵感", count: 1 },
    ]);
  });

  it("filters notes by an exact tag and returns everything without a tag", () => {
    const notes = [make("a", ["待办"]), make("b", ["待办事项"]), make("c", [])];

    expect(filterNotesByTag(notes, "待办").map((note) => note.id)).toEqual(["a"]);
    expect(filterNotesByTag(notes, null)).toBe(notes);
  });
});
