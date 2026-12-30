import { BUTTON_MARKS, ensureStyles, progressShare } from "../kernel";
import type {
  ShBadgeKind,
  ShDensity,
  ShInputMode,
  ShLook,
  ShMarkButton,
  ShState,
  ShSurface,
} from "../kernel";

export { ensureStyles };
export type { ShBadgeKind, ShDensity, ShInputMode, ShLook, ShMarkButton, ShState, ShSurface };

/** What `h()` takes as a child: a node, text or number, or a list of them; `null`, `undefined` and booleans are skipped. */
export type HChild = Node | string | number | boolean | null | undefined | HChild[];
/** The props of an element made by `h()`: attributes, `style`, `className` and `on*` handlers; `null` for none. */
export type HProps = Record<string, unknown> | null | undefined;

const PROP_ALIASES: Record<string, string> = {
  className: "class",
  htmlFor: "for",
  tabIndex: "tabindex",
};

function setStyle(el: HTMLElement, style: unknown): void {
  if (typeof style === "string") {
    el.style.cssText = style;
    return;
  }
  for (const [key, value] of Object.entries((style ?? {}) as Record<string, unknown>)) {
    if (value == null) continue;
    if (key.startsWith("--")) el.style.setProperty(key, String(value));
    else (el.style as unknown as Record<string, string>)[key] = String(value);
  }
}

function skipProp(name: string, value: unknown): boolean {
  return value == null || value === false || name === "key";
}

function setProp(el: HTMLElement, name: string, value: unknown): void {
  if (skipProp(name, value)) return;
  if (name === "style") return setStyle(el, value);
  if (name === "ref" && typeof value === "function") return void value(el);
  if (/^on[A-Z]/.test(name) && typeof value === "function") {
    el.addEventListener(name.slice(2).toLowerCase(), value as EventListener);
    return;
  }
  el.setAttribute(PROP_ALIASES[name] ?? name, value === true ? "" : String(value));
}

function appendChildren(doc: Document, el: Node, children: HChild[]): void {
  for (const child of children) {
    if (child == null || typeof child === "boolean") continue;
    if (Array.isArray(child)) appendChildren(doc, el, child);
    else el.appendChild(typeof child === "object" ? child : doc.createTextNode(String(child)));
  }
}

/** The element builder: `svg` and `path` make SVG elements, every other tag an HTML one. */
export interface H {
  (tag: "svg" | "path", props?: HProps, ...children: HChild[]): SVGElement;
  (tag: string, props?: HProps, ...children: HChild[]): HTMLElement;
}

/** Returns an `h(tag, props, ...children)` that builds DOM nodes in `doc`. Style values are CSS
 *  strings (`"16px"`): unlike React, numbers get no unit. */
export function createH(doc: Document): H {
  return ((tag: string, props?: HProps, ...children: HChild[]) => {
    // The button marks are drawings: their two tags belong to the SVG namespace.
    const el =
      tag === "svg" || tag === "path"
        ? doc.createElementNS("http://www.w3.org/2000/svg", tag)
        : doc.createElement(tag);
    for (const [name, value] of Object.entries(props ?? {}))
      setProp(el as HTMLElement, name, value);
    appendChildren(doc, el, children);
    return el;
  }) as H;
}

/** `h()` bound to the global document. */
export const h: H = ((tag: string, props?: HProps, ...children: HChild[]) =>
  createH(document)(tag, props, ...children)) as H;

/** Anything shaped like `React.createElement`: the DOM `h`, or React's own. */
export type CreateElement<N> = (type: never, props: never, ...children: never[]) => N;

/** Options of the kit's `row()`. */
export interface KitRowOptions {
  /** The row's name. */
  label: unknown;
  /** A line under the name. */
  description?: unknown;
  /** Content of the icon slot at the row's start. */
  icon?: unknown;
  /** The control at the row's end, such as a switch. */
  control?: unknown;
  /** Separate focus targets after the row; the row then splits like `ShRow` into a horizontal
   *  group holding the main part (which takes `as` and `props`) and these targets. */
  after?: unknown;
  /** Indent level, in steps. */
  indent?: number;
  /** Draws the row faded. */
  dim?: boolean;
  /** Draws the row as selected. */
  selected?: boolean;
  /** The row's state, shown by a mark as well as a color. */
  state?: ShState;
  /** Element type for the row (e.g. the host's focus target); defaults to "div". */
  as?: unknown;
  /** Extra props for that element (onActivate, focusClassName: "sh-focus"...); with `after`, the
   *  class goes to the row and the rest to the main part. */
  props?: Record<string, unknown>;
}

