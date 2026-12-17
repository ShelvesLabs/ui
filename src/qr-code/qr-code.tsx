import type { ReactNode } from "react";
import { encodeQr } from "./encode";
import type { ShQrLevel } from "./encode";

/** Props of {@link ShQrCode}. */
export interface ShQrCodeProps {
  /** What the code holds, such as an address. */
  value: string;
  /** Names the code as an image ("Scan to open the guide"). */
  label: string;
  /** The side in px, quiet zone included; 160 by default. @default 160 */
  size?: number;
  /** How much of the code may be lost and still read; `M` by default. @default "M" */
  level?: ShQrLevel;
  /** Drawn in place of the code when the value is too long for one. */
  fallback?: ReactNode;
}

const QUIET = 4;

/**
 * The caller's text as a QR code: dark modules on white, with the quiet zone around them.
 *
 * @example
 * <ShQrCode value="https://example.com/guide" label="Scan to open the guide" size={192} />
 */
export function ShQrCode(p: ShQrCodeProps) {
  const modules = encodeQr(p.value, p.level);
  if (!modules) return <>{p.fallback ?? null}</>;
  const side = modules.length + QUIET * 2;
  let path = "";
  modules.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) path += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
    }),
  );
  const px = p.size ?? 160;
  return (
    <svg
      className="sh-qr"
      viewBox={`0 0 ${side} ${side}`}
      width={px}
      height={px}
      role="img"
      aria-label={p.label}
      shapeRendering="crispEdges"
    >
      <rect width={side} height={side} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
