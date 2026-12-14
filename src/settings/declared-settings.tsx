import { useCallback, useMemo, useSyncExternalStore } from "react";
import { ShSection } from "../feedback";
import type { ShSettingsPort } from "../host-port";
import { ShDeclaredSetting } from "./declared-setting";
import type { ShDeclaredSettingProps } from "./declared-setting";
import { pickLocalizedText } from "./text";
import type { ShDeclaredField, ShSettingsDeclaration } from "./types";

export interface ShDeclaredSettingsProps extends Omit<ShDeclaredSettingProps, "field"> {
  /** The manifest's `settings`. */
  declaration: ShSettingsDeclaration;
}

const fieldsOf = (declaration: ShSettingsDeclaration) =>
  declaration.sections.flatMap((section) => section.fields);

// The ids of the fields whose condition does not hold now, joined: a value that stays equal while
// nothing a condition reads has changed, so the settings redraw only then.
function hiddenNow(declaration: ShSettingsDeclaration, port: ShSettingsPort): string {
  const fields = fieldsOf(declaration);
  const values = port.get();
  const current = (id: string) => values[id] ?? fields.find((field) => field.id === id)?.default;
  const hidden = (field: ShDeclaredField) =>
    field.shownWhen !== undefined && !field.shownWhen.is.includes(current(field.shownWhen.field));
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
  return useMemo(() => new Set(joined.split("\n")), [joined]);
}

/** Every declared setting: the sections in the manifest's order, titled by their labels, with
 *  their fields in order, a field whose condition does not hold left out. The host and a plugin
 *  that draws its own settings use it alike. */
export function ShDeclaredSettings(p: ShDeclaredSettingsProps) {
  const { declaration, ...shared } = p;
  const hidden = useShHiddenSettings(declaration, p.port);
  return (
    <>
      {declaration.sections.map((section) => (
        <ShSection key={section.id} title={pickLocalizedText(section.label, p.locale)}>
          {section.fields
            .filter((field) => !hidden.has(field.id))
            .map((field) => (
              <ShDeclaredSetting key={field.id} field={field} {...shared} />
            ))}
        </ShSection>
      ))}
    </>
  );
}
