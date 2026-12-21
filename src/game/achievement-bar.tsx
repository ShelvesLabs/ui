import type { CSSProperties } from "react";
import { ShFocusable } from "../focus";
import { cx, progressShare } from "../kernel";

/** One achievement a {@link ShAchievementBar} shows as an icon. */
export interface ShAchievementMark {
  /** Tells the marks apart. */
  id: string;
  /** Its name, for assistive technology. */
  name: string;
  /** Its icon; without it a plain mark stands in. */
  image?: string;
  /** Whether the user has unlocked it. */
  achieved: boolean;
  /** How far the user is toward it, from 0 to 1, for one that counts progress and is still locked. */
  progress?: number;
}

/** The client's own class names for the bar, from the host or a client reader, to draw the native
 *  look; any part left out keeps the library's class alone. */
export interface ShAchievementBarClasses {
  root?: string;
  label?: string;
  count?: string;
  track?: string;
  fill?: string;
  icons?: string;
  icon?: string;
}

/** Props of {@link ShAchievementBar}. */
export interface ShAchievementBarProps {
  /** The bar's title ("Achievements"); also its accessible name. */
  label: string;
  /** How many the user has unlocked. */
  unlocked: number;
  /** How many the app has. */
  total: number;
  /** The count in words at the end of the title line ("11 of 35 (31%)"); `11/35` by default. */
  countText?: string;
  /** The achievements to show as icons, in the order given: the caller picks which (the last
   *  unlocked, the nearest ones). */
  marks?: ReadonlyArray<ShAchievementMark>;
  /** The client's class names, for the native look; without them the library draws its own. */
  native?: ShAchievementBarClasses;
  /** A, click, Enter or Space on the bar, which then is a focus stop; without it the bar is not one. */
  onActivate?: () => void;
  /** The footer hint for A. */
  okLabel?: string;
}

function Mark(p: { mark: ShAchievementMark; native?: ShAchievementBarClasses }) {
  const { mark } = p;
  const share =
    mark.achieved || mark.progress === undefined ? undefined : progressShare(mark.progress, 1)[1];
  return (
    <span
      className={cx("sh-achievement-bar__mark", p.native?.icon)}
      data-sh-achieved={mark.achieved ? "true" : undefined}
      role="img"
      aria-label={mark.name}
    >
      {mark.image ? <img src={mark.image} alt="" draggable={false} /> : null}
      {share === undefined ? null : (
        <span
          className="sh-achievement-bar__mark-progress"
          style={{ "--sh-fill": `${share}%` } as CSSProperties}
        />
      )}
    </span>
  );
}

/**
 * How far the user is in an app's achievements: a title with the count, a bar and, optionally, a
 * row of achievement icons, the locked ones dimmed with their own progress under them. With the
 * client's class names in `native` it is drawn in the client's look; without them, in the library's.
 * The data comes from the caller; the bar reads nothing itself.
 */
export function ShAchievementBar(p: ShAchievementBarProps) {
  const total = Math.max(p.total, 0);
  const [now, share] = progressShare(p.unlocked, total);
  const countText = p.countText ?? `${now}/${total}`;
  const native = p.native;
  return (
    <ShFocusable
      className={cx("sh-achievement-bar", native?.root)}
      data-sh-look={native ? "native" : "own"}
      role="group"
      aria-label={p.label}
      focusable={Boolean(p.onActivate)}
      onActivate={p.onActivate}
      okLabel={p.okLabel}
    >
      <span className="sh-achievement-bar__head">
        <span className={cx("sh-achievement-bar__label", native?.label)}>{p.label}</span>
        <span className={cx("sh-achievement-bar__count", native?.count)}>{countText}</span>
      </span>
      <span
        className={cx("sh-achievement-bar__track", native?.track)}
        role="progressbar"
        aria-label={p.label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={now}
        aria-valuetext={countText}
        style={{ "--sh-fill": `${share}%` } as CSSProperties}
      >
        <span className={cx("sh-achievement-bar__fill", native?.fill)} />
      </span>
      {p.marks && p.marks.length > 0 ? (
        <span className={cx("sh-achievement-bar__marks", native?.icons)}>
          {p.marks.map((mark) => (
            <Mark key={mark.id} mark={mark} native={native} />
          ))}
        </span>
      ) : null}
    </ShFocusable>
  );
}
