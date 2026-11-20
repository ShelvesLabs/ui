import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { act } from "react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import type { HostUiPort } from "../src";
import * as client from "../src/client";
import {
  ActionButton,
  ControlGroup,
  RichText,
  ShReleaseNotes,
  SliderRow,
  TextInput,
  ToggleRow,
  readNotes,
} from "../src/client";
import { click, createMockFocusable, key, render, withProvider } from "./helpers";
import type { Recorded } from "./helpers";

type Kind = "component" | "helper" | "data";
type Families = Exclude<keyof HostUiPort, "revisions">;

// Every member of the port with its kind; the type keeps the list in step with the port.
const PORT: { [F in Families]-?: Record<keyof NonNullable<HostUiPort[F]>, Kind> } = {
  focus: { FocusTarget: "component", moveTo: "helper", buttonCodes: "data" },
  dialogs: { open: "helper", DialogFrame: "component", ConfirmPrompt: "component" },
  choice: {
    openMenu: "helper",
    ActionMenu: "component",
    ActionMenuItem: "component",
    Picker: "component",
    PickerRow: "component",
  },
  controls: {
    ActionButton: "component",
    LabeledRow: "component",
    ToggleRow: "component",
    SliderRow: "component",
    TextInput: "component",
  },
  page: { ContentArea: "component", ControlGroup: "component", TabStrip: "component" },
  feedback: { LoadingIndicator: "component" },
  text: { RichText: "component" },
};

// The library's own component that stands for a member with no wrapper of its name.
const COUNTERPARTS: Record<string, keyof typeof library> = {
  "focus.FocusTarget": "ShFocusable",
  "dialogs.DialogFrame": "ShModal",
  "dialogs.ConfirmPrompt": "ShConfirm",
  "choice.ActionMenu": "ShActionMenu",
  "choice.ActionMenuItem": "ShActionMenu",
  "choice.Picker": "ShDropdownChip",
  "choice.PickerRow": "ShDropdownRow",
  "controls.LabeledRow": "ShRow",
  "page.ContentArea": "ShPageShell",
  "page.TabStrip": "ShPillTabs",
  "feedback.LoadingIndicator": "ShSpinner",
};

// The contract's build in the checkout beside this one, when there is one.
const CONTRACT = resolve(process.cwd(), "../host/dist/index.cjs");
const require = createRequire(import.meta.url);

const NOTES = [
  "# What changed",
  "",
  "Some **bold** and *soft* `code`, the [full notes](https://example.invalid/notes) and [x].",
  "",
  "- one",
  "- two",
  "",
  "3. third",
  "4. fourth",
  "",
  "```",
  "a",
  "",
  "b",
  "```",
].join("\n");

const MARKUP =
  "[h3]What changed[/h3]" +
  "[p]Some [b]bold[/b] and [i]soft[/i] code, the full notes and [\u200Bx].[/p]" +
  "[list][*]one[*]two[/list]" +
  "[p]3. third[/p][p]4. fourth[/p]" +
  "[code]a\n\nb[/code]";

// A member double at `path`, recording the props of each render.
function double(path: string, revision?: number) {
  const seen: Recorded[] = [];
  const Member = (props: Recorded) => {
    seen.push(props);
    if (props.label === "broken") throw new Error("the member cannot draw this");
    return <div data-member={path}>{props.children as ReactNode}</div>;
  };
  const [family, name] = path.split(".");
  const ui = {
    [family]: { [name]: Member },
    revisions: revision ? { [path]: revision } : undefined,
  } as HostUiPort;
  return { seen, ui };
}

