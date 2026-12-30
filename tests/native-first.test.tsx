import { act, cloneElement, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  ShButton,
  ShButtonSet,
  ShCollapsible,
  ShContextBridge,
  ShDropdownRow,
  ShKeptSection,
  createShSectionMemory,
  ShProvider,
  ShRow,
  ShSection,
  ShSliderRow,
  ShTextField,
  ShToggleRow,
  ShValueRow,
} from "../src";
import type {
  HostUiPort,
  ShButtonProps,
  ShDropdownRowProps,
  ShSectionProps,
  ShSliderRowProps,
  ShTextFieldProps,
  ShToggleRowProps,
  ShValueRowProps,
} from "../src";
import { DialogRoot } from "../src/provider";
import { click, readCss, render, silenced, withProvider } from "./helpers";
import type { Recorded } from "./helpers";

// A member double at `path`, recording the props of each render, which throws while `broken.now`
// is set.
function double(path: string, revision?: unknown) {
  const seen: Recorded[] = [];
  const broken = { now: false };
  const Member = (props: Recorded) => {
    seen.push(props);
    if (broken.now) throw new Error("the member cannot draw this");
    return <div data-member={path}>{props.children as ReactNode}</div>;
  };
  const [family, name] = path.split(".");
  const ui = {
    [family]: { [name]: Member },
    revisions: revision === undefined ? undefined : { [path]: revision },
  } as HostUiPort;
  return { seen, ui, broken };
}

const noop = () => undefined;
const OPTIONS = [
  { value: "a", label: "Alpha" },
  { value: "b", label: "Beta" },
];

// Each piece drawn plainly, the client's props its member gets, and what tells its own piece apart.
const PAIRS: ReadonlyArray<{
  path: string;
  element: ReactElement;
  props: Recorded;
  own: string;
}> = [
  {
    path: "controls.ToggleRow",
    element: <ShToggleRow label="Wi-Fi" description="Stay online" checked onChange={noop} />,
    props: { label: "Wi-Fi", description: "Stay online", checked: true, onChange: noop },
    own: ".sh-row[role='switch']",
  },
  {
    path: "controls.SliderRow",
    element: <ShSliderRow label="Volume" value={4} min={0} max={10} onChange={noop} />,
    props: { label: "Volume", value: 4, min: 0, max: 10, step: 1, onChange: noop },
    own: ".sh-slider-row",
  },
  {
    path: "controls.ActionButton",
    element: <ShButton onActivate={noop}>Check now</ShButton>,
    props: { onClick: expect.any(Function), children: expect.anything() },
    own: "button.sh-btn",
  },
  {
    path: "controls.LabeledRow",
    element: <ShValueRow label="Version" description="Installed" value="1.2.0" />,
    props: { label: "Version", description: "Installed", children: expect.anything() },
    own: ".sh-row",
  },
  {
    path: "controls.TextInput",
    element: <ShTextField id="name" label="Name" value="deck" placeholder="Type" onChange={noop} />,
    props: {
      value: "deck",
      placeholder: "Type",
      className: "sh-input__field",
      onChange: expect.any(Function),
    },
    own: ".sh-input > input",
  },
  {
    path: "choice.PickerRow",
    element: (
      <ShDropdownRow label="Order" options={OPTIONS} value="b" menuTitle="Order" onChange={noop} />
    ),
    props: {
      label: "Order",
      rgOptions: [
        { data: 0, label: "Alpha" },
        { data: 1, label: "Beta" },
      ],
      selectedOption: 1,
      onChange: expect.any(Function),
    },
    own: ".sh-row[aria-haspopup='listbox']",
  },
  {
    path: "page.ControlGroup",
    element: (
      <ShSection title="Network">
        <span>rows</span>
      </ShSection>
    ),
    props: { title: "Network", children: expect.anything() },
    own: "section.sh-section",
  },
];

const drawn = (element: ReactElement, ui: HostUiPort) =>
  render(withProvider(element, ui)).container;

