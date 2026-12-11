import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { BatchActionBar } from "./BatchActionBar";

const baseProps = {
  selectedCount: 3,
  allSelected: false,
  categories: ["工作", "生活"],
  busy: false,
  onSelectAllToggle: vi.fn(),
  onMoveTo: vi.fn(),
  onAddTags: vi.fn(),
  onDelete: vi.fn(),
  onDone: vi.fn(),
};

describe("BatchActionBar", () => {
  test("shows the selection count and the bulk actions", () => {
    const markup = renderToStaticMarkup(<BatchActionBar {...baseProps} />);

    expect(markup).toContain("已选 3 篇");
    expect(markup).toContain("全选");
    expect(markup).toContain("移动到分类…");
    expect(markup).toContain("添加标签…");
    expect(markup).toContain("删除");
    expect(markup).toContain("完成");
  });

  test("offers deselect-all once everything is selected", () => {
    const markup = renderToStaticMarkup(<BatchActionBar {...baseProps} allSelected />);

    expect(markup).toContain("全不选");
    expect(markup).not.toContain(">全选<");
  });

  test("disables actions that need a selection when nothing is selected", () => {
    const markup = renderToStaticMarkup(<BatchActionBar {...baseProps} selectedCount={0} />);
    const button = (label: string) =>
      markup.match(new RegExp(`<button[^>]*>${label}</button>`))?.[0] ?? "";

    expect(button("移动到分类…")).toContain("disabled");
    expect(button("添加标签…")).toContain("disabled");
    expect(button("删除")).toContain("disabled");
    expect(button("完成")).not.toContain('disabled=""');
  });
});