function type(input: HTMLInputElement, text: string) {
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

const noop = () => undefined;
const icon = <svg data-icon="yes" />;

// Each wrapper drawn with every prop, the client's props its member takes at revision 1, and what
// tells its fallback apart.
const WRAPPERS: ReadonlyArray<{
  path: string;
  element: ReactElement;
  props: Recorded;
  fallback: string;
}> = [
  {
    path: "controls.ToggleRow",
    element: <ToggleRow label="Wi-Fi" description="Stay online" checked onChange={noop} disabled />,
    props: {
      label: "Wi-Fi",
      description: "Stay online",
      checked: true,
      disabled: true,
      onChange: noop,
    },
    fallback: ".sh-row[role='switch']",
  },
  {
    path: "controls.SliderRow",
    element: (
      <SliderRow
        label="Volume"
        description="Of the speakers"
        icon={icon}
        value={4}
        min={0}
        max={10}
        step={2}
        onChange={noop}
        disabled
      />
    ),
    props: {
      label: "Volume",
      description: "Of the speakers",
      icon,
      value: 4,
      min: 0,
      max: 10,
      step: 2,
      disabled: true,
      onChange: noop,
    },
    fallback: ".sh-slider-row [role='slider']",
  },
  {
    path: "controls.ActionButton",
    element: (
      <ActionButton onActivate={noop} disabled>
        Check now
      </ActionButton>
    ),
    props: { onClick: expect.any(Function), disabled: true, children: "Check now" },
    fallback: "button.sh-btn",
  },
  {
    path: "controls.TextInput",
    element: <TextInput value="deck" placeholder="Name" onChange={noop} />,
    props: {
      value: "deck",
      placeholder: "Name",
      className: "sh-input__field",
      onChange: expect.any(Function),
    },
    fallback: ".sh-input > input",
  },
  {
    path: "page.ControlGroup",
    element: (
      <ControlGroup title="Network">
        <span>rows</span>
      </ControlGroup>
    ),
    props: { title: "Network", children: <span>rows</span> },
    fallback: "section.sh-section",
  },
  {
    path: "text.RichText",
    element: <RichText blocks={readNotes(NOTES).blocks} />,
    props: { text: MARKUP },
    fallback: ".sh-notes",
  },
];

describe("Client entry", () => {
  it.skipIf(!existsSync(CONTRACT))(
    "mirrors the contract's table, a wrapper or counterpart per component",
    () => {
      const contract: { UI_MEMBERS: ReadonlyArray<{ path: string; kind: Kind }> } =
        require(CONTRACT);
      const port = Object.entries(PORT).flatMap(([family, members]) =>
        Object.entries(members).map(([name, kind]) => ({ path: `${family}.${name}`, kind })),
      );
      const table = contract.UI_MEMBERS.map(({ path, kind }) => ({ path, kind }));
      expect(port).toEqual(table);
      for (const { path, kind } of table) {
        if (kind !== "component") continue;
        const wrapper = path.split(".")[1];
        const drawn = wrapper in client ? client[wrapper as keyof typeof client] : undefined;
        expect(drawn ?? library[COUNTERPARTS[path]], path).toBeTypeOf("function");
        expect(wrapper in client, path).toBe(!(path in COUNTERPARTS));
      }
    },
  );

  it.each(WRAPPERS)("draws $path through the member with its revision's props", (wrapper) => {
    const { seen, ui } = double(wrapper.path);
    const { container } = render(withProvider(wrapper.element, ui));
    expect(seen).toEqual([wrapper.props]);
    expect(container.querySelector(`[data-member='${wrapper.path}']`)).not.toBeNull();
    expect(container.querySelector(wrapper.fallback)).toBeNull();
  });

  it.each(WRAPPERS)("draws the fallback of $path without the member", (wrapper) => {
    const later = double(wrapper.path, 2);
    const drawn = [later.ui, {}].map((ui) => render(withProvider(wrapper.element, ui)).container);
    expect(later.seen).toEqual([]);
    for (const container of drawn) {
      expect(container.querySelector(wrapper.fallback)).not.toBeNull();
      expect(container.querySelector("[data-member]")).toBeNull();
    }
  });

  it("draws the fallback for the one instance whose member throws", () => {
    const errors = vi.spyOn(console, "error").mockImplementation(noop);
    const { ui } = double("controls.ToggleRow");
    const { container } = render(
      withProvider(
        <>
          <ToggleRow label="broken" checked onChange={noop} />
          <ToggleRow label="fine" checked={false} onChange={noop} />
        </>,
        ui,
      ),
    );
    const fallbacks = container.querySelectorAll(".sh-row[role='switch']");
    expect(Array.from(fallbacks, (row) => row.textContent)).toEqual(["broken"]);
    expect(container.querySelectorAll("[data-member]")).toHaveLength(1);
    errors.mockRestore();
  });

  it("gives the member's change event to the text input's caller as text", () => {
    const { seen, ui } = double("controls.TextInput");
    const onChange = vi.fn();
    render(withProvider(<TextInput value="" onChange={onChange} />, ui));
    (seen[0].onChange as (event: unknown) => void)({ target: { value: "deck" } });
    expect(onChange).toHaveBeenCalledWith("deck");
  });

  it("draws each control's fallback through the library's focus wrapper", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const changes: unknown[] = [];
    const record = (value: unknown) => void changes.push(value);
    const { container } = render(
      withProvider(
        <ControlGroup title="Network">
          <ToggleRow label="Wi-Fi" description="Stay online" checked onChange={record} />
          <SliderRow label="Volume" icon={icon} value={4} min={0} max={10} onChange={record} />
          <ActionButton onActivate={() => record("pressed")}>Check now</ActionButton>
          <TextInput value="deck" placeholder="Name" onChange={record} />
        </ControlGroup>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    expect(container.querySelector(".sh-section__title")?.textContent).toBe("Network");
    const toggle = container.querySelector(".sh-row[role='switch']");
    expect(toggle?.getAttribute("aria-checked")).toBe("true");
    expect(toggle?.textContent).toBe("Wi-FiStay online");
    const slider = container.querySelector("[role='slider']");
    expect(slider?.getAttribute("aria-valuenow")).toBe("4");
    expect(slider?.querySelector(".sh-slider__icon [data-icon]")).not.toBeNull();
    const input = container.querySelector(".sh-input > input") as HTMLInputElement;
    expect([input.value, input.placeholder]).toEqual(["deck", "Name"]);
    expect(container.querySelector("label")).toBeNull();

    click(toggle);
    click(container.querySelector(".sh-btn"));
    type(input, "decks");
    expect(changes).toEqual([false, "pressed", "decks"]);
    const stops = calls.flatMap((props) => String(props.className).split(" "));
    expect(stops).toEqual(expect.arrayContaining(["sh-row", "sh-row__main", "sh-btn", "sh-input"]));
  });

  it("moves the fallback slider by its step and passes a disabled state on", () => {
    const onChange = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <SliderRow label="Volume" value={4} min={0} max={10} step={2} onChange={onChange} />
          <ToggleRow label="Wi-Fi" checked onChange={onChange} disabled />
          <ActionButton onActivate={onChange} disabled>
            Check now
          </ActionButton>
        </>,
      ),
    );
    key(container.querySelector("[role='slider']"), "ArrowRight");
    expect(onChange).toHaveBeenLastCalledWith(6);
    const disabled = container.querySelectorAll("[aria-disabled='true'], :disabled");
    expect(disabled).toHaveLength(2);
    click(container.querySelector(".sh-row[role='switch']"));
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("gives the client a list numbered from 1 as its own numbered list", () => {
    const { seen, ui } = double("text.RichText");
    render(withProvider(<RichText blocks={readNotes("1. first\n2. second").blocks} />, ui));
    expect(seen[0].text).toBe("[olist][*]first[*]second[/olist]");
  });

  it("draws the notes' blocks itself, a link as its text", () => {
    const { container } = render(withProvider(<RichText blocks={readNotes(NOTES).blocks} />));
    const notes = container.querySelector(".sh-notes") as HTMLElement;
    expect(Array.from(notes.children, (block) => block.tagName)).toEqual([
      "H3",
      "P",
      "UL",
      "OL",
      "PRE",
    ]);
    const paragraph = notes.querySelector("p") as HTMLElement;
    expect(paragraph.textContent).toBe("Some bold and soft code, the full notes and [x].");
    expect(paragraph.querySelector("strong")?.textContent).toBe("bold");
    expect(paragraph.querySelector("em")?.textContent).toBe("soft");
    expect(paragraph.querySelector("code")?.textContent).toBe("code");
    expect(notes.querySelector("ol")?.getAttribute("start")).toBe("3");
    expect(notes.querySelector("pre")?.textContent).toBe("a\n\nb");
    expect(container.querySelector("a")).toBeNull();
  });
});

describe("Release notes view", () => {
  const long = `${NOTES}\n\n${"A long line of notes.\n".repeat(1000)}`;
  const view = (notes?: string) => (
    <ShReleaseNotes
      title="1.4.0"
      date="12 March"
      notes={notes}
      address="https://example.invalid/notes"
      cutText="The notes go on at the address below."
    />
  );
  const stops = (container: HTMLElement) =>
    Array.from(container.querySelectorAll(".sh-release__stop"), (stop) => stop.textContent);

  it("draws the title and date itself, the body through the host's rich text", () => {
    const { seen, ui } = double("text.RichText");
    const { container } = render(withProvider(view(NOTES), ui));
    expect(container.querySelector(".sh-release__title")?.textContent).toBe("1.4.0");
    expect(container.querySelector(".sh-release__date")?.textContent).toBe("12 March");
    expect(seen.map((props) => props.text).join("")).toBe(MARKUP);
    expect(container.querySelectorAll("[data-member='text.RichText']")).toHaveLength(5);
    expect(container.querySelector(".sh-notes")).toBeNull();
    expect(stops(container).pop()).toBe("https://example.invalid/notes");
  });

  it("draws all of it itself without one, each block a focus stop", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(view(NOTES), { focus: { FocusTarget: MockFocusable } }),
    );
    expect(container.querySelectorAll(".sh-release__stop .sh-notes")).toHaveLength(5);
    expect(stops(container)).toEqual([
      "What changed",
      "Some bold and soft code, the full notes and [x].",
      "onetwo",
      "thirdfourth",
      "a\n\nb",
      "https://example.invalid/notes",
    ]);
    expect(calls).toHaveLength(6);
    expect(calls.every((props) => typeof props.onActivate === "function")).toBe(true);
    expect(container.querySelector("a")).toBeNull();
  });

  it("shows the caller's line after notes that were cut, and nothing for none", () => {
    const cut = render(withProvider(view(long))).container;
    expect(stops(cut).slice(-2)).toEqual([
      "The notes go on at the address below.",
      "https://example.invalid/notes",
    ]);
    const whole = render(withProvider(view(NOTES))).container;
    expect(whole.textContent).not.toContain("The notes go on");
    const bare = render(
      withProvider(<ShReleaseNotes title="1.4.0" cutText="The notes go on." />),
    ).container;
    expect(bare.querySelector(".sh-release")?.textContent).toBe("1.4.0");
    expect(stops(bare)).toEqual([]);
  });
});
