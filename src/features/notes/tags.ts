import type { NoteMetadata } from "./types";

/** 与后端一致的单篇笔记标签上限 */
export const MAX_TAGS_PER_NOTE = 12;
export const MAX_TAG_LENGTH = 24;

/**
 * 把输入框内容拆成标签：中英文逗号、分号均可分隔，
 * 去掉首尾空白、空项和重复项（不区分大小写，保留先出现的写法）
 */
export function parseTagInput(input: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of input.split(/[,，;；]+/)) {
    const tag = raw.trim();
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    tags.push(tag);
  }
  return tags;
}

export type TagLimitIssue = "tooMany" | "tooLong";

/** 按后端同样的规则检查上限，通过时返回 null */
export function checkTagLimit(tags: string[]): TagLimitIssue | null {
  if (tags.some((tag) => [...tag].length > MAX_TAG_LENGTH)) return "tooLong";
  if (tags.length > MAX_TAGS_PER_NOTE) return "tooMany";
  return null;
}

export interface TagSummary {
  name: string;
  count: number;
}

/** 汇总所有笔记的标签：按使用篇数倒序，篇数相同按名称排序 */
export function summarizeTags(notes: readonly NoteMetadata[]): TagSummary[] {
  const counts = new Map<string, number>();
  for (const note of notes) {
    for (const tag of note.tags) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** 只保留带指定标签的笔记；未选标签时原样返回 */
export function filterNotesByTag(notes: NoteMetadata[], tag: string | null): NoteMetadata[] {
  if (!tag) return notes;
  return notes.filter((note) => note.tags.includes(tag));
}
