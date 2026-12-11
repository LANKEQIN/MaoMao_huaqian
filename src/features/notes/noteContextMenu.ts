import { t, type TFunction } from "i18next";

export type NoteContextMenuAction = "pin" | "tags" | "export" | "move" | "delete";

export interface NoteContextMenuItem {
  action: NoteContextMenuAction;
  label: string;
  tone?: "danger";
}

/** `pinned` 为目标笔记当前的置顶状态，决定菜单项显示「置顶」还是「取消置顶」 */
export function getNoteContextMenuItems(
  translate: TFunction = t,
  pinned = false,
): NoteContextMenuItem[] {
  return [
    {
      action: "pin",
      label: pinned
        ? translate("noteMenu.unpin", { defaultValue: "取消置顶" })
        : translate("noteMenu.pin", { defaultValue: "置顶笔记" }),
    },
    {
      action: "tags",
      label: translate("noteMenu.tags", { defaultValue: "编辑标签…" }),
    },
    {
      action: "export",
      label: translate("noteMenu.export", { defaultValue: "导出 Markdown" }),
    },
    {
      action: "move",
      label: translate("noteMenu.moveToCategory", { defaultValue: "移动到分类…" }),
    },
    {
      action: "delete",
      label: translate("noteMenu.delete", { defaultValue: "删除笔记" }),
      tone: "danger",
    },
  ];
}
