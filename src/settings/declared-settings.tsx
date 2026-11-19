import { ShSection } from "../feedback";
import { ShDeclaredSetting } from "./declared-setting";
import type { ShDeclaredSettingProps } from "./declared-setting";
import { pickLocalizedText } from "./text";
import type { ShSettingsDeclaration } from "./types";

export interface ShDeclaredSettingsProps extends Omit<ShDeclaredSettingProps, "field"> {
  /** The manifest's `settings`. */
  declaration: ShSettingsDeclaration;
}

/** Every declared setting: the sections in the manifest's order, titled by their labels, with
 *  their fields in order. The host and a plugin that draws its own settings use it alike. */
export function ShDeclaredSettings(p: ShDeclaredSettingsProps) {
  const { declaration, ...shared } = p;
  return (
    <>
      {declaration.sections.map((section) => (
        <ShSection key={section.id} title={pickLocalizedText(section.label, p.locale)}>
          {section.fields.map((field) => (
            <ShDeclaredSetting key={field.id} field={field} {...shared} />
          ))}
        </ShSection>
      ))}
    </>
  );
}
