import { useEffect, useMemo, useRef, useState } from "react";
import type { KeyboardEvent, MouseEvent, RefObject } from "react";
import { useTranslation } from "react-i18next";
import {
  findMatchOffsets,
  findQueryFromSelection,
  nextMatchIndexAfter,
  replaceAt,
  replaceEvery,
  stepMatchIndex,
  type ReplaceEdit,
} from "../features/editor/findReplace";
import { showToast } from "./Toast";

interface FindReplaceBarProps {
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (next: string) => void;
  markDirty: () => void;
  replaceOpen: boolean;
  onReplaceOpenChange: (open: boolean) => void;
  onClose: () => void;
  // 每次按 Ctrl+F / Ctrl+H 时自增，用于把焦点和选区还给查找框
  focusToken: number;
}

const iconButtonClass =
  "w-6 h-6 shrink-0 flex items-center justify-center rounded-md text-ink-ghost hover:text-ink-faint hover:bg-paper-warm transition-colors cursor-pointer";
const activeButtonClass =
  "w-6 h-6 shrink-0 flex items-center justify-center rounded-md text-bamboo bg-bamboo-mist/40 hover:bg-bamboo-mist transition-colors cursor-pointer";
const inputClass =
  "h-6 min-w-0 px-2 text-[12px] text-ink-soft bg-paper-warm/70 rounded-md placeholder:text-ink-ghost/50";

let measureContext: CanvasRenderingContext2D | null = null;

// 点击栏内按钮时不抢走输入框焦点，保证之后仍可直接按 Enter 跳到下一项
function keepFocus(event: MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
}

// textarea 没法把某段文字滚动到可见区域，这里按「行高 × 之前的内容占几行」估算位置
function scrollTextareaToOffset(textarea: HTMLTextAreaElement, text: string, offset: number) {
  const style = getComputedStyle(textarea);
  const lineHeight = parseFloat(style.lineHeight);
  if (!lineHeight) return;

  const availableWidth =
    textarea.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  measureContext ??= document.createElement("canvas").getContext("2d");
  if (measureContext) measureContext.font = style.font;

  const linesBefore = text.slice(0, text.lastIndexOf("\n", offset - 1) + 1).split("\n");
  let top = parseFloat(style.paddingTop);
  for (const line of linesBefore) {
    const rows =
      measureContext && availableWidth > 0 && line
        ? Math.max(1, Math.ceil(measureContext.measureText(line).width / availableWidth))
        : 1;
    top += rows * lineHeight;
  }

  const viewTop = textarea.scrollTop;
  if (top < viewTop || top + lineHeight > viewTop + textarea.clientHeight) {
    textarea.scrollTop = Math.max(0, top - textarea.clientHeight / 2);
  }
}

