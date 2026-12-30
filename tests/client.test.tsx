import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { act, cloneElement, useEffect } from "react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, it, onTestFinished, vi } from "vitest";
import * as library from "../src";
import { ShIndent, ShProvider, ShSection } from "../src";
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
import {
  Caught,
  caughtIn,
  click,
  createMockFocusable,
  key,
  recordListeners,
  render,
  silenced,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

type Kind = "component" | "helper" | "data";
type Families = Exclude<
  keyof HostUiPort,
  | "revisions"
  | "reportFailure"
  | "reportFallback"
  | "look"
  | "clientLook"
  | "subscribe"
  | "keyboard"
>;

// The members a host may lend beyond the contract's table.
type Beyond = "unconfirmedCodes" | "ActionMenuBranch" | "ActionMenuLine";

// Every member of the port with its kind; the type keeps the list in step with the port.
const PORT: {
  [F in Families]-?: Record<Exclude<keyof NonNullable<HostUiPort[F]>, Beyond>, Kind>;
} = {
  focus: { FocusTarget: "component", moveTo: "helper", buttonCodes: "data" },
  dialogs: { open: "helper", DialogFrame: "component", ConfirmPrompt: "component" },
  choice: {
    openMenu: "helper",
    ActionMenu: "component",
    ActionMenuItem: "component",
    initialItem: "data",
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

const THROWN = "Error: the member cannot draw this";

// A member double at `path`, recording the props of each render. It throws for the label "broken"
// and while `broken.now` is set.
function double(path: string, revision?: unknown) {
  const seen: Recorded[] = [];
  const broken = { now: false };
  const Member = (props: Recorded) => {
    seen.push(props);
    if (broken.now || props.label === "broken") throw new Error("the member cannot draw this");
    return <div data-member={path}>{props.children as ReactNode}</div>;
  };
  const [family, name] = path.split(".");
  const ui = {
    [family]: { [name]: Member },
    revisions: revision === undefined ? undefined : { [path]: revision },
  } as HostUiPort;
  return { seen, ui, broken };
}

// One port holding a member double at each path, with what each one drew.
function port(paths: readonly string[]) {
  const families: Record<string, Record<string, unknown>> = {};
  const seen: Record<string, Recorded[]> = {};
  for (const path of paths) {
    const made = double(path);
    const [family, name] = path.split(".");
    const members = (made.ui as Record<string, Record<string, unknown>>)[family];
    families[family] = { ...families[family], [name]: members[name] };
    seen[path] = made.seen;
  }
  return { seen, ui: families as HostUiPort };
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

// What the caller gave a member to draw, inside the library's boundary for it.
const inside = (content: unknown) => expect.objectContaining({ props: { children: content } });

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
      icon: inside(icon),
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
    props: { onClick: expect.any(Function), disabled: true, children: inside("Check now") },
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
    props: {
      title: "Network",
      children: inside(
        expect.objectContaining({
          type: "div",
          props: { className: "sh-section-rows", children: [<span>rows</span>, null] },
        }),
      ),
    },
    fallback: "section.sh-section",
  },
  {
    path: "text.RichText",
    element: <RichText blocks={readNotes(NOTES).blocks} />,
    props: { text: MARKUP },
    fallback: ".sh-notes",
  },
];

// Two rows of one member, the first with `label`.
const rows = (label: string) => (
  <>
    <ToggleRow label={label} checked onChange={noop} />
    <ToggleRow label="fine" checked={false} onChange={noop} />
  </>
);

// The first of two rows throws at an update. Its fallback stays as drawn, and the second row
// follows at its next draw, once the port lacks the member.
function takenAway(ui: HostUiPort) {
  const { container, rerender } = render(withProvider(rows("works"), ui));
  expect(container.querySelectorAll("[data-member]")).toHaveLength(2);

  rerender(withProvider(rows("broken"), ui));
  const fallback = container.querySelector(".sh-row[role='switch']");
  expect(fallback?.textContent).toBe("broken");
  expect(container.querySelectorAll("[data-member]")).toHaveLength(1);

  rerender(withProvider(rows("broken"), ui));
  const fallbacks = container.querySelectorAll(".sh-row[role='switch']");
  expect(Array.from(fallbacks, (row) => row.textContent)).toEqual(["broken", "fine"]);
  expect(fallbacks[0]).toBe(fallback);
  expect(container.querySelector("[data-member]")).toBeNull();
}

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

  it.each(WRAPPERS)("draws the fallback of $path at a revision it does not know", (wrapper) => {
    for (const revision of [0, -1, 1.5, Number.NaN, "1", null]) {
      const { seen, ui } = double(wrapper.path, revision);
      const { container } = render(withProvider(wrapper.element, ui));
      expect(seen, String(revision)).toEqual([]);
      expect(container.querySelector(wrapper.fallback), String(revision)).not.toBeNull();
    }
  });

  it("draws wrappers side by side, each by what the port holds for it", () => {
    const { ui } = port(["page.ControlGroup", "controls.SliderRow"]);
    // A family without the toggle row beside its slider row, and an empty family.
    const { container } = render(
      withProvider(
        <ControlGroup title="Network">
          <ToggleRow label="Wi-Fi" checked onChange={noop} />
          <SliderRow label="Volume" value={4} min={0} max={10} onChange={noop} />
          <RichText blocks={readNotes("Notes").blocks} />
        </ControlGroup>,
        { ...ui, text: {} },
      ),
    );
    const group = container.querySelector("[data-member='page.ControlGroup']");
    expect(group?.querySelector(".sh-row[role='switch']")?.textContent).toBe("Wi-Fi");
    expect(group?.querySelector("[data-member='controls.SliderRow']")).not.toBeNull();
    expect(group?.querySelector(".sh-notes")?.textContent).toBe("Notes");
    expect(container.querySelector(".sh-section, .sh-slider-row")).toBeNull();
  });

  it("insets a lent row, button and text input as the library's own pieces beside them", () => {
    const lent = [
      "controls.ToggleRow",
      "controls.SliderRow",
      "controls.ActionButton",
      "controls.TextInput",
    ];
    const panel = (
      <ShSection title="Network">
        <ToggleRow label="Wi-Fi" checked onChange={noop} />
        <SliderRow label="Volume" value={4} min={0} max={10} onChange={noop} />
        <ActionButton onActivate={noop}>Check now</ActionButton>
        <TextInput value="deck" onChange={noop} />
        <ShIndent level={2}>
          <ToggleRow label="Roaming" checked onChange={noop} />
        </ShIndent>
        <ShIndent level={5}>
          <SliderRow label="Balance" value={4} min={0} max={10} onChange={noop} />
        </ShIndent>
      </ShSection>
    );
    const { seen, ui } = port(lent);
    const { container } = render(withProvider(panel, ui));
    const framed = (path: string) =>
      container.querySelectorAll(`section.sh-section > div > [data-member='${path}']`);
    const frames = (path: string) =>
      Array.from(framed(path), (member) => {
        const frame = member.parentElement as HTMLElement;
        expect(frame.childElementCount).toBe(1);
        return `${frame.className}:${frame.dataset.shIndent ?? "-"}`;
      });

    expect(frames("controls.ToggleRow")).toEqual([
      "sh-member-row sh-member-row--switch:-",
      "sh-member-row sh-member-row--switch:2",
    ]);
    expect(frames("controls.SliderRow")).toEqual(["sh-member-row:-", "sh-member-row:3"]);
    expect(frames("controls.ActionButton")).toEqual(["sh-member-button:-"]);
    expect(frames("controls.TextInput")).toEqual(["sh-input:-"]);
    // The frame carries the inset: the row and button members get no class or style for it.
    for (const path of lent.slice(0, 3)) {
      for (const props of seen[path]) expect(props, path).not.toHaveProperty("className");
      for (const props of seen[path]) expect(props, path).not.toHaveProperty("style");
    }

    // Without the members, the library's pieces sit straight in the section, with no frame.
    const fallback = render(withProvider(panel, {})).container;
    expect(fallback.querySelector(".sh-member-row, .sh-member-button")).toBeNull();
    const straight = fallback.querySelectorAll(
      "section.sh-section > :is(.sh-row[role='switch'], .sh-slider-row, .sh-btn, .sh-input)",
    );
    expect(straight).toHaveLength(6);
  });

  it("draws the library's own row, button and field in the compact density", () => {
    const lent = [
      "controls.ToggleRow",
      "controls.SliderRow",
      "controls.ActionButton",
      "controls.TextInput",
      "page.ControlGroup",
    ];
    const { seen, ui } = port(lent);
    const { container } = render(
      <ShProvider pluginId="test-plugin" ui={ui} density="compact">
        <ControlGroup title="Network">
          <ToggleRow label="Wi-Fi" checked onChange={noop} />
          <SliderRow label="Volume" value={4} min={0} max={10} onChange={noop} />
          <ActionButton onActivate={noop}>Check now</ActionButton>
          <TextInput value="deck" onChange={noop} />
        </ControlGroup>
      </ShProvider>,
    );
    for (const path of lent.slice(0, 4)) expect(seen[path] ?? [], path).toEqual([]);
    const group = container.querySelector("[data-member='page.ControlGroup']");
    expect(
      group?.querySelectorAll(":is(.sh-row[role='switch'], .sh-slider-row, .sh-btn, .sh-input)"),
    ).toHaveLength(4);
  });

  it("tells the host once, after the draw, of each control the compact density drew itself", () => {
    const lent = [
      "controls.ToggleRow",
      "controls.SliderRow",
      "controls.ActionButton",
      "controls.TextInput",
      "page.ControlGroup",
    ];
    const drawn: boolean[] = [];
    const reportFallback = vi.fn(() => void drawn.push(!!document.querySelector(".sh-input")));
    const ui: HostUiPort = { ...port(lent).ui, reportFallback };
    const controls = (density: "compact" | "native", label: string) => (
      <ShProvider pluginId="test-plugin" ui={ui} density={density}>
        <ControlGroup title="Network">
          <ToggleRow label={label} checked onChange={noop} />
          <SliderRow label="Volume" value={4} min={0} max={10} onChange={noop} />
          <ActionButton onActivate={noop}>Check now</ActionButton>
          <TextInput value="deck" onChange={noop} />
        </ControlGroup>
      </ShProvider>
    );
    const { rerender } = render(controls("compact", "Wi-Fi"));
    rerender(controls("compact", "Bluetooth"));
    render(controls("compact", "Wi-Fi"));
    render(controls("native", "Wi-Fi"));
    expect(reportFallback.mock.calls).toEqual(lent.slice(0, 4).map((path) => [path, "compact"]));
    expect(drawn).toEqual([true, true, true, true]);

    // Nothing to tell for a member the port lacks, nor from a port without the call.
    const lacking = vi.fn();
    render(
      <ShProvider pluginId="test-plugin" ui={{ reportFallback: lacking }} density="compact">
        <ToggleRow label="Wi-Fi" checked onChange={noop} />
      </ShProvider>,
    );
    expect(lacking).not.toHaveBeenCalled();
    const without = render(
      <ShProvider pluginId="test-plugin" ui={port(lent).ui} density="compact">
        <ToggleRow label="Wi-Fi" checked onChange={noop} />
      </ShProvider>,
    ).container;
    expect(without.querySelector(".sh-row[role='switch']")).not.toBeNull();
  });

  it("keeps an error of the fallback report from the caller", () => {
    const reportFallback = vi.fn(() => {
      throw new Error("host gone");
    });
    const { container } = render(
      <ShProvider
        pluginId="test-plugin"
        ui={{ ...port(["controls.ToggleRow"]).ui, reportFallback }}
        density="compact"
      >
        <ToggleRow label="Wi-Fi" checked onChange={noop} />
      </ShProvider>,
    );
    expect(reportFallback).toHaveBeenCalledTimes(1);
    expect(container.querySelector(".sh-row[role='switch']")).not.toBeNull();
  });

  it("keeps every other member when one is at a later revision", () => {
    const later = "controls.SliderRow";
    const { seen, ui } = port(WRAPPERS.map((wrapper) => wrapper.path));
    const { container } = render(
      withProvider(
        WRAPPERS.map((wrapper) => cloneElement(wrapper.element, { key: wrapper.path })),
        { ...ui, revisions: { [later]: 2 } },
      ),
    );
    for (const { path, fallback } of WRAPPERS) {
      const member = container.querySelector(`[data-member='${path}']`);
      expect(member === null, path).toBe(path === later);
      expect(container.querySelector(fallback) === null, path).toBe(path !== later);
    }
    expect(seen[later]).toEqual([]);
  });

  it("draws the fallback for the one instance whose member throws", () => {
    silenced();
    const { ui } = double("controls.ToggleRow");
    const { container } = render(withProvider(rows("broken"), ui));
    const fallbacks = container.querySelectorAll(".sh-row[role='switch']");
    expect(Array.from(fallbacks, (row) => row.textContent)).toEqual(["broken"]);
    expect(container.querySelectorAll("[data-member]")).toHaveLength(1);
  });

  it.each(WRAPPERS)(
    "draws the fallback of $path when its member throws, telling the host",
    (wrapper) => {
      silenced();
      const { ui, broken } = double(wrapper.path);
      const reportFailure = vi.fn();
      const told: HostUiPort = { ...ui, reportFailure };
      broken.now = true;
      const { container, rerender } = render(withProvider(wrapper.element, told));
      const fallback = container.querySelector(wrapper.fallback);
      expect(fallback).not.toBeNull();
      // The fallback takes the member's place and its frame's, never a place inside the frame.
      expect(
        container.querySelector(
          "[data-member], .sh-input .sh-input, .sh-member-row, .sh-member-button",
        ),
      ).toBeNull();
      expect(reportFailure.mock.calls).toEqual([[wrapper.path, THROWN]]);

      broken.now = false;
      rerender(withProvider(cloneElement(wrapper.element), told));
      expect(container.querySelector(wrapper.fallback)).toBe(fallback);
      expect(container.querySelector("[data-member]")).toBeNull();
      expect(reportFailure).toHaveBeenCalledTimes(1);
    },
  );

  it.each(WRAPPERS)("keeps the fallback of $path once its member threw at an update", (wrapper) => {
    silenced();
    const { ui, broken } = double(wrapper.path);
    const reportFailure = vi.fn();
    const told: HostUiPort = { ...ui, reportFailure };
    const { container, rerender } = render(withProvider(wrapper.element, told));
    expect(container.querySelector(`[data-member='${wrapper.path}']`)).not.toBeNull();
    expect(reportFailure).not.toHaveBeenCalled();

    for (const now of [true, false]) {
      broken.now = now;
      rerender(withProvider(cloneElement(wrapper.element), told));
      expect(container.querySelector(wrapper.fallback), String(now)).not.toBeNull();
      expect(container.querySelector("[data-member]"), String(now)).toBeNull();
    }
    expect(reportFailure.mock.calls).toEqual([[wrapper.path, THROWN]]);
  });

  it("gives the fallback the place of a member that throws in an effect", () => {
    silenced();
    const Member = () => {
      useEffect(() => {
        throw new Error("no place to register");
      }, []);
      return <div data-member="controls.ToggleRow" />;
    };
    const reportFailure = vi.fn();
    const { container } = render(
      withProvider(rows("works"), { controls: { ToggleRow: Member }, reportFailure }),
    );
    expect(container.querySelector("[data-member]")).toBeNull();
    expect(container.querySelectorAll(".sh-row[role='switch']")).toHaveLength(2);
    expect(reportFailure.mock.calls).toEqual([
      ["controls.ToggleRow", "Error: no place to register"],
      ["controls.ToggleRow", "Error: no place to register"],
    ]);
  });

  it("draws every wrapper of a member by its fallback once the host took it away", () => {
    silenced();
    const controls: Record<string, unknown> = { ...double("controls.ToggleRow").ui.controls };
    const reportFailure = vi.fn(() => void delete controls.ToggleRow);
    takenAway({ controls, reportFailure });
    expect(reportFailure.mock.calls).toEqual([["controls.ToggleRow", THROWN]]);
  });

  it.skipIf(!existsSync(CONTRACT))(
    "reports through the contract's own map, cutting where it cuts",
    () => {
      silenced();
      const contract: {
        UI_FAILURE_DETAIL_LIMIT: number;
        guardUiMap(ui: object, holds: () => boolean): HostUiPort;
      } = require(CONTRACT);
      const heard = vi.fn();
      const ui = contract.guardUiMap(
        { ...double("controls.ToggleRow").ui, reportFailure: heard },
        () => true,
      );
      takenAway(ui);
      expect(heard.mock.calls).toEqual([["controls.ToggleRow", THROWN]]);
      expect(ui.controls?.ToggleRow).toBeUndefined();

      const Long = () => {
        throw new Error("x".repeat(300));
      };
      const cut = vi.fn();
      render(withProvider(rows("works"), { controls: { ToggleRow: Long }, reportFailure: cut }));
      expect(cut.mock.calls[0]?.[1]).toHaveLength(contract.UI_FAILURE_DETAIL_LIMIT);
    },
  );

  it("tells the host one line about the error, and draws the fallback whatever comes of it", () => {
    silenced();
    const heard = vi.fn();
    const gone = () => {
      throw new Error("the host is gone");
    };
    const drawn = (thrown: unknown, reportFailure?: HostUiPort["reportFailure"]) => {
      const Member = () => {
        throw thrown;
      };
      const row = <ToggleRow label="Wi-Fi" checked onChange={noop} />;
      const ui = { controls: { ToggleRow: Member }, reportFailure };
      return render(withProvider(row, ui)).container.querySelector(".sh-row[role='switch']");
    };
    const thrown = [
      new TypeError("no label\n    at draw (client.js:1:2)"),
      new Error("x".repeat(300)),
      new DOMException("The node is no child of this one", "NotFoundError"),
      "a text",
      function draw() {},
    ];
    for (const value of thrown) expect(drawn(value, heard)).not.toBeNull();
    expect(heard.mock.calls.map(([, detail]) => detail)).toEqual([
      "TypeError: no label",
      `Error: ${"x".repeat(113)}`,
      "NotFoundError: The node is no child of this one",
      "a text",
      "function",
    ]);
    expect(drawn(new Error("broken"), gone)).not.toBeNull();
    expect(drawn(new Error("broken"))).not.toBeNull();
  });

  it.each([
    ["while it draws", "draw"],
    ["in an effect", "effect"],
  ])("sends an error the caller's content throws %s on to the caller's boundary", (_, when) => {
    silenced();
    let runs = 0;
    const fail = () => {
      runs += 1;
      throw new Error("the caller's own row");
    };
    const Row = () => {
      useEffect(() => {
        if (when === "effect") fail();
      }, []);
      if (when === "draw") fail();
      return <span />;
    };
    const { ui } = double("page.ControlGroup");
    const reportFailure = vi.fn();
    // Inside the member, and inside the fallback of a port without it.
    for (const given of [{ ...ui, reportFailure }, { reportFailure }]) {
      const { container } = render(
        withProvider(
          <Caught>
            <ControlGroup title="Network">
              <Row />
            </ControlGroup>
          </Caught>,
          given,
        ),
      );
      expect(caughtIn(container)).toBe("the caller's own row");
    }
    expect(runs).toBeLessThan(10);
    expect(reportFailure).not.toHaveBeenCalled();
  });

  it("tells the host of a member whose fallback then fails too", () => {
    silenced();
    const Row = () => {
      throw new Error("the caller's own row");
    };
    const { ui, broken } = double("page.ControlGroup");
    broken.now = true;
    const reportFailure = vi.fn();
    const { container } = render(
      withProvider(
        <Caught>
          <ControlGroup title="Network">
            <Row />
          </ControlGroup>
        </Caught>,
        { ...ui, reportFailure },
      ),
    );
    expect(caughtIn(container)).toBe("the caller's own row");
    expect(reportFailure.mock.calls).toEqual([["page.ControlGroup", THROWN]]);
  });

  it("draws the fallbacks once the port is gone, and leaves nothing behind at unmount", () => {
    const listeners = recordListeners();
    onTestFinished(listeners.restore);
    const { ui } = port(WRAPPERS.map((wrapper) => wrapper.path));
    const panel = (given: HostUiPort) => (
      <ShProvider pluginId="test-plugin" ui={given} css=".sh-test{}">
        {WRAPPERS.map((wrapper) => cloneElement(wrapper.element, { key: wrapper.path }))}
      </ShProvider>
    );
    const { container, rerender, unmount } = render(panel(ui));
    expect(container.querySelectorAll("[data-member]")).toHaveLength(WRAPPERS.length);
    expect(document.querySelectorAll("style[data-sh-styles]")).toHaveLength(1);

    rerender(panel({}));
    expect(container.querySelector("[data-member]")).toBeNull();
    for (const { path, fallback } of WRAPPERS)
      expect(container.querySelector(fallback), path).not.toBeNull();

    unmount();
    expect(listeners.added).toEqual([]);
    expect(document.querySelector("style[data-sh-styles]")).toBeNull();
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
