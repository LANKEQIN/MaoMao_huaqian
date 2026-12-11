import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test, vi } from "vitest";
import { FindReplaceBar } from "./FindReplaceBar";

const baseProps = {
  textareaRef: { current: null },
  value: "a cat and a dog",
  onChange: vi.fn(),
  markDirty: vi.fn(),
  onClose: vi.fn(),
  onReplaceOpenChange: vi.fn(),
  focusToken: 0,
};

describe("FindReplaceBar", () => {
  test("shows the match count and hides replace controls by default", () => {
    const markup = renderToStaticMarkup(<FindReplaceBar {...baseProps} replaceOpen={false} />);

    expect(markup).toContain("无结果");
    expect(markup).not.toContain("全部替换");
    expect(markup).toContain("区分大小写");
    expect(markup).toContain("下一个匹配项");
  });

  test("shows replace controls when replace mode is open", () => {
    const markup = renderToStaticMarkup(<FindReplaceBar {...baseProps} replaceOpen />);

    expect(markup).toContain("替换为");
    expect(markup).toContain("全部替换");
  });
});
