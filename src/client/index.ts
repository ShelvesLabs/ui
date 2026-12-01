// The `@shelveslabs/ui/client` entry: typed wrappers over the client's own components a host
// lends, each with the library's fallback, and the release notes view and box with their notes
// reader. It shares the package entry's modules, so one `ShProvider` serves both.
export { ActionButton, ControlGroup, SliderRow, TextInput, ToggleRow } from "./wrappers";
export type {
  ActionButtonProps,
  ControlGroupProps,
  SliderRowProps,
  TextInputProps,
  ToggleRowProps,
} from "./wrappers";
export { RichText } from "./rich-text";
export type { RichTextProps } from "./rich-text";
export { readNotes } from "./notes";
export type { ShNotes, ShNotesBlock, ShNotesRun } from "./notes";
export { ShReleaseNotes } from "./release-notes";
export type { ShReleaseNotesProps } from "./release-notes";
export { ShNotesBox } from "./notes-box";
export type { ShNotesBoxProps } from "./notes-box";
