import type { CSSProperties, ReactNode } from "react";

/** Props of {@link ShPicturePreview}. */
export interface ShPicturePreviewProps {
  /** The picture's size in pixels, which gives the frame its ratio (1080 by 1920). */
  width: number;
  /** The picture's height in pixels. */
  height: number;
  /** What the picture holds, such as a canvas or an image of it, drawn to fill the frame. */
  children: ReactNode;
  /** The preview's name ("Picture, 9:16"). */
  label: string;
  /** The most height the frame takes, in px; its place's width bounds it too. */
  maxHeight?: number;
}

/** A picture's preview at the picture's own ratio, as large as its place allows. */
export function ShPicturePreview(p: ShPicturePreviewProps) {
  const style = {
    "--sh-preview-ratio": `${p.width} / ${p.height}`,
    "--sh-preview-max-w": p.maxHeight ? `${(p.maxHeight * p.width) / p.height}px` : "100%",
  } as CSSProperties;
  return (
    <figure className="sh-picture-preview" style={style} role="img" aria-label={p.label}>
      {p.children}
    </figure>
  );
}
