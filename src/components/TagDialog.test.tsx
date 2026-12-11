import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { TagDialogPanel } from "./TagDialog";

const baseProps = {
  title: "编辑标签",
  initialTags: ["工作", "待办"],
  existingTags: ["工作", "灵感"],
  requireTag: false,
  busy: false,
  onConfirm: vi.fn(),
  onCancel: vi.fn(),
};

describe("TagDialogPanel", () => {
  test("prefills the input with the current tags and offers the other existing tags", () => {
    const markup = renderToStaticMarkup(<TagDialogPanel {...baseProps} />);

    expect(markup).toContain('value="工作, 待办"');
    expect(markup).toContain("编辑标签");
    expect(markup).toContain("灵感");
    expect(markup).not.toContain(">工作</button>");
    expect(markup).toContain("保存");
  });

  test("lets an empty tag list clear the tags of a note", () => {
    const markup = renderToStaticMarkup(<TagDialogPanel {...baseProps} initialTags={[]} />);

    expect(markup).toMatch(/<button[^>]*>保存<\/button>/);
  });

  test("requires at least one tag in add mode", () => {
    const markup = renderToStaticMarkup(
      <TagDialogPanel {...baseProps} initialTags={[]} requireTag />,
    );

    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>保存<\/button>/);
  });

  test("shows the limit hint and blocks saving when a tag is too long", () => {
    const markup = renderToStaticMarkup(
      <TagDialogPanel {...baseProps} initialTags={["标".repeat(25)]} />,
    );

    expect(markup).toContain("单个标签不能超过 24 个字符");
    expect(markup).toMatch(/<button[^>]*disabled=""[^>]*>保存<\/button>/);
  });
});
