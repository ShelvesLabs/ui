import type { ShLook } from "../kernel";

/** The client's numbers for the physical controls, under the client's names; a control the host
 *  cannot read is absent. `OK`, `CANCEL`, `SECONDARY` and `OPTIONS` are A, B, X and Y.
 *  The library names a press by them. */
export interface ButtonCodesPort {
  /** A, the confirm press. */
  readonly OK?: number;
  /** B, the cancel press. */
  readonly CANCEL?: number;
  /** X. */
  readonly SECONDARY?: number;
  /** Y. */
  readonly OPTIONS?: number;
  /** D-pad up. */
  readonly DIR_UP?: number;
  /** D-pad down. */
  readonly DIR_DOWN?: number;
  /** D-pad left. */
  readonly DIR_LEFT?: number;
  /** D-pad right. */
  readonly DIR_RIGHT?: number;
  /** L1. */
  readonly BUMPER_LEFT?: number;
  /** R1. */
  readonly BUMPER_RIGHT?: number;
  /** L2. */
  readonly TRIGGER_LEFT?: number;
  /** R2. */
  readonly TRIGGER_RIGHT?: number;
  /** The View button. */
  readonly SELECT?: number;
  /** The menu button (≡). */
  readonly START?: number;
}

/** What the library hears from the host's keyboard while it is open for a field. */
export interface HostKeyboardInput {
  /** Each key: the character typed, or the key's name, such as `Backspace`. */
  onKey(key: string): void;
  /** The keyboard's Enter key. */
  onEnter?(): void;
  /** Once the keyboard is no longer open for the field, by `close` or by the client. */
  onClose?(): void;
}

/** What opening the host's keyboard answers: open, with the call that closes it, or not open. */
export type HostKeyboardOpening = { readonly ok: true; close(): void } | { readonly ok: false };

/** The client's dialog button, as a host reads it. */
export interface ShClientButtonLook {
  /** Its background. */
  readonly background?: string;
  /** Its text. */
  readonly text?: string;
  /** Its background while it has the focus, or is pressed. */
  readonly focusBackground?: string;
  /** Its text while it has the focus, or is pressed. */
  readonly focusText?: string;
}

/** The client's switch, as a host reads it. */
export interface ShClientToggleLook {
  /** The track while the switch is off. */
  readonly track?: string;
  /** The track while it is on, under its fill. */
  readonly trackOn?: string;
  /** The knob while it is off. */
  readonly thumb?: string;
  /** The knob while it is on. */
  readonly thumbOn?: string;
  /** The fill of a switch that is on, as a color. */
  readonly fill?: string;
  /** The same fill as an image, when it is a gradient. */
  readonly fillImage?: string;
}

/** The client's settings row while it has the focus, as a host reads it. */
export interface ShClientFocusLook {
  /** The row's background. */
  readonly rowBackground?: string;
  /** How long the row takes to change to it. */
  readonly duration?: string;
  /** The row's label. */
  readonly text?: string;
  /** The row's description. */
  readonly mutedText?: string;
  /** The track of the row's switch. */
  readonly track?: string;
  /** The halo behind the row's switch. */
  readonly ring?: string;
  /** The border of the row's switch knob. */
  readonly thumbBorder?: string;
}

/** The client's badge for a game new in the library. */
export interface ShClientNewBadgeLook {
  /** Its corner radius, one to four corners; left out, the client draws it square. */
  readonly radius?: string;
}

/**
 * The client's look as CSS values, a theme's included, which a root turns into the library's
 * tokens. A value left out keeps its token as it is.
 */
export interface ShClientLook {
  /** The highlight color. */
  readonly accent?: string;
  /** The highlight as an image, when it is a gradient. */
  readonly accentImage?: string;
  /** A row's label. */
  readonly text?: string;
  /** A row's description. */
  readonly mutedText?: string;
  /** The font family. */
  readonly fontFamily?: string;
  /** A row's font size. */
  readonly fontSize?: string;
  /** The background of a settings row on a page. */
  readonly surface?: string;
  /** The corner radius of controls. */
  readonly radius?: string;
  /** The dialog button. */
  readonly button?: ShClientButtonLook;
  /** The switch. */
  readonly toggle?: ShClientToggleLook;
  /** A settings row with the focus. */
  readonly focus?: ShClientFocusLook;
  /** The new badge; left out, the last corner given stays. */
  readonly newBadge?: ShClientNewBadgeLook;
}

/** Where a host reads the client's look, and hears when it changes. */
export interface ShClientLookSource {
  /** The look now. */
  read(): ShClientLook;
  /** Calls `listener` with each new look; answers the call that stops it. */
  subscribe(listener: (look: ShClientLook) => void): () => void;
}

/**
 * The client members a host passes as `ShProvider`'s `ui`, in the host contract's families.
 * Structural, so a host's `ui` object fits as is; each family and member is optional, and a
 * missing one switches only its readers to their fallback. A component takes the client's own
 * props; the wrappers of `@shelveslabs/ui/client` pass them.
 */
