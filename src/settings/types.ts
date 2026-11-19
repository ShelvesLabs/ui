import type { ShSettingValue } from "../host-port";
import type { ShLocalizedText } from "./text";

/** The field types the manifest allows; another type is drawn as nothing. */
export type ShDeclaredFieldType = "toggle" | "select" | "slider" | "text" | "number";

export interface ShDeclaredOption {
  readonly value: ShSettingValue;
  readonly label: ShLocalizedText;
}

/** One declared setting as the manifest describes it; the manifest's field fits as it is. */
export interface ShDeclaredField {
  readonly id: string;
  readonly type: ShDeclaredFieldType | (string & {});
  readonly label: ShLocalizedText;
  readonly description?: ShLocalizedText;
  readonly default: ShSettingValue;
  readonly options?: readonly ShDeclaredOption[];
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly maxLength?: number;
}

export interface ShDeclaredSection {
  readonly id: string;
  readonly label: ShLocalizedText;
  readonly fields: readonly ShDeclaredField[];
}

/** The manifest's `settings`: its sections, in order. */
export interface ShSettingsDeclaration {
  readonly sections: readonly ShDeclaredSection[];
}
