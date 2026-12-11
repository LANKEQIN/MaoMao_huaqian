import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { checkTagLimit, parseTagInput } from "../features/notes/tags";

interface TagDialogPanelProps {
  title: string;
  initialTags: string[];
  /** 库里已有的标签，点一下即可填入输入框 */
  existingTags: string[];
  /** 追加模式下必须至少输入一个标签才能确认 */
  requireTag: boolean;
  busy: boolean;
  onConfirm: (tags: string[]) => void;
  onCancel: () => void;
}

/** 标签编辑面板：输入框内容实时拆成标签，回车或点「保存」确认 */
export function TagDialogPanel({
  title,
  initialTags,
  existingTags,
  requireTag,
  busy,
  onConfirm,
  onCancel,
}: TagDialogPanelProps) {
  const { t } = useTranslation();
  const [input, setInput] = useState(() => initialTags.join(", "));
  const tags = useMemo(() => parseTagInput(input), [input]);
  const issue = checkTagLimit(tags);
  const canConfirm = !busy && !issue && (!requireTag || tags.length > 0);
  // 已经在输入框里的标签不再重复提示
  const suggestions = existingTags.filter((name) => !tags.includes(name));

  return (
    <div
      className="w-[420px] max-w-[calc(100vw-32px)] flex flex-col bg-cloud border border-paper-deep/50 rounded-xl shadow-xl animate-menu-enter font-body"
      onKeyDown={(event) => {
        // 输入法选字时的回车不触发保存
        if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
        event.preventDefault();
        if (canConfirm) onConfirm(tags);
      }}
    >
      <div className="flex items-center justify-between px-4 h-11 border-b border-paper-deep/25 shrink-0">
        <h2 className="text-[13px] font-display font-medium text-ink-soft">{title}</h2>
        <button
          type="button"
          onClick={onCancel}
          disabled={busy}
          className="w-7 h-7 flex items-center justify-center rounded-lg text-ink-ghost hover:text-ink-soft hover:bg-paper-warm transition-colors cursor-pointer disabled:opacity-30"
          aria-label={t("common.close", { defaultValue: "关闭" })}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>
      </div>

      <div className="px-4 pt-3 pb-4 space-y-3">
        <input
          type="text"
          autoFocus
          value={input}
          disabled={busy}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t("tags.inputPlaceholder", { defaultValue: "输入标签，用逗号分隔…" })}
          className="w-full px-2.5 h-8 rounded-lg text-[12px] font-body text-ink bg-paper-warm/80 border border-paper-deep/40 focus:border-bamboo/30 placeholder:text-ink-ghost/60"
        />

        {issue && (
          <p className="text-[11px] text-red-400">
            {issue === "tooLong"
              ? t("tags.tooLong", { defaultValue: "单个标签不能超过 24 个字符" })
              : t("tags.tooMany", { defaultValue: "每篇笔记最多 12 个标签" })}
          </p>
        )}

        {suggestions.length > 0 && (
          <div className="space-y-1.5">
            <div className="text-[10.5px] text-ink-ghost">
              {t("tags.existing", { defaultValue: "点击已有的标签可直接添加" })}
            </div>
            <div className="flex flex-wrap gap-1">
              {suggestions.map((name) => (
                <button
                  key={name}
                  type="button"
                  disabled={busy}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() =>
                    setInput((current) => (current.trim() ? `${current}, ${name}` : name))
                  }
                  className="px-2 py-0.5 rounded-full text-[11px] text-bamboo bg-bamboo-mist/70 hover:bg-bamboo/20 transition-colors cursor-pointer disabled:opacity-40"
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-end gap-1.5 pt-1">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="px-3 h-8 rounded-lg text-[11px] text-ink-faint hover:text-ink-soft hover:bg-paper-warm transition-colors cursor-pointer"
          >
            {t("common.cancel", { defaultValue: "取消" })}
          </button>
          <button
            type="button"
            onClick={() => {
              if (canConfirm) onConfirm(tags);
            }}
            disabled={!canConfirm}
            className="px-4 h-8 rounded-lg text-[11px] text-cloud bg-bamboo hover:bg-bamboo-light transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {t("common.save", { defaultValue: "保存" })}
          </button>
        </div>
      </div>
    </div>
  );
}

interface TagDialogProps {
  title: string;
  initialTags: string[];
  existingTags: string[];
  /** 为 true 时是「给笔记追加标签」，空标签不可确认 */
  mode: "edit" | "add";
  onConfirm: (tags: string[]) => Promise<void>;
  onClose: () => void;
}

export function TagDialog({
  title,
  initialTags,
  existingTags,
  mode,
  onConfirm,
  onClose,
}: TagDialogProps) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const confirm = async (tags: string[]) => {
    setBusy(true);
    try {
      await onConfirm(tags);
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/20 backdrop-blur-[1px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <TagDialogPanel
        title={title}
        initialTags={initialTags}
        existingTags={existingTags}
        requireTag={mode === "add"}
        busy={busy}
        onConfirm={confirm}
        onCancel={onClose}
      />
    </div>,
    document.body,
  );
}
