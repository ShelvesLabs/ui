import type { ReactNode } from "react";
import { ShIconTile } from "../media";

type Tone = "accent" | "update";

/** A mark on an icon: a state, a count, or a short text, always with its meaning in words. */
export type ShIconMark = {
  /** The mark's meaning in words: the tooltip, and the name a control says with `nameWithMark`. */
  label: string;
} & (
  | {
      /** Failure, attention, an update ready or turned off: a dot, or the count's color when a
       *  count comes with `update` or `off`. */
      state: "danger" | "warning" | "update" | "off";
      /** A count drawn with the state. */
      count?: number;
      /** The highest count drawn, `max+` above it; 9, or 99 on a tile, by default. */
      max?: number;
    }
  | {
      count: number;
      max?: number;
      /** The color of a count or a text; the accent by default. */
      tone?: Tone;
    }
  | {
      /** A short text instead of a count ("new"); one longer than four letters is not drawn. */
      text: string;
      tone?: Tone;
    }
);

/** Props of {@link ShMarkedIcon}. */
export interface ShMarkedIconProps {
  /** The icon the mark sits on. */
  icon: ReactNode;
  /** `strip` is the client's tab strip (24 px), `tile` an icon tile, `icon` a row's icon (the
   *  default). */
  size?: "strip" | "tile" | "icon";
  /** The tile's background, at the `tile` size. */
  background?: string;
  /** The mark; without one the icon is drawn alone. */
  mark?: ShIconMark;
  /** The control holding the icon says the label in its own name (see `nameWithMark`), so the
   *  label stays the mark's tooltip and is not repeated as hidden text. */
  labelInName?: boolean;
}

/** A control's name with the label of the mark on its icon: "Weather, 3 unread". */
export const nameWithMark = (
  name: string,
  mark?: {
    /** The mark's meaning in words. */
    label: string;
  } | null,
): string => (mark ? `${name}, ${mark.label}` : name);

// The state drawn as a dot. Danger and warning win over a count: the label says both.
function dotOf(mark: ShIconMark) {
  if (!("state" in mark)) return undefined;
  const count = mark.count;
  if (count === undefined || count <= 0 || mark.state === "danger" || mark.state === "warning")
    return mark.state;
  return undefined;
}

function pillOf(mark: ShIconMark, size: string): ReactNode {
  let text: string;
  if ("count" in mark && mark.count !== undefined) {
    if (mark.count <= 0) return null;
    const max = mark.max || (size === "tile" ? 99 : 9);
    text = mark.count > max ? `${max}+` : String(mark.count);
  } else {
    text = "text" in mark ? mark.text : "";
    // Longer texts are not drawn, never cut; a row's icon has room for no text.
    if (!text || text.length > 4 || size === "icon") return null;
  }
  const tone = "state" in mark ? mark.state : ("tone" in mark && mark.tone) || "accent";
  return (
    <span className="sh-count sh-marked-icon__mark" data-sh-tone={tone} title={mark.label}>
      {text}
    </span>
  );
}

/**
 * An icon with a mark in its top end corner; the mark's label follows the icon as hidden text. In
 * a tab the plugin draws itself, the icon goes in a root on the `strip` surface at the `strip`
 * size with `labelInName`, and the tab's title is `nameWithMark(title, mark)`.
 */
export function ShMarkedIcon(p: ShMarkedIconProps) {
  const size = p.size ?? "icon";
  const dot = p.mark && dotOf(p.mark);
  let icon = p.icon;
  if (size === "tile") icon = <ShIconTile icon={p.icon} background={p.background} />;
  // The dot's ring is cut out of a tab's icon, so the tab's own background shows in every state.
  else if (size === "strip")
    icon = (
      <span className="sh-marked-icon__icon" data-sh-cut={dot ? "" : undefined}>
        {p.icon}
      </span>
    );
  return (
    <span className="sh-marked-icon" data-sh-size={size}>
      {icon}
      {p.mark ? (
        <>
          <span className="sh-marked-icon__corner" aria-hidden="true">
            {dot ? (
              <span
                className="sh-dot sh-marked-icon__mark"
                data-sh-state={dot}
                title={p.mark.label}
              />
            ) : (
              pillOf(p.mark, size)
            )}
          </span>
          {p.labelInName ? null : <span className="sh-sr-only">{p.mark.label}</span>}
        </>
      ) : null}
    </span>
  );
}
