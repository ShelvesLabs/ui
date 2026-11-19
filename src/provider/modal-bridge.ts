import { createElement } from "react";
import type { ReactElement } from "react";
import { ShContextBridge } from "./provider";
import type { ShContextValue } from "./provider";

/**
 * Shows `element` through the host's `dialogs.open`, keeping the library context; library markup
 * (`native` false) gets a scoped root so its styles apply. False when the host has no modal stack.
 */
export function openInHostModal(
  ctx: ShContextValue,
  element: ReactElement,
  native: boolean,
): boolean {
  const open = ctx.ui.dialogs?.open;
  if (!open) return false;
  const content = native
    ? element
    : createElement(
        "div",
        {
          "data-sh-plugin": ctx.pluginId ?? "",
          "data-sh-surface": "modal",
          "data-sh-input": ctx.input,
          "data-sh-density": ctx.density,
        },
        element,
      );
  open(createElement(ShContextBridge, { value: ctx }, content));
  return true;
}
