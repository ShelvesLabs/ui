import type { CSSProperties, ReactNode } from "react";

// A sender's icon tile; `bg` sets the tile's background variable.
export function IconTile(p: { className: string; bg?: string; children: ReactNode }) {
  const style = p.bg ? ({ "--sh-icon-bg": p.bg } as CSSProperties) : undefined;
  return (
    <span className={`sh-plugin-icon ${p.className}`} style={style}>
      {p.children}
    </span>
  );
}

// Whether a title is given: absent, null, false and the empty text are not.
export function hasText(node: ReactNode): boolean {
  return node !== undefined && node !== null && node !== false && node !== "";
}
