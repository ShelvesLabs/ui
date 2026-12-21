/** Props of {@link ShNewBadge}. */
export interface ShNewBadgeProps {
  /** The word on the badge, in the plugin's language ("New"); the badge writes it in capitals. */
  label: string;
}

/**
 * The client's badge for a game new in the library, as it draws it over a game's art: a small
 * capsule in the client's highlight, or a theme's. Not a focus stop.
 */
export function ShNewBadge(p: ShNewBadgeProps) {
  return <div className="sh-new-badge">{p.label}</div>;
}
