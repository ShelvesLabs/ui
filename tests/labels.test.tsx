import { act } from "react";
import { describe, expect, it } from "vitest";
import {
  ShActionMenu,
  ShButton,
  ShChip,
  ShComboRow,
  ShDropdownRow,
  ShNavRow,
  ShPillTabs,
  ShPluginRow,
  ShProvider,
  ShReorderList,
  ShResultRow,
  ShRow,
  ShSliderRow,
  ShTickRow,
  ShToggleRow,
  ShValueRow,
} from "../src";
import { ShNotificationEntry, ShPluginList, ShToast } from "../src/hub";
import { libraryCss } from "../src/css-text";
import { click, recordListeners, render, withProvider } from "./helpers";
import { TEXTS } from "./reorder-helpers";

const noop = () => undefined;
const LONG = "Wait until no game is running before installing an update";
// Where the stylesheet keeps a row's label on one line.
const ONE_LINE = ".sh-reorder, .sh-plugin-row, .sh-result-row";
const Icon = () => <svg data-icon="" />;

const labels = (root: Element) => Array.from(root.querySelectorAll<HTMLElement>(".sh-row__label"));

describe("Labels that do not fit", () => {
  it("draws the whole label of every row with a control, where the stylesheet wraps it", () => {
    const { container } = render(
      withProvider(
        <>
          <ShRow label={LONG} control={<Icon />} onActivate={noop} />
          <ShRow label={LONG} action={{ label: "Check now", onActivate: noop }} />
          <ShRow label={LONG} after={<ShButton onActivate={noop}>Retry</ShButton>} />
          <ShToggleRow label={LONG} checked onChange={noop}>
            <ShToggleRow label={LONG} checked={false} onChange={noop} />
          </ShToggleRow>
          <ShTickRow label={LONG} checked onChange={noop} />
          <ShValueRow label={LONG} value="Default" />
          <ShNavRow label={LONG} meta="2 on" onActivate={noop} />
          <ShDropdownRow
            label={LONG}
            options={[{ value: "a", label: "Medium" }]}
            value="a"
            menuTitle="Size"
            onChange={noop}
          />
          <ShSliderRow label={LONG} value={3} min={0} max={10} onChange={noop} />
          <ShComboRow label={LONG} combo={[]} unsetLabel="Not set" actions={[]} />
        </>,
      ),
    );
    const drawn = labels(container);
    expect(drawn).toHaveLength(11);
    for (const label of drawn) {
      expect(label.textContent).toBe(LONG);
      expect(label.parentElement?.className).toBe("sh-row__text");
      expect(label.closest(ONE_LINE)).toBeNull();
      // Nothing but the stylesheet decides how the label is cut: no class, title or mark of its own.
      expect(label.getAttributeNames()).toEqual(["class"]);
      expect(label.className).toBe("sh-row__label");
    }
  });

  it("keeps the name of a list item where the stylesheet cuts it on one line", () => {
    const { container } = render(
      withProvider(
        <>
          <ShReorderList
            items={[{ id: "a", label: LONG }]}
            getId={(item) => item.id}
            renderLabel={(item) => item.label}
            onReorder={noop}
            texts={TEXTS}
          />
          <ShPluginList
            plugins={[{ id: "p", icon: <Icon />, name: LONG, state: "ok", stateLabel: "Running" }]}
            texts={{ ...TEXTS, open: "Open", menu: "Options" }}
            onOpen={noop}
            onToggleTab={noop}
            onReorder={noop}
          />
          <ShPluginRow
            icon={<Icon />}
            name={LONG}
            state="ok"
            stateLabel="Running"
            tabShown
            onToggleTab={noop}
            tabLabel="Show tab"
            onOpen={noop}
          />
          <ShResultRow title={LONG} detail="Installed" />
        </>,
      ),
    );
    const drawn = labels(container);
    expect(drawn).toHaveLength(4);
    for (const label of drawn) {
      expect(label.textContent).toBe(LONG);
      expect(label.closest(ONE_LINE)).not.toBeNull();
    }
  });

  it("draws menu items, notifications, tabs, chips and buttons on their one-line parts", () => {
    const { container } = render(
      withProvider(
        <>
          <ShActionMenu
            label="Options"
            menuTitle="Options"
            actions={[{ id: "logs", label: LONG, onSelect: noop }]}
          />
          <ShToast icon={<Icon />} sender="Notes" title={LONG} body="Saved" />
          <ShNotificationEntry
            icon={<Icon />}
            sender="Notes"
            title={LONG}
            body="Saved"
            time="17:38"
            onDismiss={noop}
            dismissLabel="Dismiss"
          />
          <ShPillTabs
            ariaLabel="Views"
            tabs={[{ id: "a", label: LONG }]}
            active="a"
            onChange={noop}
          />
          <ShChip label={LONG} onActivate={noop} />
          <ShButton onActivate={noop}>{LONG}</ShButton>
        </>,
      ),
    );
    click(container.querySelector(".sh-dropdown .sh-circle-btn"));
    expect(
      container.querySelector(".sh-choice .sh-choice__text > .sh-choice__label")?.textContent,
    ).toBe(LONG);
    expect(container.querySelector(".sh-toast__text > .sh-toast__title")?.textContent).toBe(LONG);
    expect(
      container.querySelector(".sh-notification__text > .sh-notification__title")?.textContent,
    ).toBe(LONG);
    expect(container.querySelector(".sh-pill-tab")?.textContent).toBe(LONG);
    expect(container.querySelector(".sh-chip")?.textContent).toBe(LONG);
    expect(container.querySelector(".sh-btn")?.textContent).toBe(LONG);
    expect(container.querySelector(".sh-row__label")).toBeNull();
  });

  it("draws a long value whole, in the control after the label's column", () => {
    const { container } = render(
      withProvider(
        <>
          <ShValueRow label="Last greeting" value={LONG} />
          <ShValueRow label="Plugin id" value={LONG} mono description="As the hub knows it" />
          <ShValueRow
            label="Last greeting"
            value={LONG}
            after={<ShButton onActivate={noop}>Copy</ShButton>}
          />
        </>,
      ),
    );
    // What the stylesheet reads: the value straight in the control that follows the text column.
    const values = container.querySelectorAll(".sh-row__text ~ .sh-row__control > .sh-row__value");
    expect(values).toHaveLength(3);
    for (const value of values) {
      expect(value.textContent).toBe(LONG);
      expect(value.getAttributeNames()).toEqual(["class"]);
      expect(value.parentElement?.parentElement?.matches(".sh-row, .sh-row__main")).toBe(true);
    }
    expect(Array.from(values, (value) => value.className)).toEqual([
      "sh-row__value",
      "sh-row__value sh-mono",
      "sh-row__value",
    ]);
    expect(values[2].closest(".sh-row__main")?.nextElementSibling?.className).toBe("sh-row__after");
  });

  it("marks nothing and listens to nothing when a row or a menu item takes focus", () => {
    const listeners = recordListeners();
    try {
      const { container } = render(
        <ShProvider pluginId="test-plugin" surface="qam" css={libraryCss}>
          <ShToggleRow label={LONG} checked onChange={noop} />
          <ShActionMenu
            label="Options"
            menuTitle="Options"
            actions={[{ id: "logs", label: LONG, onSelect: noop }]}
          />
        </ShProvider>,
      );
      expect(document.querySelectorAll("style[data-sh-styles]")).toHaveLength(1);
      click(container.querySelector(".sh-dropdown .sh-circle-btn"));
      const row = container.querySelector<HTMLElement>(".sh-row") as HTMLElement;
      const item = container.querySelector<HTMLElement>(".sh-choice") as HTMLElement;
      const before = container.innerHTML;
      for (const stop of [row, item]) {
        Object.defineProperty(stop.querySelector("span[class$='__label']"), "scrollWidth", {
          value: 600,
        });
        act(() => stop.focus());
        expect(document.activeElement).toBe(stop);
      }
      expect(container.innerHTML).toBe(before);
      expect(listeners.added).toEqual([]);
    } finally {
      listeners.restore();
    }
  });
});