describe("Native first", () => {
  it.each(PAIRS)("draws $path with its revision's props when the port has it", (pair) => {
    const { seen, ui } = double(pair.path);
    const container = drawn(pair.element, ui);
    expect(seen).toEqual([pair.props]);
    expect(container.querySelector(`[data-member='${pair.path}']`)).not.toBeNull();
    expect(container.querySelector(pair.own)).toBeNull();
  });

  it.each(PAIRS)("draws its own piece for $path without the member", (pair) => {
    const container = drawn(pair.element, {});
    expect(container.querySelector(pair.own)).not.toBeNull();
    expect(container.querySelector("[data-member]")).toBeNull();
  });

  it.each(PAIRS)("draws its own piece for $path at a revision it does not know", (pair) => {
    for (const revision of [2, 0, "1"]) {
      const { seen, ui } = double(pair.path, revision);
      const container = drawn(pair.element, ui);
      expect(seen, String(revision)).toEqual([]);
      expect(container.querySelector(pair.own), String(revision)).not.toBeNull();
    }
  });

  it.each(PAIRS)("draws its own piece for $path when the member throws, once told", (pair) => {
    silenced();
    const { ui, broken } = double(pair.path);
    const reportFailure = vi.fn();
    broken.now = true;
    const told = { ...ui, reportFailure };
    const { container, rerender } = render(withProvider(pair.element, told));
    expect(container.querySelector(pair.own)).not.toBeNull();
    expect(reportFailure.mock.calls).toEqual([[pair.path, "Error: the member cannot draw this"]]);

    broken.now = false;
    rerender(withProvider(pair.element, told));
    expect(container.querySelector("[data-member]")).toBeNull();
    expect(reportFailure).toHaveBeenCalledTimes(1);
  });
});

// Pieces asking for something only the library's own draws, with the member they would borrow.
const OWN_ONLY: ReadonlyArray<[string, string, ReactElement]> = [
  ["a toggle row with an icon", "controls.ToggleRow", toggle({ icon: <svg /> })],
  ["a toggle row with buttons after it", "controls.ToggleRow", toggle({ after: <span /> })],
  ["a toggle row with a thick line", "controls.ToggleRow", toggle({ line: "thick" })],
  ["a toggle row with a footer hint", "controls.ToggleRow", toggle({ okLabel: "Turn on" })],
  ["a toggle row with a node for label", "controls.ToggleRow", toggle({ label: <b>Wi-Fi</b> })],
  ["a slider with its value's text", "controls.SliderRow", slider({ formatValue: String })],
  ["a slider with marks", "controls.SliderRow", slider({ marks: [{ value: 0, label: "0" }] })],
  ["a primary button", "controls.ActionButton", button({ variant: "primary" })],
  ["an icon button", "controls.ActionButton", button({ shape: "square", ariaLabel: "Back" })],
  ["a button with an icon", "controls.ActionButton", button({ icon: <svg /> })],
  ["a button with a count", "controls.ActionButton", button({ count: 2 })],
  ["a row with an action", "controls.LabeledRow", <ShRow label="Open" onActivate={noop} />],
  ["a read-only row that takes focus", "controls.LabeledRow", value({ focusable: true })],
  ["a disabled value row", "controls.LabeledRow", value({ disabled: true })],
  ["an inline text field", "controls.TextInput", field({ inline: true, label: "Name" })],
  ["a text field that takes Enter", "controls.TextInput", field({ onSubmit: noop })],
  ["an address field", "controls.TextInput", field({ type: "url" })],
  ["a dropdown with a description", "choice.PickerRow", dropdown({ description: "How" })],
  ["a dropdown off its options", "choice.PickerRow", dropdown({ value: "z" })],
  ["a page section", "page.ControlGroup", <ShSection title="Network" variant="page" />],
  ["a section inside a client's tab", "page.ControlGroup", section({ variant: "tab" })],
  ["a section with a header control", "page.ControlGroup", section({ headerControl: <span /> })],
  ["a section with a count", "page.ControlGroup", section({ count: 3 })],
  ["a toggle row asked to be its own", "controls.ToggleRow", toggle({ own: true })],
  ["a slider asked to be its own", "controls.SliderRow", slider({ own: true })],
  ["a button asked to be its own", "controls.ActionButton", button({ own: true })],
  ["a value row asked to be its own", "controls.LabeledRow", value({ own: true })],
  ["a text field asked to be its own", "controls.TextInput", field({ own: true })],
  ["a dropdown asked to be its own", "choice.PickerRow", dropdown({ own: true })],
  ["a section asked to be its own", "page.ControlGroup", section({ own: true })],
];

