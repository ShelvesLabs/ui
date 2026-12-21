import { Fragment } from "react";
import type { CSSProperties, ReactNode } from "react";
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
  /** A locked one the app hides: drawn as a question mark, its icon left out. `name` then says what
   *  the caller wants read aloud ("Hidden achievement"). */
  hidden?: boolean;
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
   *  unlocked, the nearest ones). A thin line parts the unlocked ones from the locked ones. */
  marks?: ReadonlyArray<ShAchievementMark>;
  /** The client's class names, for the native look; without them the library draws its own. */
  native?: ShAchievementBarClasses;
  /** `block` (the default) stacks the title line, the bar and the icons; `strip` puts the icons and,
   *  at the end, the count over a short bar on one line, to sit glued under a card or a row. */
  layout?: "block" | "strip";
  /** A short text beside the icons in the block layout ("Last 3 you got, then the closest"). */
  hint?: ReactNode;
  /** A, click, Enter or Space on the bar, which then is a focus stop; without it the bar is not one. */
  onActivate?: () => void;
  /** The footer hint for A. */
  okLabel?: string;
}

const isHidden = (mark: ShAchievementMark) => mark.hidden === true && !mark.achieved;

// The share of the way to a locked one that counts progress, in percent; undefined for any other.
function shareOf(mark: ShAchievementMark): number | undefined {
  if (mark.achieved || isHidden(mark) || mark.progress === undefined) return undefined;
  return progressShare(mark.progress, 1)[1];
}

// What the mark holds: a question mark for a hidden one, else its icon when it has one.
function Face(p: { mark: ShAchievementMark }) {
  if (isHidden(p.mark)) return <span aria-hidden="true">?</span>;
  return p.mark.image ? <img src={p.mark.image} alt="" draggable={false} /> : null;
}

function Progress(p: { share: number | undefined }) {
  if (p.share === undefined) return null;
  return (
    <span
      className="sh-achievement-bar__mark-progress"
      style={{ "--sh-fill": `${p.share}%` } as CSSProperties}
    />
  );
}

function Mark(p: { mark: ShAchievementMark; native?: ShAchievementBarClasses }) {
  const { mark } = p;
  return (
    <span
      className={cx("sh-achievement-bar__mark", p.native?.icon)}
      data-sh-achieved={mark.achieved ? "true" : undefined}
      data-sh-hidden={isHidden(mark) ? "true" : undefined}
      role="img"
      aria-label={mark.name}
    >
      <Face mark={mark} />
      <Progress share={shareOf(mark)} />
    </span>
  );
}

// The icons, with a thin line where the unlocked ones give way to the locked ones, or back.
function MarkList(p: {
  marks: ReadonlyArray<ShAchievementMark>;
  native?: ShAchievementBarClasses;
}) {
  if (p.marks.length === 0) return null;
  return (
    <span className={cx("sh-achievement-bar__marks", p.native?.icons)}>
      {p.marks.map((mark, at) => (
        <Fragment key={mark.id}>
          {at > 0 && p.marks[at - 1]?.achieved !== mark.achieved ? (
            <span className="sh-achievement-bar__divider" aria-hidden="true" />
          ) : null}
          <Mark mark={mark} native={p.native} />
        </Fragment>
      ))}
    </span>
  );
}

// The hint, which only the block layout shows.
const hintOf = (p: ShAchievementBarProps): ReactNode => (p.layout === "strip" ? null : p.hint);

function Hint(p: { hint: ReactNode }) {
  return p.hint == null ? null : <span className="sh-achievement-bar__hint">{p.hint}</span>;
}

// The icons and, in the block layout, the hint beside them.
function Marks(p: ShAchievementBarProps) {
  const marks = p.marks ?? [];
  const hint = hintOf(p);
  if (marks.length === 0 && hint == null) return null;
  return (
    <span className="sh-achievement-bar__row">
      <MarkList marks={marks} native={p.native} />
      <Hint hint={hint} />
    </span>
  );
}

function Count(p: { props: ShAchievementBarProps; now: number; total: number; share: number }) {
  const { props, now, total, share } = p;
  const countText = props.countText ?? `${now}/${total}`;
  const native = props.native;
  return (
    <>
      <span className="sh-achievement-bar__head">
        <span className={cx("sh-achievement-bar__label", native?.label)}>{props.label}</span>
        <span className={cx("sh-achievement-bar__count", native?.count)}>{countText}</span>
      </span>
      <span
        className={cx("sh-achievement-bar__track", native?.track)}
        role="progressbar"
        aria-label={props.label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={now}
        aria-valuetext={countText}
        style={{ "--sh-fill": `${share}%` } as CSSProperties}
      >
        <span className={cx("sh-achievement-bar__fill", native?.fill)} />
      </span>
    </>
  );
}

/**
 * How far the user is in an app's achievements: a title with the count, a bar and, optionally, a
 * row of achievement icons, the locked ones dimmed with their own progress under them and the hidden
 * ones as a question mark. In the `strip` layout the icons come first and the count with a short bar
 * at the end, on one line. With the client's class names in `native` it is drawn in the client's
 * look; without them, in the library's. The data comes from the caller; the bar reads nothing itself.
 */
export function ShAchievementBar(p: ShAchievementBarProps) {
  const total = Math.max(p.total, 0);
  const [now, share] = progressShare(p.unlocked, total);
  const strip = p.layout === "strip";
  const count = <Count props={p} now={now} total={total} share={share} />;
  return (
    <ShFocusable
      className={cx("sh-achievement-bar", p.native?.root)}
      data-sh-look={p.native ? "native" : "own"}
      data-sh-layout={strip ? "strip" : undefined}
      role="group"
      aria-label={p.label}
      focusable={Boolean(p.onActivate)}
      onActivate={p.onActivate}
      okLabel={p.okLabel}
    >
      {strip ? (
        <>
          <Marks {...p} />
          <span className="sh-achievement-bar__end">{count}</span>
        </>
      ) : (
        <>
          {count}
          <Marks {...p} />
        </>
      )}
    </ShFocusable>
  );
}
