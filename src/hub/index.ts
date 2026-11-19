// The `@shelveshub/ui/hub` entry. The package entry re-exports the first seven composites for one
// minor version; both entries share these modules, so one `ShProvider` serves them.
export { ShPluginRow } from "./plugin-row";
export type { ShPluginRowProps } from "./plugin-row";
export { ShPluginList } from "./plugin-list";
export type { ShPluginListItem, ShPluginListProps, ShPluginListTexts } from "./plugin-list";
export { ShHubRow } from "./hub-row";
export type { ShHubRowProps } from "./hub-row";
export { ShCapsule, ShHeroHeader } from "./catalog";
export type { ShCapsuleProps, ShHeroHeaderProps } from "./catalog";
export { ShIdentity, ShSidecarPanel } from "./sidecar-panel";
export type { ShIdentityProps, ShSidecarPanelProps } from "./sidecar-panel";
export { ShCapabilityList } from "./capability-list";
export type { ShCapability } from "./capability-list";
export { ShToast, ShToastStack } from "./toast";
export type { ShToastProps, ShToastStackProps } from "./toast";
export { ShNotificationEntry, ShNotificationList, filterNotifications } from "./notifications";
export type {
  ShNotification,
  ShNotificationEntryProps,
  ShNotificationListProps,
  ShNotificationSenderFilter,
} from "./notifications";
