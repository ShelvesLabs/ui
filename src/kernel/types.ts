/** How the user is driving the UI right now; `pointer` enlarges hit targets to 44 px. */
export type ShInputMode = "gamepad" | "pointer";

/** The surface a provider root sits on; sets the row height (44 px QAM, 64 px page). On `strip`,
 *  a tab's icon, the root is inline and takes the color and the font of what holds it. */
export type ShSurface = "qam" | "sidecar" | "page" | "modal" | "strip";

/** How tightly the library draws: `native` at the client's sizes, `compact` on the client's
 *  smaller scale with the proportions of the hub's first mockups. */
export type ShDensity = "native" | "compact";

/** How the library's pieces look: `client` as the client draws them, `own` as the
 *  organization's mockups do. */
export type ShLook = "client" | "own";

/** Health and state values shared by dots, banners and status lines; `update` is an update
 *  waiting. */
export type ShState = "ok" | "warning" | "danger" | "off" | "update";

/** The standard's compatibility and trust badges; each kind has its own `--sh-badge-*` tone. */
export type ShBadgeKind =
  | "native"
  | "extension"
  | "system"
  | "verified"
  | "community"
  | "unverified"
  | "factory";
