// Package entry: the family entries, re-exported in the family order.
export { cx, ensureStyles } from "./kernel";
export type { ShBadgeKind, ShDensity, ShInputMode, ShState, ShSurface } from "./kernel";

export type {
  ButtonCodesPort,
  HostUiPort,
  ShSettingValue,
  ShSettingWriteResult,
  ShSettingsPort,
  ShSettingsSnapshot,
} from "./host-port";

export {
  ShContextBridge,
  ShIndent,
  ShProvider,
  openInHostModal,
  useSh,
  useShIndent,
} from "./provider";
export type { ShContextValue, ShProviderProps } from "./provider";

export { ShFocusable, focusElement } from "./focus";
export type { ShDirection, ShFocusableProps, ShPress, ShPressButton } from "./focus";

export { ShIcon } from "./icons";
export type { ShIconName } from "./icons";

export {
  ShActionGroup,
  ShBadge,
  ShButton,
  ShChip,
  ShCircleButton,
  ShCount,
  ShDot,
  ShField,
  ShNavRow,
  ShRow,
  ShSearchField,
  ShSegmented,
  ShSliderRow,
  ShSwitch,
  ShTag,
  ShTextField,
  ShToggleRow,
  ShValueRow,
  snapToStep,
} from "./controls";
export type {
  ShBackProps,
  ShBadgeProps,
  ShButtonProps,
  ShChipProps,
  ShCircleButtonProps,
  ShFieldProps,
  ShHeaderAction,
  ShNavRowProps,
  ShRowProps,
  ShSearchFieldProps,
  ShSegmentedOption,
  ShSegmentedProps,
  ShSliderRowProps,
  ShTagTone,
  ShTextFieldProps,
  ShToggleRowProps,
  ShValueRowProps,
} from "./controls";

export {
  ShActionMenu,
  ShChoiceList,
  ShDropdownChip,
  ShDropdownRow,
  choiceLabel,
  useShActionMenu,
  useShChoice,
} from "./choice";
export type {
  ShActionMenuOptions,
  ShActionMenuProps,
  ShChoiceOption,
  ShChoiceProps,
  ShDropdownChipProps,
  ShDropdownRowProps,
  ShMenuAction,
} from "./choice";

export { ShConfirm, ShModal, useShConfirm, useShModal } from "./dialogs";
export type { ShConfirmProps, ShModalProps } from "./dialogs";

export {
  ShCollapsible,
  ShNavList,
  ShPillTabs,
  ShQamHeader,
  ShSidecarTabs,
  nextTabId,
} from "./navigation";
export type {
  ShCollapsibleProps,
  ShNavItem,
  ShNavListProps,
  ShPillTab,
  ShPillTabsProps,
  ShQamHeaderProps,
  ShSidecarTab,
  ShSidecarTabsProps,
} from "./navigation";

export { ShReorderList, useShPointerReorder } from "./reorder";
export type {
  ShPointerReorderOptions,
  ShReorderListProps,
  ShReorderRowParts,
  ShReorderTexts,
} from "./reorder";

export { ShColumns, ShItemCard, ShPageShell, ShTile, ShTileGrid } from "./page";
export type { ShItemCardProps, ShPageShellProps, ShTileGridProps, ShTileProps } from "./page";

export {
  ShBanner,
  ShEmptyState,
  ShKeyValue,
  ShOverlayCard,
  ShProgress,
  ShSection,
  ShSpinner,
  ShStatusLine,
} from "./feedback";
export type {
  ShAction,
  ShBannerProps,
  ShEmptyStateProps,
  ShKeyValueItem,
  ShProgressProps,
  ShSectionProps,
  ShSpinnerProps,
  ShStatusLineProps,
} from "./feedback";

export { ShLogLine, ShLogView, filterLogEntries } from "./logs";
export type {
  ShLogDetail,
  ShLogDetailField,
  ShLogEntry,
  ShLogFilter,
  ShLogFilterOption,
  ShLogLevel,
  ShLogLineProps,
  ShLogPluginFilter,
  ShLogViewProps,
  ShLogWindow,
} from "./logs";

export { ShDeclaredSetting, ShDeclaredSettings, pickLocalizedText } from "./settings";
export type {
  ShDeclaredField,
  ShDeclaredFieldType,
  ShDeclaredOption,
  ShDeclaredSection,
  ShDeclaredSettingProps,
  ShDeclaredSettingsProps,
  ShLocalizedText,
  ShSettingsDeclaration,
} from "./settings";

// Kept here for one minor version; new code imports these from `@shelveshub/ui/hub`.
export {
  ShCapabilityList,
  ShCapsule,
  ShHeroHeader,
  ShHubRow,
  ShIdentity,
  ShPluginRow,
  ShSidecarPanel,
} from "./hub";
export type {
  ShCapability,
  ShCapsuleProps,
  ShHeroHeaderProps,
  ShHubRowProps,
  ShIdentityProps,
  ShPluginRowProps,
  ShSidecarPanelProps,
} from "./hub";