export interface HostUiPort {
  /** Focus and gamepad navigation members. */
  readonly focus?: {
    /** The client's gamepad-focusable wrapper (props: onActivate, focusClassName, flow-children...). */
    readonly FocusTarget?: unknown;
    /** Puts focus on an element through the client's navigation; true when it took it. */
    readonly moveTo?: (element: Element) => boolean;
    /** The client's button codes, used to read D-pad and bumper presses. */
    readonly buttonCodes?: unknown;
    /** The codes the client's build has not confirmed, in the same names. The library takes B and
     *  the D-pad from them where `buttonCodes` has none, and no other button. */
    readonly unconfirmedCodes?: unknown;
  };
  /** Modal stack members. */
  readonly dialogs?: {
    /** Opens a dialog element through the host's modal stack. An answer whose `ok` is false, or a
     *  throw, counts as not opened, and an answer's `close` takes the dialog off the stack where
     *  the element is given no `closeModal`. */
    readonly open?: (dialog: unknown) => unknown;
    /** The client's modal frame for free-form dialogs (props: closeModal, onCancel). */
    readonly DialogFrame?: unknown;
    /** The client's confirmation dialog (props: strTitle, strDescription, onOK, onCancel...). */
    readonly ConfirmPrompt?: unknown;
  };
  /** Menu and picker members. */
  readonly choice?: {
    /** Opens an action menu element (an `ActionMenu` with `ActionMenuItem`s), optionally anchored
     *  to a target. An answer whose `ok` is false, or a throw, counts as not opened, and the
     *  library's own menu opens instead. */
    readonly openMenu?: (menu: unknown, target?: unknown) => unknown;
    /** The client's context menu (props: label, its items as children). */
    readonly ActionMenu?: unknown;
    /** The client's menu item (props: onSelected with no argument, disabled, its text as
     *  children). */
    readonly ActionMenuItem?: unknown;
    /** The client's menu item that opens a nested list beside it (props: label, disabled, its
     *  `ActionMenuItem`s, `ActionMenuLine`s and further `ActionMenuBranch`es as children). Without
     *  it a menu with a submenu is the library's own. */
    readonly ActionMenuBranch?: unknown;
    /** The client's line between groups of menu items and before the closing item (no props). */
    readonly ActionMenuLine?: unknown;
    /** The props, in the client's own names, that make an `ActionMenuItem` or `ActionMenuBranch`
     *  the one the focus starts on when its list opens. Without them the client's menu starts
     *  where it always does. */
    readonly initialItem?: Readonly<Record<string, unknown>>;
    readonly Picker?: unknown;
    readonly PickerRow?: unknown;
  };
  /** The client's rows and buttons, which the wrappers of `@shelveslabs/ui/client` draw. */
  readonly controls?: {
    readonly ActionButton?: unknown;
    readonly LabeledRow?: unknown;
    readonly ToggleRow?: unknown;
    readonly SliderRow?: unknown;
    readonly TextInput?: unknown;
  };
  /** The client's page frames. */
  readonly page?: {
    readonly ContentArea?: unknown;
    readonly ControlGroup?: unknown;
    readonly TabStrip?: unknown;
  };
  /** Loading and progress members. */
  readonly feedback?: {
    readonly LoadingIndicator?: unknown;
  };
  /** Text members. */
  readonly text?: {
    readonly RichText?: unknown;
  };
  /** The client's on-screen keyboard, from a host that has one; not a component. */
  readonly keyboard?: {
    /** Shows it for a text field that has just taken the focus; its keys go into that field. */
    readonly show?: (field: Element) => void;
    /** Shows it for a text field and hands its keys to `input`, which writes them into the field;
     *  answers the call that closes it, or that it did not open. Used in place of `show`. */
    readonly open?: (field: Element, input: HostKeyboardInput) => HostKeyboardOpening;
  };
  /** The revision the host confirmed for each member above revision 1, by member path
   *  (`controls.ToggleRow`); a member without an entry is at revision 1. */
  readonly revisions?: Readonly<Record<string, number>>;
  /** Tells the host that the component at a member path threw while it was drawn, with what the
   *  error says of itself on one line. The library calls it, once that draw is over, for a member
   *  one of its wrappers or of its own components drew; the host then keeps that member off the
   *  port while the plugin's activation lasts. */
  readonly reportFailure?: (path: string, detail: string) => void;
  /** Tells the host that the library drew its own piece for the component at a member path
   *  although the port holds it, and why: `compact`, a root in the compact density, which the
   *  client draws that member at no size of. The library calls it once that draw is over, once
   *  per member for the port's life; the member stays on the port. */
  readonly reportFallback?: (path: string, reason: "compact") => void;
  /** The look the user forces on every plugin, or null while each keeps its own; a root draws
   *  in it whatever look it is given, and follows each change in place. */
  readonly look?: {
    readonly current: () => ShLook | null;
    readonly onChange: (listener: (look: ShLook | null) => void) => () => void;
  };
  /** The client's look, given once: each root sets the tokens it fills on its own element when
   *  first drawn and again on each change, and the library's own pieces follow them. */
  readonly clientLook?: ShClientLookSource;
  /** Calls `listener` after the host changed this port, a member put in, taken out or replaced;
   *  answers the call that stops it. Each root then draws its pieces that lend a member again. */
  readonly subscribe?: (listener: () => void) => () => void;
}
