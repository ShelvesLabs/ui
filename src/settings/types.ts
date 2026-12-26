import type { ShChoicePresentation } from "../choice";
import type { ShSettingValue } from "../host-port";
import type { ShLocalizedText } from "./text";

/** The field types the manifest allows; another type is drawn as nothing. */
export type ShDeclaredFieldType = "toggle" | "select" | "slider" | "text" | "number";

/** One choice of a `select` field. */
export interface ShDeclaredOption {
  /** The value stored when the choice is picked. */
  readonly value: ShSettingValue;
  /** The choice's name, as plain text or per language. */
  readonly label: ShLocalizedText;
}

/** Holds while the declaration's field `field` has one of the values in `is`. */
export interface ShDeclaredCondition {
  /** The id of the field whose value is read. */
  readonly field: string;
  /** The values of `field` for which the condition holds; the field's default counts while nothing is stored. */
  readonly is: readonly ShSettingValue[];
}

/** One declared setting as the manifest describes it; the manifest's field fits as it is. */
export interface ShDeclaredField {
  /** The key the value is stored under; unique in the declaration. */
  readonly id: string;
  /** How the field is drawn; see {@link ShDeclaredFieldType}. */
  readonly type: ShDeclaredFieldType | (string & {});
  /** The field's name, as plain text or per language. */
  readonly label: ShLocalizedText;
  /** A line under the name, as plain text or per language. */
  readonly description?: ShLocalizedText;
  /** The value shown while nothing valid is stored. */
  readonly default: ShSettingValue;
  /** The choices of a `select` field. */
  readonly options?: readonly ShDeclaredOption[];
  /** Where a `select` field offers its choices, unless the component that draws it says so; the
   *  menu by default. */
  readonly presentation?: ShChoicePresentation;
  /** The lowest value of a `slider` or `number` field. */
  readonly min?: number;
  /** The highest value of a `slider` or `number` field. */
  readonly max?: number;
  /** The distance between values of a `slider` or `number` field. */
  readonly step?: number;
  /** The most characters a `text` field takes. */
  readonly maxLength?: number;
  /** Drawn only while this holds, or every one of these, for a setting that means nothing in
   *  another mode; always drawn without it. */
  readonly shownWhen?: ShDeclaredCondition | readonly ShDeclaredCondition[];
}

/** A titled group of declared fields. */
export interface ShDeclaredSection {
  /** Unique key of the section. */
  readonly id: string;
  /** The section's title, as plain text or per language. */
  readonly label: ShLocalizedText;
  /** The section's fields, in order. */
  readonly fields: readonly ShDeclaredField[];
}

/** The manifest's `settings`: its sections, in order. */
export interface ShSettingsDeclaration {
  /** The sections in the order they are drawn. */
  readonly sections: readonly ShDeclaredSection[];
}
