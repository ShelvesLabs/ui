// Package entry: the family entries, re-exported in the family order.
export { cx, ensureStyles } from "./kernel";
export type {
  ShBadgeKind,
  ShDensity,
  ShInputMode,
  ShMarkButton,
  ShState,
  ShSurface,
} from "./kernel";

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

export { ShArtBox, ShButtonMark, ShKey, ShKeyCombo } from "./media";
export type { ShArtBoxProps, ShButtonMarkProps, ShComboKey, ShKeyComboProps } from "./media";

export {
  ShActionGroup,
  ShBadge,
  ShButton,
  ShButtonSet,
  ShChip,
  ShCircleButton,
  ShComboRow,
  ShCount,
  ShDot,
  ShField,
  ShHairline,
  ShLaunchButton,
  ShNavRow,
  ShResultRow,
  ShRow,
  ShSearchField,
  ShSegmented,
  ShSliderRow,
  ShSwitch,
  ShTag,
  ShTextBox,
  ShTextField,
  ShTickBox,
  ShTickRow,
  ShToggleRow,
  ShValueRow,
  snapToStep,
} from "./controls";
export type {
  ShBackProps,
  ShBadgeProps,
  ShButtonProps,
  ShButtonSetProps,
  ShChipProps,
  ShCircleButtonProps,
  ShComboAction,
  ShComboRowProps,
  ShFieldProps,
  ShHairlineProps,
  ShHeaderAction,
  ShLaunchButtonProps,
  ShNavRowProps,
  ShResultRowProps,
  ShRowAction,
  ShRowProps,
  ShSearchFieldProps,
  ShSegmentedOption,
  ShSegmentedProps,
  ShSliderMark,
  ShSliderRowProps,
  ShTagTone,
  ShTextBoxProps,
  ShTextFieldProps,
  ShTickRowProps,
  ShToggleRowProps,
  ShValueRowProps,
} from "./controls";

export {
  ShActionMenu,
  ShChoiceCards,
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
  ShChoiceCard,
  ShChoiceCardsProps,
  ShChoiceOption,
  ShChoiceProps,
  ShDropdownChipProps,
  ShDropdownRowProps,
  ShMenuAction,
} from "./choice";

export { ShComboDialog, ShConfirm, ShModal, useShConfirm, useShModal } from "./dialogs";
export type { ShComboDialogProps, ShConfirmProps, ShModalProps } from "./dialogs";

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

export {
  ShColumns,
  ShGroupTile,
  ShItemCard,
  ShPageShell,
  ShShelf,
  ShTile,
  ShTileGrid,
} from "./page";
export type {
  ShGroupTileProps,
  ShItemCardProps,
  ShPageShellProps,
  ShShelfProps,
  ShTileGridProps,
  ShTileGroup,
  ShTileProps,
} from "./page";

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
