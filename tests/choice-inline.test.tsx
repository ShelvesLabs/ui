import { describe, expect, it, vi } from "vitest";
import { ShDeclaredSetting, ShDeclaredSettings, ShDropdownRow } from "../src";
import type { ShChoicePresentation, ShDeclaredField, ShDropdownRowProps } from "../src";
import { sitsInline } from "../src/choice/presentation";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  readCss,
  render,
  withProvider,
} from "./helpers";

const named = (...labels: string[]) => labels.map((label) => ({ value: label, label }));
const LOOKS = named("Native", "Clean");

const draw = <T,>(p: Partial<ShDropdownRowProps<T>> & Pick<ShDropdownRowProps<T>, "options">) =>
  render(
    withProvider(
      <ShDropdownRow
        label="Look"
        menuTitle="Look of the cards"
        value={p.options[0].value}
        onChange={() => {}}
        {...p}
      />,
    ),
  ).container;

const radios = (root: ParentNode) => Array.from(root.querySelectorAll("[role='radio']"));

// React names what it draws in order, so two drawings of the same thing differ by those ids alone.
const markup = (root: Element) => root.innerHTML.replace(/_r_\w+_|:r\w+:/g, "id");

describe("sitsInline", () => {
  it("keeps two or three short labels on the row by itself", () => {
    const auto = (...labels: string[]) => sitsInline(labels, "auto");
    expect(auto("Native", "Clean")).toBe(true);
    expect(auto("Icon", "Cover", "Banner")).toBe(true);
    expect(auto("123456789012", "12345678")).toBe(true);
    expect(auto("1234567", "1234567", "1234567")).toBe(false);
    expect(auto("1234567890123", "On")).toBe(false);
    expect(auto("A", "B", "C", "D")).toBe(false);
    expect(auto("Alone")).toBe(false);
  });

  it("counts characters as a reader does, not their code units", () => {
    expect(sitsInline(["🎮🎮🎮🎮🎮🎮🎮🎮", "On"], "auto")).toBe(true);
  });

  it("takes two to four options when asked inline, whatever their length", () => {
    const long = "A label of quite some length";
    const inline = (count: number) => sitsInline(Array(count).fill(long), "inline");
    expect([1, 2, 3, 4, 5].map(inline)).toEqual([false, true, true, true, false]);
  });

  it("stays in the menu without a word, by the menu's and by one it does not know", () => {
    for (const asked of [undefined, "menu", "sideways"])
      expect(sitsInline(["Native", "Clean"], asked as ShChoicePresentation)).toBe(false);
  });
});