/** Options of the kit's `statusLine()`. */
export interface KitStatusLineOptions {
  /** The state the dot and its mark show. */
  state: ShState;
  /** The line's text. */
  label: unknown;
  /** Plain-text state for the dot's tooltip and assistive tech when `label` is not a string. */
  stateText?: string;
  /** A secondary text after the label. */
  detail?: unknown;
  /** A control at the end of the line. */
  action?: unknown;
}

/** Options of the kit's `progress()`. */
export interface KitProgressOptions {
  /** The bar's name for assistive technology. */
  label: string;
  /** Without a value the bar is indeterminate. */
  value?: number;
  /** 100 by default. @default 100 */
  max?: number;
  /** The progress in words ("12 of 30"). */
  valueText?: string;
}

/** Options of the kit's `toast()`. */
export interface KitToastOptions {
  /** The sender's icon. */
  icon: unknown;
  /** Icon tile background (CSS color or gradient). */
  iconBg?: string;
  /** The sender's name; the heading when there is no title. */
  sender: unknown;
  /** The toast's headline, under the sender. */
  title?: unknown;
  /** The toast's text. */
  body: unknown;
  /** Hidden text read first by assistive technology. */
  announce?: string;
}

/** Options of the kit's `notification()`: the toast's, plus a time and a dismiss control. */
export interface KitNotificationOptions extends Omit<KitToastOptions, "announce"> {
  /** When it arrived, as the caller writes it. */
  time: unknown;
  /** The caller's words when its toast was not shown. */
  notShown?: unknown;
  /** The dismiss control (a circle button named by the caller), after the main part. */
  dismiss?: unknown;
  /** Element type for the main part (e.g. the host's focus target); defaults to "div". */
  as?: unknown;
  /** Extra props for the main part, which is a focus stop by its tab index. */
  props?: Record<string, unknown>;
}

/**
 * Kind and title for `badge()`. As on `ShBadge`, an `extension` badge names its format
 * extension in `title`.
 */
export type KitBadgeArgs =
  | [kind: Exclude<ShBadgeKind, "extension">, title?: string]
  | [kind: "extension", title: string];

function flag(on: boolean | undefined): string | undefined {
  return on ? "true" : undefined;
}

// Whether a title is given: absent, null, false and the empty text are not.
function hasText(node: unknown): boolean {
  return node !== undefined && node !== null && node !== false && node !== "";
}

function tileStyle(bg: string | undefined): Record<string, string> | undefined {
  return bg ? { "--sh-icon-bg": bg } : undefined;
}

/**
 * The components' markup without JSX: `shKit(React.createElement)` returns React elements and
 * `shKit(h)` DOM nodes, with the same classes and attributes.
 */
