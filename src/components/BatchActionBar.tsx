import { useState } from "react";
import { useTranslation } from "react-i18next";

interface BatchActionBarProps {
  selectedCount: number;
  allSelected: boolean;
  categories: string[];
  busy: boolean;
  onSelectAllToggle: () => void;
  onMoveTo: (category: string) => void;
  onAddTags: () => void;
  onDelete: () => void;
  onDone: () => void;
}

const actionButton =
  "px-2 h-7 rounded-lg text-[11px] font-body transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed";

/** 批量模式下的侧栏操作栏：选择统计 + 移动分类 / 加标签 / 删除 */
export function BatchActionBar({
  selectedCount,
  allSelected,
  categories,
  busy,
  onSelectAllToggle,
  onMoveTo,
  onAddTags,
  onDelete,
  onDone,
}: BatchActionBarProps) {
  const { t } = useTranslation();
  const [pickingCategory, setPickingCategory] = useState(false);

  if (pickingCategory) {
    return (
      <div className="rounded-lg border border-bamboo/15 bg-bamboo/8 px-2 py-1.5 animate-menu-enter">
        <div className="flex items-center gap-1.5 pb-1 mb-1 border-b border-bamboo/10">
          <button
            type="button"
            disabled={busy}
            onClick={() => setPickingCategory(false)}
            className="flex items-center gap-1 text-[11px] text-ink-ghost hover:text-bamboo transition-colors cursor-pointer disabled:opacity-40"
          >
            <svg
              width="10"
              height="10"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
            {t("batch.moveTitle", { defaultValue: "移动到分类" })}
          </button>
        </div>
        <div className="max-h-[40vh] overflow-y-auto">
          <button
            type="button"
            disabled={busy}
            onClick={() => onMoveTo("")}
            className="w-full text-left px-2 py-1 rounded-md text-[11.5px] text-ink-soft hover:bg-bamboo-mist/60 hover:text-bamboo transition-colors cursor-pointer"
          >
            {t("main.category.uncategorized", { defaultValue: "未分类" })}
          </button>
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              disabled={busy}
              onClick={() => onMoveTo(category)}
              className="w-full text-left px-2 py-1 rounded-md text-[11.5px] text-ink-soft hover:bg-bamboo-mist/60 hover:text-bamboo transition-colors cursor-pointer"
            >
              {category}
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-bamboo/15 bg-bamboo/8 px-2 py-1.5 space-y-1 animate-menu-enter">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-bamboo font-medium">
          {t("batch.selectedCount", {
            count: selectedCount,
            defaultValue: "已选 {{count}} 篇",
          })}
        </span>
        <button
          type="button"
          disabled={busy}
          onClick={onSelectAllToggle}
          className="text-[10.5px] text-ink-ghost hover:text-bamboo transition-colors cursor-pointer disabled:opacity-40"
        >
          {allSelected
            ? t("batch.deselectAll", { defaultValue: "全不选" })
            : t("batch.selectAll", { defaultValue: "全选" })}
        </button>
      </div>
      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={busy || selectedCount === 0}
          onClick={() => setPickingCategory(true)}
          className={`${actionButton} text-ink-faint hover:text-bamboo hover:bg-bamboo-mist/60`}
        >
          {t("batch.moveToCategory", { defaultValue: "移动到分类…" })}
        </button>
        <button
          type="button"
          disabled={busy || selectedCount === 0}
          onClick={onAddTags}
          className={`${actionButton} text-ink-faint hover:text-bamboo hover:bg-bamboo-mist/60`}
        >
          {t("batch.addTags", { defaultValue: "添加标签…" })}
        </button>
        <button
          type="button"
          disabled={busy || selectedCount === 0}
          onClick={onDelete}
          className={`${actionButton} text-red-400 hover:bg-danger-bg hover:text-red-500`}
        >
          {t("batch.delete", { defaultValue: "删除" })}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onDone}
          className={`${actionButton} ml-auto text-cloud bg-bamboo hover:bg-bamboo-light`}
        >
          {t("batch.done", { defaultValue: "完成" })}
        </button>
      </div>
    </div>
  );
}
