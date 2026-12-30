import { act } from "react";
import type { ReactElement, ReactNode } from "react";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  ShDeclaredSetting,
  ShDeclaredSettings,
  pickLocalizedText,
  useShShownSections,
} from "../src";
import type {
  HostUiPort,
  ShDeclaredField,
  ShSettingValue,
  ShSettingsDeclaration,
  ShSettingsPort,
} from "../src";
import { BUTTON_CODES, click, createMockFocusable, key, render, withProvider } from "./helpers";

// A recording port: a snapshot, writes answered as the test says, counted subscriptions.
function recordingPort(initial: Record<string, ShSettingValue>, refuse?: string) {
  let values: Readonly<Record<string, ShSettingValue>> = { ...initial };
  const listeners = new Set<(s: Readonly<Record<string, ShSettingValue>>) => void>();
  const writes: Array<[string, ShSettingValue]> = [];
  let subscribed = 0;
  const port: ShSettingsPort = {
    get: () => values,
    set(id, value) {
      writes.push([id, value]);
      if (refuse) return { status: "refused", reason: refuse };
      values = { ...values, [id]: value };
      for (const l of Array.from(listeners)) l(values);
      return { status: "ok" };
    },
    subscribe(listener) {
      subscribed += 1;
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
  return {
    port,
    writes,
    live: () => listeners.size,
    subscriptions: () => subscribed,
    // A change from elsewhere (the host's own view, an import).
    change(id: string, value: ShSettingValue) {
      act(() => {
        values = { ...values, [id]: value };
        for (const l of Array.from(listeners)) l(values);
      });
    },
  };
}

function type(input: HTMLInputElement, text: string) {
  act(() => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function leave(input: HTMLInputElement) {
  act(() => {
    input.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  });
}

const toggle: ShDeclaredField = {
  id: "notes.enabled",
  type: "toggle",
  label: "Show notes",
  description: "On the game page",
  default: false,
};
const select: ShDeclaredField = {
  id: "notes.size",
  type: "select",
  label: "Notes per game",
  default: 3,
  options: [
    { value: 3, label: "Three" },
    { value: 5, label: "Five" },
    { value: 8, label: "Eight" },
  ],
};
const slider: ShDeclaredField = {
  id: "notes.opacity",
  type: "slider",
  label: "Opacity",
  default: 4,
  min: 0,
  max: 10,
  step: 2,
};
const text: ShDeclaredField = {
  id: "notes.title",
  type: "text",
  label: "Title",
  description: "Shown above the notes",
  default: "",
  maxLength: 12,
};
const number: ShDeclaredField = {
  id: "notes.limit",
  type: "number",
  label: "Limit",
  default: 10,
  min: 1,
  max: 99,
};

const draw = (node: ReactNode, ui?: HostUiPort): ReturnType<typeof render> =>
  render(withProvider(node, ui) as ReactElement);

describe("Declared settings", () => {
  it("draws a toggle as a switch row writing the opposite, marked by id", () => {
    const rec = recordingPort({ "notes.enabled": true });
    const { container } = draw(<ShDeclaredSetting field={toggle} port={rec.port} />);
    const marked = container.querySelector("[data-sh-setting]");
    expect(marked?.getAttribute("data-sh-setting")).toBe("notes.enabled");
    const row = container.querySelector("[role='switch']");
    expect(row?.getAttribute("aria-checked")).toBe("true");
    expect(row?.querySelector(".sh-row__label")?.textContent).toBe("Show notes");
    expect(row?.querySelector(".sh-row__desc")?.textContent).toBe("On the game page");
    click(row);
    expect(rec.writes).toEqual([["notes.enabled", false]]);
    expect(row?.getAttribute("aria-checked")).toBe("false");
  });

  it("draws a select through the host menu or inline, writing its value", () => {
    const rec = recordingPort({ "notes.size": 3 });
    const inline = draw(<ShDeclaredSetting field={select} port={rec.port} />);
    expect(inline.container.querySelector(".sh-pill")?.textContent).toBe("Three");
    click(inline.container.querySelector(".sh-row"));
    const options = inline.container.querySelectorAll("[role='option']");
    expect(Array.from(options, (o) => o.textContent)).toEqual(["✓Three", "Five", "Eight"]);
    click(options[1] ?? null);
    expect(rec.writes).toEqual([["notes.size", 5]]);
    expect(typeof rec.writes[0]?.[1]).toBe("number");
    expect(inline.container.querySelector(".sh-pill")?.textContent).toBe("Five");

    let shown: unknown = null;
    const ui: HostUiPort = {
      choice: {
        ActionMenu: (p: { label?: string; children?: ReactNode }) => (
          <div data-title={p.label}>{p.children}</div>
        ),
        ActionMenuItem: (p: { onSelected: () => void; children?: ReactNode }) => (
          <button onClick={p.onSelected}>{p.children}</button>
        ),
        openMenu: (menu: unknown) => {
          shown = menu;
        },
      },
    };
    const hosted = draw(<ShDeclaredSetting field={select} port={rec.port} />, ui);
    click(hosted.container.querySelector(".sh-row"));
    expect(hosted.container.querySelector("[role='listbox']")).toBeNull();
    const menu = render(shown as ReactElement);
    expect(menu.container.querySelector("[data-title]")?.getAttribute("data-title")).toBe(
      "Notes per game",
    );
    const items = Array.from(menu.container.querySelectorAll("button"));
    expect(items.map((b) => b.textContent)).toEqual(["Three", "✓\u00a0Five", "Eight"]);
    click(items[2] ?? null);
    expect(rec.writes[rec.writes.length - 1]).toEqual(["notes.size", 8]);
  });

  it("draws a slider with the declared bounds and step, writing each step", () => {
    const rec = recordingPort({ "notes.opacity": 4 });
    const { container } = draw(<ShDeclaredSetting field={slider} port={rec.port} />);
    const thumb = container.querySelector("[role='slider']");
    expect(thumb?.getAttribute("aria-valuemin")).toBe("0");
    expect(thumb?.getAttribute("aria-valuemax")).toBe("10");
    expect(thumb?.getAttribute("aria-valuenow")).toBe("4");
    key(thumb, "ArrowRight");
    expect(rec.writes).toEqual([["notes.opacity", 6]]);
  });

  it("writes a text or number draft on Enter or blur; Escape drops it", () => {
    const rec = recordingPort({ "notes.title": "Mine", "notes.limit": 10 });
    const outer = vi.fn();
    const { container } = draw(
      <div onKeyDown={(e) => outer(e.key)}>
        <ShDeclaredSetting field={text} port={rec.port} />
        <ShDeclaredSetting field={number} port={rec.port} />
      </div>,
    );
    const [title, limit] = Array.from(container.querySelectorAll("input"));
    if (!title || !limit) throw new Error("inputs not drawn");
    expect(title.type).toBe("text");
    expect(title.value).toBe("Mine");
    expect(title.maxLength).toBe(12);
    const label = container.querySelector(`label[for='${title.id}']`);
    expect(label?.textContent).toBe("Title");
    expect(title.getAttribute("aria-describedby")).toBe(`${title.id}-desc`);
    expect(limit.type).toBe("number");
    expect(limit.min).toBe("1");
    expect(limit.max).toBe("99");

    type(title, "Ours");
    expect(rec.writes).toEqual([]);
    key(title, "Enter");
    expect(rec.writes).toEqual([["notes.title", "Ours"]]);

    type(title, "Draft");
    outer.mockClear();
    key(title, "Escape");
    expect(rec.writes).toHaveLength(1);
    expect(title.value).toBe("Ours");
    expect(outer).not.toHaveBeenCalled();
    key(title, "Escape");
    expect(outer).toHaveBeenCalledWith("Escape");

    type(limit, "42");
    leave(limit);
    expect(rec.writes[rec.writes.length - 1]).toEqual(["notes.limit", 42]);
    expect(typeof rec.writes[rec.writes.length - 1]?.[1]).toBe("number");

    type(limit, "");
    key(limit, "Enter");
    const last = rec.writes[rec.writes.length - 1];
    expect(last?.[0]).toBe("notes.limit");
    expect(Number.isNaN(last?.[1])).toBe(true);
  });

  it("reaches a text field through its box, whose activation focuses the input", () => {
    const rec = recordingPort({ "notes.title": "Mine" });
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = draw(<ShDeclaredSetting field={text} port={rec.port} />, {
      focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
    });
    const box = calls.find((c) => String(c.className).includes("sh-input"));
    expect(box?.className).toBe("sh-focusable sh-input");
    expect(box?.role).toBe("group");
    act(() => (box?.onActivate as () => void)());
    expect(document.activeElement).toBe(container.querySelector("input"));

    const off = draw(<ShDeclaredSetting field={text} port={rec.port} disabled />);
    const offBox = off.container.querySelector(".sh-input") as HTMLElement;
    expect(offBox.getAttribute("aria-disabled")).toBe("true");
    click(offBox);
    expect(document.activeElement).not.toBe(off.container.querySelector("input"));
  });

  it("reports a refused write with id and reason; the value stays", () => {
    const rec = recordingPort({ "notes.enabled": true }, "wrong-type");
    const onRefused = vi.fn();
    const { container } = draw(
      <ShDeclaredSetting field={toggle} port={rec.port} onRefused={onRefused} />,
    );
    click(container.querySelector("[role='switch']"));
    expect(onRefused).toHaveBeenCalledWith("notes.enabled", "wrong-type");
    expect(container.querySelector("[role='switch']")?.getAttribute("aria-checked")).toBe("true");
  });

  it("draws every declared setting: sections and fields in order, marked", () => {
    const declaration: ShSettingsDeclaration = {
      sections: [
        { id: "general", label: "General", fields: [toggle, select] },
        { id: "look", label: { "en-US": "Look" }, fields: [slider, text] },
      ],
    };
    const rec = recordingPort({});
    const { container } = draw(<ShDeclaredSettings declaration={declaration} port={rec.port} />);
    expect(
      Array.from(container.querySelectorAll(".sh-section__title"), (t) => t.textContent),
    ).toEqual(["General", "Look"]);
    expect(
      Array.from(container.querySelectorAll("[data-sh-setting]"), (e) =>
        e.getAttribute("data-sh-setting"),
      ),
    ).toEqual(["notes.enabled", "notes.size", "notes.opacity", "notes.title"]);
    expect(
      container.querySelectorAll(".sh-section")[1]?.querySelectorAll("[data-sh-setting]"),
    ).toHaveLength(2);
  });

  it("leaves out a field while its condition does not hold, and draws it once it does", () => {
    const sized = { ...select, shownWhen: { field: "notes.enabled", is: [true] } };
    const declaration: ShSettingsDeclaration = {
      sections: [{ id: "general", label: "General", fields: [toggle, sized] }],
    };
    const rec = recordingPort({});
    const { container } = draw(<ShDeclaredSettings declaration={declaration} port={rec.port} />);
    const drawn = () =>
      Array.from(container.querySelectorAll("[data-sh-setting]"), (e) =>
        e.getAttribute("data-sh-setting"),
      );
    expect(drawn()).toEqual(["notes.enabled"]);
    rec.change("notes.enabled", true);
    expect(drawn()).toEqual(["notes.enabled", "notes.size"]);
    rec.change("notes.size", 5);
    expect(drawn()).toEqual(["notes.enabled", "notes.size"]);
  });

  it("draws a field only while every one of its conditions holds, and a section only with a field", () => {
    const sized = {
      ...select,
      shownWhen: [
        { field: "notes.enabled", is: [true] },
        { field: "notes.title", is: ["", "Mine"] },
      ],
    };
    const declaration: ShSettingsDeclaration = {
      sections: [
        { id: "general", label: "General", fields: [toggle, text] },
        { id: "size", label: "Size", fields: [sized] },
      ],
    };
    const rec = recordingPort({});
    const { container } = draw(<ShDeclaredSettings declaration={declaration} port={rec.port} />);
    const sections = () => container.querySelectorAll(".sh-section").length;
    expect(sections()).toBe(1);
    rec.change("notes.enabled", true);
    expect(sections()).toBe(2);
    rec.change("notes.title", "Other");
    expect(sections()).toBe(1);
    rec.change("notes.title", "Mine");
    expect(container.querySelector('[data-sh-setting="notes.size"]')).not.toBeNull();
  });

  it("gives a caller that draws the sections itself the ones with a field to show", () => {
    const sized = { ...select, shownWhen: { field: "notes.enabled", is: [true] } };
    const declaration: ShSettingsDeclaration = {
      sections: [
        { id: "general", label: "General", fields: [toggle] },
        { id: "size", label: "Size", fields: [sized] },
      ],
    };
    const rec = recordingPort({});
    function Own() {
      const sections = useShShownSections(declaration, rec.port);
      return <p>{sections.map((section) => `${section.id}:${section.fields.length}`).join(" ")}</p>;
    }
    const { container } = draw(<Own />);
    expect(container.textContent).toBe("general:1");
    rec.change("notes.enabled", true);
    expect(container.textContent).toBe("general:1 size:1");
  });

  it("fits a copy of the host member's shape as it is", () => {
    interface HostSettings {
      get(): Readonly<Record<string, boolean | number | string>>;
      set(
        id: string,
        value: boolean | number | string,
      ): { status: "ok" | "refused"; reason?: string };
      subscribe(
        listener: (values: Readonly<Record<string, boolean | number | string>>) => void,
      ): () => void;
    }
    expectTypeOf<HostSettings>().toExtend<ShSettingsPort>();
  });

  it("shows the default for a stored value of another type, and redraws on an outside change", () => {
    const rec = recordingPort({ "notes.enabled": "yes", "notes.limit": 10 });
    const { container, unmount } = draw(
      <>
        <ShDeclaredSetting field={toggle} port={rec.port} />
        <ShDeclaredSetting field={number} port={rec.port} />
      </>,
    );
    const row = container.querySelector("[role='switch']");
    const input = container.querySelector("input") as HTMLInputElement;
    expect(row?.getAttribute("aria-checked")).toBe("false");
    expect(input.value).toBe("10");
    rec.change("notes.enabled", true);
    rec.change("notes.limit", 25);
    expect(row?.getAttribute("aria-checked")).toBe("true");
    expect(input.value).toBe("25");
    expect(rec.writes).toEqual([]);
    expect(rec.live()).toBeGreaterThan(0);
    unmount();
    expect(rec.live()).toBe(0);
  });

  it("writes nothing from a disabled field and draws nothing for an unknown type", () => {
    const rec = recordingPort({});
    const unknown = {
      id: "x",
      type: "color",
      label: "Color",
      default: "red",
    } as unknown as ShDeclaredField;
    const { container } = draw(
      <>
        <ShDeclaredSetting field={toggle} port={rec.port} disabled />
        <ShDeclaredSetting field={unknown} port={rec.port} />
      </>,
    );
    expect(container.querySelectorAll("[data-sh-setting]")).toHaveLength(1);
    click(container.querySelector("[role='switch']"));
    expect(rec.writes).toEqual([]);
  });

  it("draws a field held disabled with its reason beside it, keeping the value", () => {
    const rec = recordingPort({ "notes.enabled": true });
    const { container } = draw(
      <>
        <ShDeclaredSetting field={toggle} port={rec.port} disabledReason="Set by the profile" />
        <ShDeclaredSetting field={select} port={rec.port} disabledReason="No sizes here" />
      </>,
    );
    const row = container.querySelector("[role='switch']");
    expect(row?.getAttribute("aria-checked")).toBe("true");
    expect(row?.getAttribute("aria-disabled")).toBe("true");
    expect(row?.querySelector(".sh-row__desc")?.textContent).toBe(
      "On the game page Set by the profile",
    );
    const notes = container.querySelectorAll(".sh-note[data-sh-inline='true']");
    expect(Array.from(notes, (n) => n.textContent)).toEqual([
      "Set by the profile",
      "No sizes here",
    ]);
    click(row);
    expect(rec.writes).toEqual([]);
  });

  it("disables the fields the caller names, each with its reason, and no other", () => {
    const declaration: ShSettingsDeclaration = {
      sections: [{ id: "general", label: "General", fields: [toggle, select] }],
    };
    const rec = recordingPort({});
    const { container } = draw(
      <ShDeclaredSettings
        declaration={declaration}
        port={rec.port}
        disabledFields={{ "notes.enabled": "Set by the profile" }}
      />,
    );
    const marked = container.querySelectorAll("[data-sh-setting]");
    expect(marked[0]?.querySelector(".sh-note")?.textContent).toBe("Set by the profile");
    expect(marked[1]?.querySelector(".sh-note")).toBeNull();
    click(container.querySelector("[role='switch']"));
    expect(rec.writes).toEqual([]);
  });

  it("takes no reason from what every object inherits", () => {
    const field = { ...toggle, id: "constructor" };
    const declaration: ShSettingsDeclaration = {
      sections: [{ id: "general", label: "General", fields: [field] }],
    };
    const rec = recordingPort({});
    const { container } = draw(
      <ShDeclaredSettings declaration={declaration} port={rec.port} disabledFields={{}} />,
    );
    expect(container.querySelector(".sh-note")).toBeNull();
    click(container.querySelector("[role='switch']"));
    expect(rec.writes).toEqual([["constructor", true]]);
  });

  it.each([
    ["exact tag", { "en-US": "Color", "pt-BR": "Cor", "pt-PT": "Cor PT" }, "pt-BR", "Cor"],
    ["same language", { "en-US": "Color", "pt-PT": "Cor PT" }, "pt-BR", "Cor PT"],
    ["en-US", { "fr-FR": "Couleur", "en-US": "Color" }, "de-DE", "Color"],
    ["any English", { "fr-FR": "Couleur", "en-GB": "Colour" }, "de-DE", "Colour"],
    ["first entry", { "fr-FR": "Couleur", "es-ES": "Color" }, "de-DE", "Couleur"],
    ["case-insensitive tag", { "PT-br": "Cor" }, "pt-BR", "Cor"],
    ["no tag", { "pt-BR": "Cor", "en-US": "Color" }, undefined, "Color"],
  ])("picks the text by tag: %s", (_name, text, locale, expected) => {
    expect(pickLocalizedText(text, locale)).toBe(expected);
  });
});
