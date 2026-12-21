// The `@shelveslabs/ui/game` entry: pieces about a game's own state (an achievement bar and a mark
// of how many play now), apart from the package entry as only the plugins that show such state draw
// them. They take their data from the caller and read nothing themselves. Their rules are in the two
// stylesheets.
export { ShAchievementBar } from "./achievement-bar";
export type {
  ShAchievementBarClasses,
  ShAchievementBarProps,
  ShAchievementMark,
} from "./achievement-bar";
export { ShLiveCount } from "./live-count";
export type { ShLiveCountProps } from "./live-count";