export function FindReplaceBar({
  textareaRef,
  value,
  onChange,
  markDirty,
  replaceOpen,
  onReplaceOpenChange,
  onClose,
  focusToken,
}: FindReplaceBarProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState(() => {
    const textarea = textareaRef.current;
    if (!textarea) return "";
    return findQueryFromSelection(value.slice(textarea.selectionStart, textarea.selectionEnd));
  });
  const [replacement, setReplacement] = useState("");
  const [matchCase, setMatchCase] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const findInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const offsets = useMemo(
    () => findMatchOffsets(value, query, matchCase),
    [value, query, matchCase],
  );
  const total = offsets.length;
  const currentIndex = total === 0 ? -1 : Math.min(Math.max(activeIndex, 0), total - 1);

  // 把第 index 个匹配项设为编辑器选区并滚动到可见位置
  const revealMatch = (targetOffsets: number[], index: number, text: string) => {
    const textarea = textareaRef.current;
    const start = targetOffsets[index];
    if (!textarea || start === undefined) return;

    textarea.setSelectionRange(start, start + query.length);
    scrollTextareaToOffset(textarea, text, start);
  };

  const goTo = (delta: -1 | 1) => {
    if (total === 0) return;
    const next = stepMatchIndex(currentIndex, total, delta);
    setActiveIndex(next);
    revealMatch(offsets, next, value);
  };

  const handleQueryChange = (next: string) => {
    setQuery(next);
    setActiveIndex(0);
    revealMatch(findMatchOffsets(value, next, matchCase), 0, value);
  };

  const handleMatchCaseChange = () => {
    const next = !matchCase;
    setMatchCase(next);
    setActiveIndex(0);
    revealMatch(findMatchOffsets(value, query, next), 0, value);
  };

  // 走 execCommand 以保留原生撤销栈：Ctrl+Z 可撤销替换
  const commitReplace = (edit: ReplaceEdit, targetOffsets: number[], targetIndex: number) => {
    const textarea = textareaRef.current;
    if (!textarea || textarea.disabled) return;

    textarea.focus();
    textarea.setSelectionRange(edit.selectStart, edit.selectEnd);
    document.execCommand("insertText", false, edit.inserted);
    onChange(edit.result);
    markDirty();

    requestAnimationFrame(() => {
      if (targetIndex >= 0 && targetOffsets.length > 0) {
        revealMatch(targetOffsets, targetIndex, edit.result);
      } else {
        textarea.setSelectionRange(edit.cursorStart, edit.cursorEnd);
        scrollTextareaToOffset(textarea, edit.result, edit.cursorStart);
      }
      (replaceInputRef.current ?? findInputRef.current)?.focus();
    });
  };

  const handleReplace = () => {
    const edit = replaceAt(value, offsets, currentIndex, query, replacement);
    if (!edit) return;

    const nextOffsets = findMatchOffsets(edit.result, query, matchCase);
    const nextIndex = nextMatchIndexAfter(nextOffsets, edit.cursorEnd);
    setActiveIndex(Math.max(nextIndex, 0));
    commitReplace(edit, nextOffsets, nextIndex);
  };

  const handleReplaceAll = () => {
    const edit = replaceEvery(value, offsets, query, replacement);
    if (!edit) {
      showToast(t("findReplace.replacedNone", { defaultValue: "没有可替换的内容" }), "info");
      return;
    }

    setActiveIndex(0);
    commitReplace(edit, findMatchOffsets(edit.result, query, matchCase), 0);
    showToast(
      t("findReplace.replacedAll", {
        count: edit.replaced,
        defaultValue: "已替换 {{count}} 处",
      }),
      "info",
    );
  };

  useEffect(() => {
    const input = findInputRef.current;
    input?.focus();
    input?.select();
  }, [focusToken]);

  useEffect(() => {
    revealMatch(offsets, 0, value);
    return () => textareaRef.current?.focus();
  }, []);

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;

    event.preventDefault();
    if (event.currentTarget === replaceInputRef.current) {
      if (event.ctrlKey) handleReplaceAll();
      else handleReplace();
    } else {
      goTo(event.shiftKey ? -1 : 1);
    }
  };

  return (
    <div className="px-4 pt-2 pb-1.5 shrink-0 border-b border-paper-deep/15 flex flex-col gap-1.5">
      <div className="flex items-center gap-1">
        <input
          ref={findInputRef}
          type="text"
          value={query}
          onChange={(event) => handleQueryChange(event.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder={t("findReplace.findPlaceholder", { defaultValue: "查找" })}
          aria-label={t("findReplace.findPlaceholder", { defaultValue: "查找" })}
          className={`${inputClass} flex-1`}
        />
        <span
          className={`text-[11px] font-mono tabular-nums shrink-0 ${
            total > 0 ? "text-ink-ghost" : query ? "text-red-400" : "text-ink-ghost"
          }`}
        >
          {total > 0
            ? t("findReplace.matchCount", {
                current: currentIndex + 1,
                total,
                defaultValue: "{{current}} / {{total}}",
              })
            : t("findReplace.noResults", { defaultValue: "无结果" })}
        </span>

        <button
          type="button"
          onMouseDown={keepFocus}
          aria-pressed={matchCase}
          aria-label={t("findReplace.caseSensitive", { defaultValue: "区分大小写" })}
          title={t("findReplace.caseSensitive", { defaultValue: "区分大小写" })}
          onClick={handleMatchCaseChange}
          className={matchCase ? activeButtonClass : iconButtonClass}
        >
          <span className="text-[11px] font-medium">Aa</span>
        </button>

        <button
          type="button"
          onMouseDown={keepFocus}
          aria-label={t("findReplace.previous", { defaultValue: "上一个匹配项" })}
          title={t("findReplace.previous", { defaultValue: "上一个匹配项" })}
          onClick={() => goTo(-1)}
          disabled={total === 0}
          className={iconButtonClass}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M18 15l-6-6-6 6" />
          </svg>
        </button>

        <button
          type="button"
          onMouseDown={keepFocus}
          aria-label={t("findReplace.next", { defaultValue: "下一个匹配项" })}
          title={t("findReplace.next", { defaultValue: "下一个匹配项" })}
          onClick={() => goTo(1)}
          disabled={total === 0}
          className={iconButtonClass}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>

        <button
          type="button"
          onMouseDown={keepFocus}
          aria-expanded={replaceOpen}
          aria-label={t("findReplace.toggleReplace", { defaultValue: "替换（Ctrl+H）" })}
          title={t("findReplace.toggleReplace", { defaultValue: "替换（Ctrl+H）" })}
          onClick={() => onReplaceOpenChange(!replaceOpen)}
          className={replaceOpen ? activeButtonClass : iconButtonClass}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 8l5-5 5 5" />
            <path d="M7 16l5 5 5-5" />
          </svg>
        </button>

        <button
          type="button"
          onMouseDown={keepFocus}
          aria-label={t("findReplace.close", { defaultValue: "关闭查找与替换" })}
          title={t("findReplace.close", { defaultValue: "关闭查找与替换" })}
          onClick={onClose}
          className={iconButtonClass}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {replaceOpen && (
        <div className="flex items-center gap-1">
          <input
            ref={replaceInputRef}
            type="text"
            value={replacement}
            onChange={(event) => setReplacement(event.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder={t("findReplace.replacePlaceholder", { defaultValue: "替换为" })}
            aria-label={t("findReplace.replacePlaceholder", { defaultValue: "替换为" })}
            className={`${inputClass} flex-1`}
          />
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={handleReplace}
            disabled={total === 0}
            className="h-6 px-2.5 shrink-0 text-[12px] text-ink-faint hover:text-ink-soft rounded-md hover:bg-paper-warm transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {t("findReplace.replace", { defaultValue: "替换" })}
          </button>
          <button
            type="button"
            onMouseDown={keepFocus}
            onClick={handleReplaceAll}
            disabled={total === 0}
            className="h-6 px-2.5 shrink-0 text-[12px] text-cloud bg-bamboo hover:bg-bamboo-light rounded-md font-medium transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
          >
            {t("findReplace.replaceAll", { defaultValue: "全部替换" })}
          </button>
        </div>
      )}
    </div>
  );
}
