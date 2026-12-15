import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { CSSProperties, RefObject } from "react";
import { ShFocusable } from "../focus";
import type { ShDirection } from "../focus";
import { CopyView, useCopy } from "./copy-button";
import type { ShCopy, ShCopyTexts } from "./copy-button";

type Copying =
  | {
      /** Puts the code on the clipboard; the copy button in the head, `SECONDARY` on the body. */
      copy: ShCopy;
      /** The copy button's texts; `texts.copy` is its footer text. */
      texts: ShCopyTexts;
    }
  | { copy?: undefined; texts?: undefined };

/** Props of {@link ShCodeBlock}: the code, an optional title and the copy button's pieces, which come together or not at all. */
export type ShCodeBlockProps = Copying & {
  /** The code shown, as written. */
  code: string;
  /** A file name or a language, in the head; the block's name. */
  title?: string;
  /** The block's name when it has no title. */
  label?: string;
  /** Lines shown before the body scrolls; 12 by default. @default 12 */
  lines?: number;
  /** Long lines wrap instead of scrolling sideways. */
  wrap?: boolean;
};

const SIDEWAYS = 32;

function measure(body: HTMLElement, setOverflows: (overflows: boolean) => void) {
  setOverflows(
    body.scrollHeight > body.clientHeight + 1 || body.scrollWidth > body.clientWidth + 1,
  );
}

// Whether the text is taller or wider than the body, read after each render and on resize.
export function useOverflows(ref: RefObject<HTMLElement | null>): boolean {
  const [overflows, setOverflows] = useState(false);
  useLayoutEffect(() => {
    if (ref.current) measure(ref.current, setOverflows);
  });
  useEffect(() => {
    const body = ref.current;
    const Observer = body?.ownerDocument.defaultView?.ResizeObserver;
    if (!body || !Observer) return undefined;
    const observer = new Observer(() => measure(body, setOverflows));
    observer.observe(body);
    return () => observer.disconnect();
  }, [ref]);
  return overflows;
}

// Scrolls by a line or a few characters; false at the end, so the press passes on.
function scrollBody(body: HTMLElement, dir: ShDirection): boolean {
  const down = dir === "up" || dir === "down";
  const by = (dir === "up" || dir === "left" ? -1 : 1) * (down ? lineOf(body) : SIDEWAYS);
  const from = down ? body.scrollTop : body.scrollLeft;
  const end = down ? body.scrollHeight - body.clientHeight : body.scrollWidth - body.clientWidth;
  const to = Math.min(Math.max(from + by, 0), Math.max(end, 0));
  if (Math.abs(to - from) < 1) return false;
  if (down) body.scrollTop = to;
  else body.scrollLeft = to;
  return true;
}

function lineOf(body: HTMLElement): number {
  const style = body.ownerDocument.defaultView?.getComputedStyle(body);
  return Number.parseFloat(style?.lineHeight ?? "") || 20;
}

/**
 * Code or a configuration as written, which the D-pad scrolls when it does not fit.
 *
 * @example
 * <ShCodeBlock title="config.json" code={json} copy={host.copyText} texts={{ copy: "Copy", done: "Copied", failed: "Could not copy" }} />
 */
export function ShCodeBlock(p: ShCodeBlockProps) {
  const body = useRef<HTMLElement>(null);
  const overflows = useOverflows(body);
  const noCopy: ShCopy = () => Promise.resolve(false);
  const copying = useCopy(p.code, p.copy ?? noCopy);
  return (
    <div className="sh-code" role="group" aria-label={p.title ?? p.label}>
      {p.title || p.copy ? (
        <div className="sh-code__head">
          <span className="sh-code__title">{p.title}</span>
          {p.copy ? <CopyView {...copying} texts={p.texts} shape="square" /> : null}
        </div>
      ) : null}
      <ShFocusable
        elementRef={body}
        className="sh-code__body"
        data-sh-wrap={p.wrap ? "true" : undefined}
        style={{ "--sh-code-lines": p.lines ?? 12 } as CSSProperties}
        focusable={overflows}
        onDirection={overflows ? (dir) => scrollBody(body.current as HTMLElement, dir) : undefined}
        onSecondary={p.copy && overflows ? copying.run : undefined}
        secondaryLabel={p.copy && overflows ? p.texts.copy : undefined}
      >
        <pre className="sh-code__text">
          <code>{p.code}</code>
        </pre>
      </ShFocusable>
    </div>
  );
}
