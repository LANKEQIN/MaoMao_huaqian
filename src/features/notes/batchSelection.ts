/** 切换单篇笔记的选中状态，返回新集合 */
export function toggleSelection(selection: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(selection);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  return next;
}

/** 全部已选中时清空，否则选中全部 */
export function toggleSelectAll(selection: ReadonlySet<string>, ids: string[]): Set<string> {
  if (ids.length > 0 && ids.every((id) => selection.has(id))) return new Set();
  return new Set(ids);
}

/** 去掉已不存在的笔记；没有变化时返回原集合，避免触发多余渲染 */
export function pruneSelection(
  selection: ReadonlySet<string>,
  existingIds: readonly string[],
): ReadonlySet<string> {
  const existing = new Set(existingIds);
  if ([...selection].every((id) => existing.has(id))) return selection;
  return new Set([...selection].filter((id) => existing.has(id)));
}