export function shKit<N>(createElement: CreateElement<N>) {
  const ce = createElement as unknown as (
    type: unknown,
    props: Record<string, unknown> | null,
    ...children: unknown[]
  ) => N;
  const kit = {
    root(
      pluginId: string,
      opts: {
        surface?: ShSurface;
        input?: ShInputMode;
        density?: ShDensity;
        look?: ShLook;
        /** The look the host forces (`host.ui.look.current()`), which wins over `look`. */
        forcedLook?: ShLook | null;
      },
      ...children: unknown[]
    ): N {
      return ce(
        "div",
        {
          className: "sh-root",
          "data-sh-plugin": pluginId,
          "data-sh-surface": opts.surface,
          "data-sh-input": opts.input ?? "gamepad",
          "data-sh-density": opts.density,
          "data-sh-look": opts.forcedLook ?? opts.look,
          "data-sh-look-forced": opts.forcedLook ?? undefined,
        },
        ...children,
      );
    },
    dot(state: ShState, label: string): N {
      return ce("span", {
        className: "sh-dot",
        "data-sh-state": state,
        title: label,
        role: "img",
        "aria-label": label,
      });
    },
    tag(label: unknown, tone = "neutral", filled?: boolean): N {
      return ce(
        "span",
        {
          className: "sh-tag",
          "data-sh-tone": tone,
          "data-sh-filled": filled ? "true" : undefined,
        },
        label,
      );
    },
    badge(label: unknown, ...[kind, title]: KitBadgeArgs): N {
      return ce("span", { className: "sh-badge", "data-sh-kind": kind, title }, label);
    },
    count(value: number | string, tone?: "accent"): N {
      return ce("span", { className: "sh-count", "data-sh-tone": tone }, String(value));
    },
    switch(checked: boolean): N {
      return ce("span", {
        className: "sh-switch",
        "data-sh-on": checked ? "true" : "false",
        "aria-hidden": "true",
      });
    },
    row(o: KitRowOptions): N {
      const text = ce(
        "span",
        { className: "sh-row__text" },
        ce("span", { className: "sh-row__label" }, o.label),
        o.description ? ce("span", { className: "sh-row__desc" }, o.description) : null,
      );
      const { className: extra, ...props } = o.props ?? {};
      const attrs = {
        className: extra ? `sh-row ${String(extra)}` : "sh-row",
        "data-sh-indent": o.indent ? String(Math.min(o.indent, 3)) : undefined,
        "data-sh-dim": flag(o.dim),
        "data-sh-selected": flag(o.selected),
        "data-sh-state": o.state,
      };
      const icon = o.icon ? ce("span", { className: "sh-row__icon" }, o.icon) : null;
      const control = o.control ? ce("span", { className: "sh-row__control" }, o.control) : null;
      if (!o.after) return ce(o.as ?? "div", { ...props, ...attrs }, icon, text, control);
      const main = ce(o.as ?? "div", { ...props, className: "sh-row__main" }, icon, text, control);
      const after = ce("span", { className: "sh-row__after" }, o.after);
      return ce("div", { ...attrs, role: "group" }, main, after);
    },
    statusLine(o: KitStatusLineOptions): N {
      const text = o.stateText ?? (typeof o.label === "string" ? o.label : o.state);
      const dot = { className: "sh-dot", "data-sh-state": o.state, "aria-hidden": "true" };
      const label = ce(
        "span",
        { className: "sh-status__label" },
        ce("span", { ...dot, title: text }),
        text !== o.label ? ce("span", { className: "sh-sr-only" }, text) : null,
        ce("span", null, o.label),
      );
      const detail = o.detail ? ce("span", { className: "sh-status__detail" }, o.detail) : null;
      return ce(
        "div",
        { className: "sh-status", "data-sh-state": o.state },
        ce("div", { className: "sh-status__text" }, label, detail),
        o.action ?? null,
      );
    },
    sectionHeader(o: {
      title: unknown;
      count?: number | string;
      open: boolean;
      icon?: unknown;
      as?: unknown;
      props?: Record<string, unknown>;
    }): N {
      const count = o.count != null ? kit.count(o.count) : null;
      const chevron = ce(
        "span",
        { className: "sh-collapsible__chevron", "aria-hidden": "true" },
        o.open ? "▲" : "▼",
      );
      const icon = o.icon ? ce("span", { className: "sh-row__icon" }, o.icon) : null;
      const attrs = {
        ...o.props,
        className: "sh-collapsible__header",
        "aria-expanded": o.open ? "true" : "false",
      };
      return ce(
        o.as ?? "div",
        attrs,
        icon,
        ce("span", { className: "sh-collapsible__title" }, o.title),
        count,
        chevron,
      );
    },
    /** A loading ring, as `ShSpinner`; without a label it is hidden from assistive technology. */
    spinner(label?: string, size?: "xs" | "sm" | "md" | "lg"): N {
      return ce("span", {
        className: "sh-spinner",
        "data-sh-size": size && size !== "md" ? size : undefined,
        role: label ? "progressbar" : undefined,
        "aria-label": label,
        "aria-hidden": label ? undefined : "true",
      });
    },
    /** A determinate or indeterminate progress bar, as `ShProgress`. */
    progress(o: KitProgressOptions): N {
      const max = o.max ?? 100;
      const known = typeof o.value === "number" && Number.isFinite(o.value);
      const [now, share] = known ? progressShare(o.value as number, max) : [undefined, 0];
      return ce(
        "span",
        {
          className: "sh-progress",
          role: "progressbar",
          "aria-label": o.label,
          "aria-valuemin": "0",
          "aria-valuemax": String(max),
          "aria-valuenow": now === undefined ? undefined : String(now),
          "aria-valuetext": known ? o.valueText : undefined,
          "data-sh-indeterminate": known ? undefined : "true",
          style: known ? { "--sh-fill": `${share}%` } : undefined,
        },
        ce("span", { className: "sh-progress__fill" }),
      );
    },
    /** A line that separates, as `ShHairline`. */
    hairline(o: { weight?: "thin" | "thick"; inset?: boolean; vertical?: boolean } = {}): N {
      return ce("div", {
        className: "sh-hairline",
        role: "separator",
        "aria-orientation": o.vertical ? "vertical" : "horizontal",
        "data-sh-weight": o.weight === "thick" ? "thick" : undefined,
        "data-sh-inset": o.inset ? "true" : undefined,
      });
    },
    /** A keyboard key, as `ShKey`. */
    key(text: string): N {
      return ce("kbd", { className: "sh-key" }, text);
    },
    /** A controller button's mark, as `ShButtonMark`; without a label it is hidden. */
    buttonMark(button: ShMarkButton, label?: string): N {
      const [width, path] = BUTTON_MARKS[button];
      return ce(
        "svg",
        {
          className: "sh-mark",
          viewBox: `0 0 ${width} 24`,
          role: label ? "img" : undefined,
          "aria-label": label,
          "aria-hidden": label ? undefined : "true",
          focusable: "false",
        },
        ce("path", { d: path }),
      );
    },
    /** The column of toasts, a polite live region; the caller places it (class, style). */
    toastStack(o: { className?: string; style?: unknown }, ...toasts: unknown[]): N {
      const className = o.className ? `sh-toast-stack ${o.className}` : "sh-toast-stack";
      return ce("div", { className, style: o.style, "aria-live": "polite" }, ...toasts);
    },
    /** An inert toast, as `ShToast`. */
    toast(o: KitToastOptions): N {
      const icon = ce(
        "span",
        { className: "sh-icon-tile sh-toast__icon", style: tileStyle(o.iconBg) },
        o.icon,
      );
      const text = ce(
        "span",
        { className: "sh-toast__text" },
        o.announce ? ce("span", { className: "sh-sr-only" }, o.announce) : null,
        ce("span", { className: "sh-toast__title" }, hasText(o.title) ? o.title : o.sender),
        ce("span", { className: "sh-toast__body" }, o.body),
      );
      return ce("div", { className: "sh-toast" }, icon, text);
    },
    /** A notification center entry, as `ShNotificationEntry` without a host focusable. */
    notification(o: KitNotificationOptions): N {
      const titled = hasText(o.title);
      const sender = titled
        ? [
            ce("span", { className: "sh-notification__sender" }, o.sender),
            ce("span", { className: "sh-notification__sep", "aria-hidden": "true" }, "·"),
          ]
        : [];
      const meta = ce(
        "span",
        { className: "sh-notification__meta" },
        ...sender,
        ce("span", { className: "sh-notification__time" }, o.time),
      );
      const note = o.notShown
        ? ce("span", { className: "sh-notification__note" }, o.notShown)
        : null;
      const text = ce(
        "span",
        { className: "sh-notification__text" },
        ce("span", { className: "sh-notification__title" }, titled ? o.title : o.sender),
        ce("span", { className: "sh-notification__body" }, o.body),
        meta,
        note,
      );
      const icon = ce(
        "span",
        {
          className: "sh-icon-tile sh-notification__icon",
          style: tileStyle(o.iconBg),
        },
        o.icon,
      );
      const props = { tabIndex: 0, ...o.props, className: "sh-notification__main" };
      const main = ce(o.as ?? "div", props, icon, text);
      return ce("li", { className: "sh-notification", role: "group" }, main, o.dismiss ?? null);
    },
  };
  return kit;
}