function toggle(extra: Partial<ShToggleRowProps>) {
  return <ShToggleRow label="Wi-Fi" checked onChange={noop} {...extra} />;
}

function slider(extra: Partial<ShSliderRowProps>) {
  return <ShSliderRow label="Volume" value={4} min={0} max={10} onChange={noop} {...extra} />;
}

function button(extra: Partial<ShButtonProps>) {
  return (
    <ShButton onActivate={noop} {...extra}>
      Save
    </ShButton>
  );
}

function value(extra: Partial<ShValueRowProps>) {
  return <ShValueRow label="Version" value="1.2.0" {...extra} />;
}

function field(extra: Partial<ShTextFieldProps>) {
  const props = {
    id: "name",
    label: "Name",
    value: "",
    onChange: noop,
    ...extra,
  } as ShTextFieldProps;
  return <ShTextField {...props} />;
}

function dropdown(extra: Partial<ShDropdownRowProps>) {
  return (
    <ShDropdownRow
      label="Order"
      options={OPTIONS}
      value="a"
      menuTitle="Order"
      onChange={noop}
      {...extra}
    />
  );
}

function section(extra: Partial<ShSectionProps>) {
  return <ShSection title="Network" {...extra} />;
}

describe("Native first, the library's own extras", () => {
  it.each(OWN_ONLY)("draws its own piece for %s", (_, path, element) => {
    const { seen, ui } = double(path);
    const container = drawn(element, ui);
    expect(seen).toEqual([]);
    expect(container.querySelector("[data-member]")).toBeNull();
  });

  it("draws a lent toggle row's children one level deeper while it is on", () => {
    const { ui } = double("controls.ToggleRow");
    const panel = (checked: boolean) =>
      withProvider(
        <ShToggleRow label="Wi-Fi" checked={checked} onChange={noop}>
          <ShToggleRow label="Roaming" checked={false} onChange={noop} />
        </ShToggleRow>,
        ui,
      );
    const { container, rerender } = render(panel(true));
    const frames = Array.from(
      container.querySelectorAll(".sh-member-row"),
      (frame) => (frame as HTMLElement).dataset.shIndent ?? "-",
    );
    expect(frames).toEqual(["-", "1"]);
    expect(container.querySelector(".sh-row-children [data-member]")).not.toBeNull();

    rerender(panel(false));
    expect(container.querySelectorAll("[data-member]")).toHaveLength(1);
    expect(container.querySelector(".sh-row-children")).toBeNull();
  });

  it("indents a lent row by the level it is given", () => {
    const { ui } = double("controls.SliderRow");
    const container = drawn(
      <ShSliderRow label="Volume" value={4} min={0} max={10} indent={2} onChange={noop} />,
      ui,
    );
    expect(container.querySelector(".sh-member-row")?.getAttribute("data-sh-indent")).toBe("2");
  });

  it("keeps a lent button in place while busy, its press doing nothing", () => {
    const { seen, ui } = double("controls.ActionButton");
    const onActivate = vi.fn();
    const saving = (busy?: string) =>
      withProvider(
        <ShButton onActivate={onActivate} busy={busy}>
          Save
        </ShButton>,
        ui,
      );
    const { container, rerender } = render(saving());
    const member = container.querySelector("[data-member]");
    rerender(saving("Saving"));
    expect(container.querySelector("[data-member]")).toBe(member);
    expect(member?.textContent).toBe("Saving");
    expect(member?.querySelector(".sh-spinner")).not.toBeNull();
    act(() => (seen[seen.length - 1].onClick as () => void)());
    expect(onActivate).not.toHaveBeenCalled();

    rerender(saving());
    act(() => (seen[seen.length - 1].onClick as () => void)());
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("lays lent buttons out in a button set as its own", () => {
    const { ui } = double("controls.ActionButton");
    const container = drawn(
      <ShButtonSet fill>
        <ShButton onActivate={noop}>Cancel</ShButton>
        <ShButton onActivate={noop}>Save</ShButton>
      </ShButtonSet>,
      ui,
    );
    const set = container.querySelector(".sh-btn-set");
    expect(Array.from(set?.children ?? [], (child) => child.className)).toEqual([
      "sh-member-button",
      "sh-member-button",
    ]);
  });

  it("gives the dropdown's caller the value of the option the client's row picked", () => {
    const { seen, ui } = double("choice.PickerRow");
    const onChange = vi.fn();
    const values = [{ id: 7 }, { id: 9 }];
    const options = values.map((v) => ({ value: v, label: `Item ${v.id}` }));
    drawn(
      <ShDropdownRow
        label="Item"
        options={options}
        value={values[0]}
        menuTitle="Item"
        onChange={onChange}
      />,
      ui,
    );
    expect(seen[0].selectedOption).toBe(0);
    (seen[0].onChange as (option: unknown) => void)({ data: 1, label: "Item 9" });
    expect(onChange).toHaveBeenCalledWith(values[1]);
  });

  it("takes nothing the client's row hands back that names no option", () => {
    const { seen, ui } = double("choice.PickerRow");
    const onChange = vi.fn();
    drawn(
      <ShDropdownRow
        label="Order"
        options={OPTIONS}
        value="a"
        menuTitle="Order"
        onChange={onChange}
      />,
      ui,
    );
    const pick = seen[0].onChange as (option?: unknown) => void;
    for (const picked of [{ data: 5 }, { data: -1 }, { data: "1" }, {}, undefined]) pick(picked);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("keeps a dropdown its own while one of its options cannot be picked", () => {
    const { seen, ui } = double("choice.PickerRow");
    const options = [OPTIONS[0], { ...OPTIONS[1], disabled: true }];
    drawn(
      <ShDropdownRow label="Order" options={options} value="a" menuTitle="Order" onChange={noop} />,
      ui,
    );
    expect(seen).toEqual([]);
  });

  it("puts a lent group's rows and note in the library's box inside it", () => {
    const { ui } = double("page.ControlGroup");
    const container = drawn(
      <ShSection title="Network" note="Changed in Settings">
        <ShButton onActivate={noop}>Check now</ShButton>
      </ShSection>,
      ui,
    );
    const rows = container.querySelector("[data-member] > .sh-section-rows");
    const [first, note] = Array.from(rows?.children ?? []);
    expect(first.classList.contains("sh-btn")).toBe(true);
    expect(note.className).toBe("sh-section__note");
  });

  it("lends the client's group inside a collapsible section too, open or kept", () => {
    const { seen, ui } = double("page.ControlGroup");
    const container = drawn(
      <>
        <ShCollapsible title="Behavior">
          <ShSection title="Network">
            <span>rows</span>
          </ShSection>
        </ShCollapsible>
        <ShKeptSection id="tools" memory={createShSectionMemory()} title="Tools">
          <ShSection title="Storage" />
        </ShKeptSection>
        <ShSection title="Display" />
      </>,
      ui,
    );
    expect(seen.map((props) => props.title)).toEqual(["Network", "Storage", "Display"]);
    const folded = container.querySelectorAll(
      ".sh-collapsible__content [data-member] > .sh-section-rows",
    );
    expect(folded).toHaveLength(2);
  });

  it("frames every lent piece it sets in a folded group's rows", () => {
    const ui: Record<string, Record<string, unknown>> = {};
    for (const { path } of PAIRS) {
      const [family, name] = path.split(".");
      const one = double(path).ui as unknown as Record<string, Record<string, unknown>>;
      ui[family] = { ...ui[family], [name]: one[family][name] };
    }
    const pieces = PAIRS.filter((pair) => pair.path !== "page.ControlGroup");
    const container = drawn(
      <ShCollapsible title="Behavior">
        <ShSection title="Network">
          {pieces.map((pair) => cloneElement(pair.element, { key: pair.path }))}
        </ShSection>
      </ShCollapsible>,
      ui as unknown as HostUiPort,
    );
    const rows = container.querySelector(
      ".sh-collapsible__content [data-member] > .sh-section-rows",
    );
    const kids = Array.from(rows?.children ?? []);
    expect(kids).toHaveLength(pieces.length);
    for (const kid of kids) expect(kid.className).toMatch(/^sh-/);
    expect(rows?.querySelectorAll("[data-member]")).toHaveLength(pieces.length);
  });

  it.each(["client", "own"] as const)(
    "sets its own section in a fold on the fold's own column, %s look",
    (look) => {
      const { seen, ui } = double("controls.LabeledRow");
      const { container } = render(
        <ShProvider pluginId="test-plugin" ui={ui} look={look}>
          <ShCollapsible title="Behavior">
            <ShSection title="Network">
              <ShRow label="Address" />
            </ShSection>
          </ShCollapsible>
        </ShProvider>,
      );
      const own = container.querySelector(".sh-collapsible__content > section.sh-section");
      expect(own?.querySelector(":scope > .sh-section__header")).not.toBeNull();
      expect(seen).toHaveLength(look === "client" ? 1 : 0);
    },
  );

  it("gives its own section no side inset, so only its header and rows carry one", () => {
    const sheets = readCss("tokens.css") + readCss("base.css");
    const rules = Array.from(sheets.matchAll(/([^{}]+)\{([^{}]*)\}/g));
    const onSection = rules.filter(([, selector]) =>
      /\.sh-section(\[[^\]]*\]|:where\([^)]*\))*\s*$/.test(selector),
    );
    expect(onSection.length).toBeGreaterThan(0);
    for (const [, selector, body] of onSection) {
      expect(body, selector).not.toMatch(
        /\b(padding|margin)(-(inline(-start|-end)?|left|right))?\s*:/,
      );
    }
    expect(sheets).toMatch(
      /\.sh-section__header \{[^}]*padding: var\(--sh-pad-y\) var\(--sh-pad-x\)/,
    );
  });

  // The stylesheet's rules that read or set the client's reach, in their order: a lent toggle
  // row, a section's rows, a raw client field.
  const rowRules = () =>
    Array.from(readCss("base.css").matchAll(/([^{}]+)\{([^{}]*)\}/g), ([, selector, body]) => ({
      selector: selector
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/\s+/g, " ")
        .trim(),
      body: body.replace(/\s+/g, " ").trim(),
    })).filter(({ body }) => body.includes("--field-negative-horizontal-margin"));

  // The client's group as it is built: its title, then a box that holds the caller's content.
  const clientGroup = (seen: Recorded[]) => ({
    page: {
      ControlGroup: (props: Recorded) => {
        seen.push(props);
        return (
          <div data-member="page.ControlGroup">
            <div>{props.title as ReactNode}</div>
            <div>{props.children as ReactNode}</div>
          </div>
        );
      },
    },
  });

  const matching = (root: Element, selector: string) =>
    Array.from(root.querySelectorAll("*")).filter((element) => element.matches(selector));

  it("gives a raw client field the row's inset in the client's group and the panel section", () => {
    const raw = rowRules()[2];
    expect(raw.body).toBe(
      "--field-negative-horizontal-margin: 0px; padding-inline: var(--sh-pad-x);",
    );
    const sections = (ui: HostUiPort) =>
      drawn(
        <>
          <ShCollapsible title="Behavior">
            <ShSection title="Network">
              <div className="field">In a fold</div>
            </ShSection>
          </ShCollapsible>
          <ShSection title="Display">
            <div className="field">Outside</div>
          </ShSection>
          <ShSection title="Backups" variant="page">
            <div className="hint">A page's own line</div>
          </ShSection>
        </>,
        ui,
      );
    const text = (root: Element) => matching(root, raw.selector).map((el) => el.textContent);
    expect(text(sections(clientGroup([]) as unknown as HostUiPort))).toEqual([
      "In a fold",
      "Outside",
    ]);
    expect(text(sections({} as HostUiPort))).toEqual(["In a fold", "Outside"]);
  });

  it("pulls the rows over the group's inset by the client's own reach, in a fold or not", () => {
    const [, rows] = rowRules();
    expect(rows.selector).toBe(":where([data-sh-plugin]) .sh-section-rows");
    expect(rows.body).toContain(
      "margin-inline: calc(-1 * var(--field-negative-horizontal-margin, 0px));",
    );
    expect(readCss("base.css")).not.toMatch(/:has\(> \* > \.sh-section-rows\)/);
    const seen: Recorded[] = [];
    const container = drawn(
      <ShCollapsible title="Behavior">
        <ShSection title="Outer" variant="list">
          <ShSection title="Inner" variant="list">
            <ShRow label="Address" />
          </ShSection>
          <ShSection title="Network">
            <ShRow label="Wi-Fi" />
          </ShSection>
        </ShSection>
      </ShCollapsible>,
      clientGroup(seen) as unknown as HostUiPort,
    );
    expect(seen.map((props) => props.title)).toEqual(["Network"]);
    const pulled = matching(container, rows.selector);
    expect(pulled.map((element) => element.parentElement?.parentElement?.dataset.member)).toEqual([
      "page.ControlGroup",
    ]);
  });

  it("keeps the label line of a field whose box the client draws", () => {
    const { seen, ui } = double("controls.TextInput");
    const onChange = vi.fn();
    const container = drawn(
      <ShTextField
        id="name"
        label="Name"
        description="Shown to friends"
        value=""
        onChange={onChange}
      />,
      ui,
    );
    expect(container.querySelector(".sh-field__label")?.textContent).toBe("Name");
    expect(container.querySelector(".sh-field__desc")?.textContent).toBe("Shown to friends");
    expect(container.querySelector(".sh-field .sh-input > [data-member]")).not.toBeNull();
    (seen[0].onChange as (event: unknown) => void)({ target: { value: "deck" } });
    expect(onChange).toHaveBeenCalledWith("deck");
  });

  it("gives the lent labeled row the row's control as its child", () => {
    const { ui } = double("controls.LabeledRow");
    const container = drawn(<ShValueRow label="Version" value="1.2.0" mono />, ui);
    const value = container.querySelector("[data-member] > .sh-row__value");
    expect(value?.textContent).toBe("1.2.0");
    expect(value?.classList.contains("sh-mono")).toBe(true);
  });

  it("draws its own pieces in the compact density and tells the host once", () => {
    const reportFallback = vi.fn();
    const ui: HostUiPort = {
      ...double("controls.ToggleRow").ui,
      reportFallback,
    };
    const { container } = render(
      <ShProvider pluginId="test-plugin" ui={ui} density="compact">
        <ShToggleRow label="Wi-Fi" checked onChange={noop} />
        <ShToggleRow label="Bluetooth" checked onChange={noop} />
      </ShProvider>,
    );
    expect(container.querySelectorAll(".sh-row[role='switch']")).toHaveLength(2);
    expect(reportFallback.mock.calls).toEqual([["controls.ToggleRow", "compact"]]);
  });

  it("toggles the own row as before when the port has no member", () => {
    const onChange = vi.fn();
    const container = drawn(<ShToggleRow label="Wi-Fi" checked onChange={onChange} />, {});
    click(container.querySelector(".sh-row[role='switch']"));
    expect(onChange).toHaveBeenCalledWith(false);
  });
});

describe("Native first, the own look", () => {
  it.each(PAIRS)("draws its own piece for $path in the own look", (pair) => {
    const { seen, ui } = double(pair.path);
    const { container } = render(
      <ShProvider pluginId="test-plugin" ui={ui} look="own">
        {pair.element}
      </ShProvider>,
    );
    expect(seen).toEqual([]);
    expect(container.querySelector(pair.own)).not.toBeNull();
  });

  it("lends again inside a client look within the own one", () => {
    const { seen, ui } = double("controls.ToggleRow");
    render(
      <ShProvider pluginId="test-plugin" ui={ui} look="own">
        <ShProvider pluginId="test-plugin" look="client">
          <ShToggleRow label="Wi-Fi" checked onChange={noop} />
        </ShProvider>
      </ShProvider>,
    );
    expect(seen).toHaveLength(1);
  });
});

// A member that draws a button, so it can take the focus. A piece is drawn again with a copy of
// its element, as a parent's draw gives it.
function focusableDouble(path: string) {
  const seen: Recorded[] = [];
  const Member = (props: Recorded) => {
    seen.push(props);
    return (
      <button type="button" data-member={path}>
        {props.children as ReactNode}
      </button>
    );
  };
  const [family, name] = path.split(".");
  return { seen, members: { [family]: { [name]: Member } } };
}

// The members that draw the caller's content wait for the piece to be mounted anew.
const joinsLate = ({ path }: { path: string }) =>
  path !== "controls.LabeledRow" && path !== "page.ControlGroup";

describe("Native first, a member the port gets later", () => {
  it.each(PAIRS.filter(joinsLate))(
    "draws $path at the next draw once the port holds it",
    (pair) => {
      const ui: HostUiPort = {};
      const { container, rerender } = render(withProvider(pair.element, ui));
      expect(container.querySelector(pair.own)).not.toBeNull();

      const later = double(pair.path);
      Object.assign(ui, later.ui);
      rerender(withProvider(cloneElement(pair.element), ui));
      expect(container.querySelector(pair.own)).toBeNull();
      expect(later.seen[later.seen.length - 1]).toEqual(pair.props);
    },
  );

  it("draws the member of a port given in place of the first", () => {
    const element = <ShToggleRow label="Wi-Fi" checked onChange={noop} />;
    const { container, rerender } = render(withProvider(element, {}));
    const later = double("controls.ToggleRow");
    rerender(withProvider(element, later.ui));
    expect(container.querySelector("[data-member]")).not.toBeNull();
    expect(later.seen).toHaveLength(1);
  });

  it("keeps the caller's state across the swap", () => {
    const ui: HostUiPort = {};
    const later = double("controls.ToggleRow");
    let redraw = () => {};
    function Panel() {
      const [on, setOn] = useState(false);
      const [, setDraws] = useState(0);
      redraw = () => setDraws((n) => n + 1);
      return <ShToggleRow label="Wi-Fi" checked={on} onChange={setOn} />;
    }
    const { container } = render(withProvider(<Panel />, ui));
    click(container.querySelector(".sh-row[role='switch']"));
    Object.assign(ui, later.ui);
    act(() => redraw());
    expect(later.seen[later.seen.length - 1].checked).toBe(true);
  });

  it("leaves the focus where it is when it was not in the piece", () => {
    const ui: HostUiPort = {};
    const panel = () => (
      <>
        <button type="button" className="elsewhere" />
        <ShToggleRow label="Wi-Fi" checked onChange={noop} />
      </>
    );
    const { container, rerender } = render(withProvider(panel(), ui));
    const elsewhere = container.querySelector<HTMLElement>(".elsewhere");
    elsewhere?.focus();

    Object.assign(ui, focusableDouble("controls.ToggleRow").members);
    rerender(withProvider(panel(), ui));
    expect(container.querySelector("[data-member]")).not.toBeNull();
    expect(document.activeElement).toBe(elsewhere);
  });
});

// A port whose host tells its listeners after each change.
function noticedPort() {
  const listeners = new Set<() => void>();
  const ui: HostUiPort = {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
  const tell = () => {
    for (const listener of listeners) listener();
  };
  return { ui, tell, listeners };
}

describe("Native first, a port that tells of its changes", () => {
  it("draws the member as soon as the port tells", async () => {
    const { ui, tell } = noticedPort();
    const { container } = render(
      withProvider(<ShToggleRow label="Wi-Fi" checked onChange={noop} />, ui),
    );
    Object.assign(ui, focusableDouble("controls.ToggleRow").members);
    await act(async () => tell());
    expect(container.querySelector("[data-member]")).not.toBeNull();
  });

  it("keeps the focus in place when the port swaps a member for another", async () => {
    const { ui, tell } = noticedPort();
    Object.assign(ui, focusableDouble("controls.ToggleRow").members);
    const row = <ShToggleRow label="Wi-Fi" checked onChange={noop} />;
    const { container } = render(withProvider(row, ui));
    const before = container.querySelector<HTMLElement>("[data-member]");
    before?.focus();

    Object.assign(ui, focusableDouble("controls.ToggleRow").members);
    await act(async () => tell());
    const after = container.querySelector("[data-member]");
    expect(after).not.toBe(before);
    expect(document.activeElement).toBe(after);
  });

  it("draws once for the notices of one task", async () => {
    const { ui, tell } = noticedPort();
    render(withProvider(<ShToggleRow label="Wi-Fi" checked onChange={noop} />, ui));
    const later = double("controls.ToggleRow");
    Object.assign(ui, later.ui);
    await act(async () => {
      tell();
      tell();
      tell();
    });
    expect(later.seen).toHaveLength(1);
    await act(async () => tell());
    expect(later.seen).toHaveLength(2);
  });

  it("goes back to its own piece when the member leaves the port", async () => {
    const { ui, tell } = noticedPort();
    const lent = double("controls.ActionButton");
    Object.assign(ui, lent.ui);
    const { container } = render(withProvider(<ShButton onActivate={noop}>Check</ShButton>, ui));
    expect(container.querySelector("[data-member]")).not.toBeNull();
    Object.assign(ui, { controls: {} });
    await act(async () => tell());
    expect(container.querySelector("button.sh-btn")).not.toBeNull();
  });

  it("follows the port from each root, and stops when they go", () => {
    const { ui, listeners } = noticedPort();
    const { unmount } = render(
      <ShProvider pluginId="test-plugin" ui={ui}>
        <ShProvider pluginId="test-plugin">
          <ShToggleRow label="Wi-Fi" checked onChange={noop} />
        </ShProvider>
      </ShProvider>,
    );
    expect(listeners.size).toBe(2);
    unmount();
    expect(listeners.size).toBe(0);
  });

  it("draws a dialog root's pieces again when its port tells", async () => {
    const { ui, tell, listeners } = noticedPort();
    const value = { pluginId: "test-plugin", ui, input: "gamepad" as const };
    const { container, unmount } = render(
      <DialogRoot value={value}>
        <ShContextBridge value={value}>
          <ShButton onActivate={noop}>Close</ShButton>
        </ShContextBridge>
      </DialogRoot>,
    );
    Object.assign(ui, double("controls.ActionButton").ui);
    await act(async () => tell());
    expect(container.querySelector("[data-member]")).not.toBeNull();
    unmount();
    expect(listeners.size).toBe(0);
  });

  it("draws as before with a subscription that throws", () => {
    const ui: HostUiPort = {
      subscribe: () => {
        throw new Error("no port");
      },
    };
    const { container, unmount } = render(
      withProvider(<ShToggleRow label="Wi-Fi" checked onChange={noop} />, ui),
    );
    expect(container.querySelector(".sh-row[role='switch']")).not.toBeNull();
    expect(unmount).not.toThrow();
  });
});