describe("Choice on a row", () => {
  it("draws the menu's row the same with no presentation and with the menu's", () => {
    const [none, menu] = [
      draw({ options: LOOKS }),
      draw({ options: LOOKS, presentation: "menu" }),
    ].map(markup);
    expect(menu).toBe(none);
    expect(none).toContain('aria-haspopup="listbox"');
  });

  it("draws a group named by the menu's title in place of the value box", () => {
    const row = draw({ options: LOOKS, presentation: "inline", description: "On every card" });
    expect(row.querySelector("[role='radiogroup']")?.getAttribute("aria-label")).toBe(
      "Look of the cards",
    );
    expect(radios(row).map((o) => [o.textContent, o.getAttribute("aria-checked")])).toEqual([
      ["Native", "true"],
      ["Clean", "false"],
    ]);
    expect(row.querySelector(".sh-row__desc")?.textContent).toBe("On every card");
    expect(row.querySelector(".sh-pill")).toBeNull();
    expect(row.querySelector("[aria-haspopup]")).toBeNull();
  });

  it("reports the option's own value once, of any type", () => {
    const onChange = vi.fn();
    const wide = { columns: 4 };
    const options = [
      { value: { columns: 2 }, label: "Two" },
      { value: wide, label: "Four" },
    ];
    const [first, second] = radios(draw<object>({ options, presentation: "auto", onChange }));
    click(first);
    expect(onChange).not.toHaveBeenCalled();
    click(second);
    expect(onChange.mock.calls).toEqual([[wide]]);
    expect(onChange.mock.calls[0]?.[0]).toBe(wide);
  });

  it("reports nothing for a disabled option or row", () => {
    const onChange = vi.fn();
    const options = [...LOOKS, { value: "Plain", label: "Plain", disabled: true }];
    click(radios(draw({ options, presentation: "inline", onChange }))[2]);
    const row = draw({ options, presentation: "inline", onChange, disabled: true });
    for (const option of radios(row)) click(option);
    expect(onChange).not.toHaveBeenCalled();
    expect(row.querySelector(".sh-row")?.getAttribute("aria-disabled")).toBe("true");
  });

  it("picks with the arrows without the client, and by A in a row lit from within under it", () => {
    const onChange = vi.fn();
    key(radios(draw({ options: LOOKS, presentation: "inline", onChange }))[0], "ArrowRight");
    expect(onChange).toHaveBeenLastCalledWith("Clean");
    const { MockFocusable } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShDropdownRow
          label="Look"
          menuTitle="Look"
          options={LOOKS}
          value="Clean"
          onChange={onChange}
          presentation="inline"
        />,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    expect(
      container.querySelector(".sh-row")?.getAttribute("data-focus-within-class"),
    ).not.toBeNull();
    expect(container.querySelector(".sh-segmented")?.getAttribute("data-flow")).toBe("row");
    click(radios(container)[0]);
    expect(onChange).toHaveBeenLastCalledWith("Native");
  });

  it("gives the chosen option the focus a row takes as it mounts", () => {
    const row = draw({
      options: LOOKS,
      value: "Clean",
      presentation: "inline",
      autoFocus: true,
    });
    expect(document.activeElement).toBe(radios(row)[1]);
  });

  it("goes under a label left with less than 120 px", () => {
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-choice-row \.sh-row__text \{ flex: 9999 1 120px; \}/);
    expect(base).toMatch(/\.sh-choice-row > \.sh-row__main\) \{ flex-wrap: wrap;/);
  });
});

describe("Declared choice on a row", () => {
  const field: ShDeclaredField = {
    id: "cards.columns",
    type: "select",
    label: "Columns",
    default: 2,
    options: [
      { value: 2, label: { "en-US": "Two", "pt-BR": "Duas colunas largas" } },
      { value: 3, label: { "en-US": "Three", "pt-BR": "Três" } },
    ],
  };
  const portOf = () => {
    const set = vi.fn(() => ({ status: "ok" as const }));
    return { set, get: () => ({}), subscribe: () => () => {} };
  };
  const columns = (p: {
    own?: ShChoicePresentation;
    asked?: ShChoicePresentation;
    locale?: string;
    disabled?: boolean;
  }) => {
    const port = portOf();
    const { container } = render(
      withProvider(
        <ShDeclaredSetting
          field={{ ...field, presentation: p.own }}
          presentation={p.asked}
          port={port}
          locale={p.locale}
          disabled={p.disabled}
        />,
      ),
    );
    return { container, set: port.set };
  };
  const isInline = (p: Parameters<typeof columns>[0]) => radios(columns(p).container).length > 0;

  it("draws the same menu with no presentation and with the menu's", () => {
    const [none, menu] = [columns({}), columns({ own: "menu" })];
    expect(markup(menu.container)).toBe(markup(none.container));
    expect(none.container.querySelector(".sh-pill")?.textContent).toBe("Two");
  });

  it("writes the declared value with its type, and nothing while disabled", () => {
    const { container, set } = columns({ own: "auto" });
    click(radios(container)[1]);
    expect(set.mock.calls).toEqual([["cards.columns", 3]]);
    const off = columns({ own: "auto", disabled: true });
    click(radios(off.container)[1]);
    expect(off.set).not.toHaveBeenCalled();
  });

  it("follows the component over the field, for one setting and for all of them", () => {
    expect(isInline({ own: "menu", asked: "inline" })).toBe(true);
    expect(isInline({ own: "inline", asked: "menu" })).toBe(false);
    const declaration = { sections: [{ id: "cards", label: "Cards", fields: [field] }] };
    const { container } = render(
      withProvider(
        <ShDeclaredSettings declaration={declaration} port={portOf()} presentation="auto" />,
      ),
    );
    expect(radios(container)).toHaveLength(2);
  });

  it("decides by the labels of the language it draws", () => {
    expect(isInline({ own: "auto" })).toBe(true);
    expect(isInline({ own: "auto", locale: "pt-BR" })).toBe(false);
  });
});
