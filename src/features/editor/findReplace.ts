// 编辑器「查找与替换」的纯文本逻辑：定位匹配项、生成替换结果

export interface ReplaceEdit {
  result: string;
  replaced: number;
  // 执行替换时编辑器里应选中的原文范围
  selectStart: number;
  selectEnd: number;
  // 写入选区的新文本
  inserted: string;
  // 替换完成后编辑器的选区
  cursorStart: number;
  cursorEnd: number;
}

// 逐字符小写化，并记录折叠后每个位置对应的原文下标
function foldWithOrigins(text: string): { folded: string; origins: number[] } {
  let folded = "";
  const origins: number[] = [];
  for (let index = 0; index < text.length; ) {
    const char = String.fromCodePoint(text.codePointAt(index) ?? 0);
    const lower = char.toLowerCase();
    folded += lower;
    for (let unit = 0; unit < lower.length; unit += 1) origins.push(index);
    index += char.length;
  }
  return { folded, origins };
}

// 返回所有不重叠匹配项的起始下标；下标始终基于原文，大小写折叠改变
// 字符串长度时（如 "İ"）退回逐字符折叠，避免替换错位
export function findMatchOffsets(value: string, query: string, matchCase: boolean): number[] {
  if (!query) return [];

  const needle = matchCase ? query : query.toLowerCase();
  const haystack = matchCase ? value : value.toLowerCase();
  const offsets: number[] = [];

  if (haystack.length === value.length) {
    let from = 0;
    while (from <= haystack.length - needle.length) {
      const found = haystack.indexOf(needle, from);
      if (found === -1) break;
      offsets.push(found);
      from = found + needle.length;
    }
    return offsets;
  }

  const { folded, origins } = foldWithOrigins(value);
  const foldedNeedle = foldWithOrigins(query).folded;
  let from = 0;
  while (from <= folded.length - foldedNeedle.length) {
    const found = folded.indexOf(foldedNeedle, from);
    if (found === -1) break;
    offsets.push(origins[found]);
    from = found + foldedNeedle.length;
  }
  return offsets;
}

export function stepMatchIndex(current: number, total: number, delta: -1 | 1): number {
  if (total <= 0) return -1;
  return (current + delta + total) % total;
}

// 替换掉一处后，下一个待处理项是替换结果之后（含折回开头）的第一个匹配项，
// 这样替换文本本身包含查找词时不会原地打转
export function nextMatchIndexAfter(offsets: number[], position: number): number {
  const found = offsets.findIndex((offset) => offset >= position);
  return found === -1 ? (offsets.length > 0 ? 0 : -1) : found;
}

export function replaceAt(
  value: string,
  offsets: number[],
  index: number,
  query: string,
  replacement: string,
): ReplaceEdit | null {
  const start = offsets[index];
  if (start === undefined) return null;

  const end = start + query.length;
  return {
    result: value.slice(0, start) + replacement + value.slice(end),
    replaced: 1,
    selectStart: start,
    selectEnd: end,
    inserted: replacement,
    cursorStart: start,
    cursorEnd: start + replacement.length,
  };
}

// 只重写「第一个匹配项开头 → 最后一个匹配项结尾」之间的文本，
// 既保证整批替换是一次撤销操作，也避免全选时编辑器滚动到顶部
export function replaceEvery(
  value: string,
  offsets: number[],
  query: string,
  replacement: string,
): ReplaceEdit | null {
  const first = offsets[0];
  const last = offsets[offsets.length - 1];
  if (first === undefined || last === undefined) return null;

  const selectStart = first;
  const selectEnd = last + query.length;
  let rewritten = "";
  let consumed = selectStart;

  for (const start of offsets) {
    rewritten += value.slice(consumed, start) + replacement;
    consumed = start + query.length;
  }
  rewritten += value.slice(consumed, selectEnd);

  return {
    result: value.slice(0, selectStart) + rewritten + value.slice(selectEnd),
    replaced: offsets.length,
    selectStart,
    selectEnd,
    inserted: rewritten,
    cursorStart: selectStart,
    cursorEnd: selectStart + replacement.length,
  };
}

// 用编辑器当前选区作为初始查找词：只在选区是单行非空文本时使用
export function findQueryFromSelection(selected: string): string {
  return selected && !selected.includes("\n") ? selected : "";
}
