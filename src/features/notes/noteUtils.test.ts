import { describe, expect, it } from "vitest";
import { getNoteContextMenuItems } from "./noteContextMenu";
import {
  buildPreview,
  countNoteChars,
  filterNotes,
  getDisplayTitle,
  groupNotesByCategory,
  metadataFromNote,
} from "./noteUtils";
import type { Note, NoteMetadata } from "./types";

const notes: NoteMetadata[] = [
  {
    id: "1",
    title: "读书笔记",
    fileName: "1.md",
    category: "",
    createdAt: "2026-04-28T01:00:00Z",
    updatedAt: "2026-04-28T01:00:00Z",
    wordCount: 20,
    preview: "关于月亮与六便士",
    pinned: false,
    tags: ["读书"],
  },
  {
    id: "2",
    title: "",
    fileName: "2.md",
    category: "日常",
    createdAt: "2026-04-28T02:00:00Z",
    updatedAt: "2026-04-28T02:00:00Z",
    wordCount: 12,
    preview: "周末采购清单",
    pinned: false,
    tags: [],
  },
];

describe("note utilities", () => {
  it("uses title, preview, then untitled fallback for display title", () => {
    expect(getDisplayTitle(notes[0])).toBe("读书笔记");
    expect(getDisplayTitle(notes[1])).toBe("周末采购清单");
    expect(getDisplayTitle({ ...notes[1], preview: "" })).toBe("无标题笔记");
  });

  it("builds compact previews and counts non-whitespace characters", () => {
    const content = "# 标题\n\n正文 第一行\n第二行";

    expect(buildPreview(content)).toBe("# 标题 正文 第一行 第二行");
    expect(countNoteChars(content)).toBe(11);
  });

  it("filters notes by title, preview, file name, or tag without case sensitivity", () => {
    expect(filterNotes(notes, "读书").map((note) => note.id)).toEqual(["1"]);
    expect(filterNotes(notes, "采购").map((note) => note.id)).toEqual(["2"]);
    expect(filterNotes(notes, "2.MD").map((note) => note.id)).toEqual(["2"]);
    expect(filterNotes(notes, "   ").map((note) => note.id)).toEqual(["1", "2"]);
  });

  it("includes empty categories from allCategories list", () => {
    const groups = groupNotesByCategory(notes, ["日常", "工作"]);
    const categoryNames = groups.map((g) => g.category);
    expect(categoryNames).toContain("工作");
    const workGroup = groups.find((g) => g.category === "工作");
    expect(workGroup?.notes).toEqual([]);
  });

  it("orders categories by custom order, unknown ones after, uncategorized last", () => {
    const groups = groupNotesByCategory(notes, ["日常", "工作", "学习", "新建"], ["学习", "日常"]);
    // 学习、日常按自定义顺序在前；工作、新建不在顺序中，按默认规则（空分类优先、按名称）排在后面
    expect(groups.map((g) => g.category)).toEqual(["学习", "日常", "工作", "新建", ""]);
  });

  it("ignores custom order entries for categories that no longer exist", () => {
    const groups = groupNotesByCategory(notes, ["日常"], ["已删除", "日常"]);
    expect(groups.map((g) => g.category)).toEqual(["日常", ""]);
  });

  it("places pinned notes first within a category, newest first among the rest", () => {
    const make = (id: string, updatedAt: string, pinned = false): NoteMetadata => ({
      ...notes[0],
      id,
      updatedAt,
      pinned,
    });
    const pinnedOld = make("old", "2026-01-01T00:00:00Z", true);
    const pinnedNew = make("new", "2026-03-01T00:00:00Z", true);
    const plain = make("plain", "2026-02-01T00:00:00Z");

    const group = groupNotesByCategory([plain, pinnedOld, pinnedNew], []).find(
      (g) => g.category === "",
    );
    expect(group?.notes.map((note) => note.id)).toEqual(["new", "old", "plain"]);
  });

  it("labels the context menu pin action from the target note state", () => {
    expect(getNoteContextMenuItems()[0]).toEqual({ action: "pin", label: "置顶笔记" });
    expect(getNoteContextMenuItems(undefined, true)[0]).toEqual({
      action: "pin",
      label: "取消置顶",
    });
  });

  it("offers tag editing from the context menu", () => {
    expect(getNoteContextMenuItems()[1]).toEqual({ action: "tags", label: "编辑标签…" });
  });

  it("carries tags over when deriving metadata from a saved note", () => {
    const note: Note = {
      ...notes[0],
      fileName: "1.md",
      content: "正文",
      tags: ["读书", "待办"],
    };

    expect(metadataFromNote(note).tags).toEqual(["读书", "待办"]);
  });
});
