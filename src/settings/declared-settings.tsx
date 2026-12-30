import { useCallback, useMemo, useSyncExternalStore } from "react";
import { ShSection } from "../feedback";
import type { ShSettingsPort } from "../host-port";
import { ShDeclaredSetting } from "./declared-setting";
import type { ShDeclaredSettingProps } from "./declared-setting";
import { pickLocalizedText } from "./text";
import type { ShDeclaredCondition, ShDeclaredField, ShSettingsDeclaration } from "./types";

/** Props of {@link ShDeclaredSettings}. */
export interface ShDeclaredSettingsProps
  extends Omit<ShDeclaredSettingProps, "field" | "disabledReason"> {
  /** The manifest's `settings`. */
  declaration: ShSettingsDeclaration;
  /** The fields the plugin holds disabled, by id, each with the line that says why. */
  disabledFields?: Readonly<Record<string, string>>;
}

// A key the record does not hold, such as `constructor`, gives no reason.
const reasonOf = (fields: ShDeclaredSettingsProps["disabledFields"], id: string) => {
  const reason = fields?.[id];
  return typeof reason === "string" ? reason : undefined;
};

const fieldsOf = (declaration: ShSettingsDeclaration) =>
  declaration.sections.flatMap((section) => section.fields);

// The ids of the fields whose condition does not hold now, joined: a value that stays equal while
// nothing a condition reads has changed, so the settings redraw only then.
function hiddenNow(declaration: ShSettingsDeclaration, port: ShSettingsPort): string {
  const fields = fieldsOf(declaration);
  const values = port.get();
  const current = (id: string) => values[id] ?? fields.find((field) => field.id === id)?.default;
  const holds = (condition: ShDeclaredCondition) => condition.is.includes(current(condition.field));
  const hidden = (field: ShDeclaredField) =>
    field.shownWhen !== undefined && ![field.shownWhen].flat().every(holds);
  return fields
    .filter(hidden)
    .map((field) => field.id)
    .join("\n");
}

/** The ids of the declared fields whose `shownWhen` does not hold now, for a caller that draws the
 *  fields itself; redrawn when that changes. */
export function useShHiddenSettings(
  declaration: ShSettingsDeclaration,
  port: ShSettingsPort,
): ReadonlySet<string> {
  const subscribe = useCallback((changed: () => void) => port.subscribe(() => changed()), [port]);
  const read = () => hiddenNow(declaration, port);
  const joined = useSyncExternalStore(subscribe, read, read);
  return useMemo(() => (joined ? new Set(joined.split("\n")) : new Set<string>()), [joined]);
}

/** The declared sections in the manifest's order, each with the fields whose `shownWhen` holds now
 *  and none left empty, for a caller that draws the sections itself; redrawn when that changes. */
export function useShShownSections(
  declaration: ShSettingsDeclaration,
  port: ShSettingsPort,
): ShSettingsDeclaration["sections"] {
  const hidden = useShHiddenSettings(declaration, port);
  return declaration.sections
    .map((section) => ({ ...section, fields: section.fields.filter((f) => !hidden.has(f.id)) }))
    .filter((section) => section.fields.length > 0);
}

/** Every declared setting: the sections in the manifest's order, titled by their labels, with
 *  their fields in order, a field whose condition does not hold left out, and a section with
 *  none left out whole, and each field in `disabledFields` drawn disabled with its reason. The
 *  host and a plugin that draws its own settings use it alike. */
export function ShDeclaredSettings(p: ShDeclaredSettingsProps) {
  const { declaration, disabledFields, ...shared } = p;
  const shown = useShShownSections(declaration, p.port);
  return (
    <>
      {shown.map((section) => (
        <ShSection key={section.id} title={pickLocalizedText(section.label, p.locale)}>
          {section.fields.map((field) => (
            <ShDeclaredSetting
              key={field.id}
              field={field}
              disabledReason={reasonOf(disabledFields, field.id)}
              {...shared}
            />
          ))}
        </ShSection>
      ))}
    </>
  );
}
