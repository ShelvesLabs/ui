import { describe, expect, it, vi } from "vitest";
import {
  ShBanner,
  ShButton,
  ShEmptyState,
  ShKeyValue,
  ShLoading,
  ShNote,
  ShOverlayCard,
  ShProgress,
  ShRow,
  ShSection,
  ShSpinner,
  ShStatusLine,
  ShToggleRow,
} from "../src";
import { click, readCss, render, withProvider } from "./helpers";

describe("Controls", () => {
  it("renders a banner with one action: an alert on danger, else a status", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShBanner state="danger" title="Stopped" action={{ label: "Restart", onActivate }}>
            Settings are safe.
          </ShBanner>
          <ShBanner state="info" title="Restored" />
        </>,
      ),
    );
    const [danger, info] = Array.from(container.querySelectorAll(".sh-banner"));
    expect(danger.getAttribute("role")).toBe("alert");
    expect(danger.getAttribute("data-sh-state")).toBe("danger");
    expect(danger.querySelector(".sh-banner__title")?.textContent).toBe("Stopped");
    expect(danger.querySelector(".sh-banner__body")?.textContent).toBe("Settings are safe.");
    const buttons = danger.querySelectorAll("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0].getAttribute("data-sh-variant")).toBe("primary");
    click(buttons[0]);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(info.getAttribute("role")).toBe("status");
    expect(info.hasAttribute("data-sh-state")).toBe(false);
  });

  it("shows a status line: dot, label, detail, action and state text", () => {
    const { container } = render(
      withProvider(
        <>
          <ShStatusLine
            state="warning"
            label="Update ready"
            detail="Last checked: 23m"
            action={<ShButton onActivate={() => undefined}>Check now</ShButton>}
          />
          <ShStatusLine state="ok" label={<b>Fine</b>} stateText="Up to date" />
        </>,
      ),
    );
    const [warning, ok] = Array.from(container.querySelectorAll(".sh-status"));
    expect(warning.getAttribute("data-sh-state")).toBe("warning");
    expect(warning.querySelector(".sh-dot")?.getAttribute("data-sh-state")).toBe("warning");
    expect(warning.querySelector(".sh-dot")?.getAttribute("title")).toBe("Update ready");
    expect(warning.querySelector(".sh-status__detail")?.textContent).toBe("Last checked: 23m");
    expect(warning.querySelector("button")?.textContent).toBe("Check now");
    expect(ok.querySelector(".sh-dot")?.getAttribute("title")).toBe("Up to date");
  });

  it("shows a section's header, its content, then the note", () => {
    const { container } = render(
      withProvider(
        <ShSection
          title="Running"
          icon={<i data-icon="" />}
          count={3}
          countLabel="3 items"
          note="Values are read from the hub."
        >
          <p>content</p>
        </ShSection>,
      ),
    );
    const section = container.querySelector("section.sh-section") as HTMLElement;
    const header = section.querySelector(".sh-section__header") as HTMLElement;
    expect(header.querySelector(".sh-row__icon [data-icon]")).not.toBeNull();
    expect(header.querySelector(".sh-section__title")?.textContent).toBe("Running");
    expect(header.querySelector(".sh-count")?.textContent).toBe("3");
    expect(header.querySelector(".sh-count")?.getAttribute("aria-label")).toBe("3 items");
    expect(Array.from(section.children).map((c) => c.tagName)).toEqual(["DIV", "P", "P"]);
    expect(section.querySelector(".sh-section__note")?.textContent).toBe(
      "Values are read from the hub.",
    );
  });

  it("puts a quiet text after the title of a section inside a client's tab", () => {
    const { container } = render(
      withProvider(
        <>
          <ShSection title="Playing now" variant="tab" meta="3 of 12" />
          <ShSection title="Alone" variant="tab" />
          <ShSection title="A panel's" meta="3 of 12" />
        </>,
      ),
    );
    const [both, alone, panel] = Array.from(container.querySelectorAll(".sh-section__header"));
    expect(Array.from(both.children, (el) => el.className)).toEqual([
      "sh-section__title",
      "sh-section__meta",
    ]);
    expect(both.parentElement?.getAttribute("data-sh-variant")).toBe("tab");
    expect(alone.children).toHaveLength(1);
    expect(panel.textContent).toBe("A panel's");
  });

  it("puts a section's header control at the end of the line, even without a title", () => {
    const { container } = render(
      withProvider(
        <>
          <ShSection title="Running" headerControl={<button type="button">View</button>} />
          <ShSection headerControl={<button type="button">Only</button>} />
          <ShSection>
            <p>bare</p>
          </ShSection>
        </>,
      ),
    );
    const [titled, untitled, bare] = Array.from(container.querySelectorAll(".sh-section"));
    const header = titled.querySelector(".sh-section__header") as HTMLElement;
    expect(header.lastElementChild?.className).toBe("sh-section__control");
    expect(header.querySelector("button")?.textContent).toBe("View");
    expect(untitled.querySelector(".sh-section__header button")?.textContent).toBe("Only");
    expect(bare.querySelector(".sh-section__header")).toBeNull();
  });

  it("hides the state text from sight but not from assistive tech, unless the label says it", () => {
    const { container } = render(
      withProvider(
        <>
          <ShStatusLine state="warning" label="Update ready" />
          <ShStatusLine state="ok" label={<b>Fine</b>} stateText="Up to date" />
          <ShStatusLine state="danger" label={<b>Broken</b>} />
        </>,
      ),
    );
    const [says, hidden, fallback] = Array.from(container.querySelectorAll(".sh-status"));
    expect(says.querySelector(".sh-sr-only")).toBeNull();
    expect(hidden.querySelector(".sh-sr-only")?.textContent).toBe("Up to date");
    expect(fallback.querySelector(".sh-sr-only")?.textContent).toBe("danger");
  });

  it("draws an empty state and an inert overlay card with only what the caller gives", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShEmptyState
            icon={<i data-icon="" />}
            title="No notes"
            body="Add one."
            action={{ label: "New note", onActivate }}
          />
          <ShEmptyState title="Nothing" />
          <ShOverlayCard title="Now playing" className="mine">
            Song
          </ShOverlayCard>
          <ShOverlayCard>Plain</ShOverlayCard>
        </>,
      ),
    );
    const [full, bare] = Array.from(container.querySelectorAll(".sh-empty"));
    expect(full.querySelector(".sh-empty__icon [data-icon]")).not.toBeNull();
    expect(full.querySelector(".sh-empty__body")?.textContent).toBe("Add one.");
    click(full.querySelector("button"));
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(bare.children).toHaveLength(1);
    const [card, plain] = Array.from(container.querySelectorAll(".sh-overlay-card"));
    expect(card.className).toBe("sh-overlay-card mine");
    expect(card.getAttribute("role")).toBe("note");
    expect(card.querySelector(".sh-overlay-card__title")?.textContent).toBe("Now playing");
    expect(plain.querySelector(".sh-overlay-card__title")).toBeNull();
    expect(
      container.querySelector(".sh-overlay-card [tabindex], .sh-overlay-card button"),
    ).toBeNull();
  });

  it("renders key-value pairs as focusable rows, monospaced by default", () => {
    const { container } = render(
      withProvider(
        <ShKeyValue
          ariaLabel="State"
          items={[
            { key: "v", label: "Version", value: "1.2.0" },
            { key: "o", label: "Owner", value: "Example", mono: false },
            { key: "f", label: "Frame time", value: "41 ms", tone: "danger" },
          ]}
        />,
      ),
    );
    const list = container.querySelector("dl.sh-kv") as HTMLElement;
    expect(list.getAttribute("aria-label")).toBe("State");
    const rows = Array.from(list.querySelectorAll(".sh-kv__row"));
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.getAttribute("tabindex") === "0")).toBe(true);
    expect(rows[0].querySelector("dt")?.textContent).toBe("Version");
    expect(rows[0].querySelector("dd")?.hasAttribute("data-sh-tone")).toBe(false);
    expect(rows[2].querySelector("dd")?.getAttribute("data-sh-tone")).toBe("danger");
    expect(rows[0].querySelector("dd")?.classList.contains("sh-mono")).toBe(true);
    expect(rows[1].querySelector("dd")?.classList.contains("sh-mono")).toBe(false);
  });

  it("puts a pair's note under its key and the footer under the list", () => {
    const { container } = render(
      withProvider(
        <ShKeyValue
          items={[
            { key: "o", label: "Overlay", note: "While a game runs", value: "ui.overlay" },
            { key: "s", label: "Storage", value: "storage.local" },
          ]}
          footer="Declared by the author"
        />,
      ),
    );
    const rows = Array.from(container.querySelectorAll(".sh-kv__row"));
    expect(rows[0].querySelector("dt .sh-kv__note")?.textContent).toBe("While a game runs");
    expect(rows[1].querySelector(".sh-kv__note")).toBeNull();
    expect(rows.every((r) => r.getAttribute("tabindex") === "0")).toBe(true);
    expect(container.querySelector("dl.sh-kv + .sh-section__note")?.textContent).toBe(
      "Declared by the author",
    );
  });

  it("names a loading ring by its label, or hides it without one", () => {
    const { container } = render(
      withProvider(
        <>
          <ShSpinner label="Loading notes" size="lg" />
          <ShSpinner />
        </>,
      ),
    );
    const [named, bare] = Array.from(container.querySelectorAll(".sh-spinner"));
    expect(named.getAttribute("role")).toBe("progressbar");
    expect(named.getAttribute("aria-label")).toBe("Loading notes");
    expect(named.hasAttribute("aria-valuenow")).toBe(false);
    expect(named.getAttribute("data-sh-size")).toBe("lg");
    expect(bare.getAttribute("aria-hidden")).toBe("true");
    expect(bare.hasAttribute("role")).toBe(false);
    expect(bare.hasAttribute("data-sh-size")).toBe(false);
    expect(bare.textContent).toBe("");
  });

  it("starts a toggle row's status line where its child rows' text does", () => {
    const { container } = render(
      withProvider(
        <>
          <ShStatusLine state="off" label="Off" />
          <ShToggleRow label="Overlay" checked onChange={() => undefined}>
            <ShStatusLine state="off" label="Not shown yet" />
          </ShToggleRow>
        </>,
      ),
    );
    const [top, nested] = Array.from(container.querySelectorAll<HTMLElement>(".sh-status"));
    expect(top.dataset.shIndent).toBeUndefined();
    expect(nested.dataset.shIndent).toBe("1");
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-row-children > \.sh-status \{[^}]*var\(--sh-indent, 0\)/);
    expect(base).toMatch(
      /\.sh-status \.sh-dot\[data-sh-state="off"\] \{[^}]*background: var\(--sh-off\)/,
    );
  });

  it("tells what is loading beside a ring, as a status", () => {
    const { container } = render(withProvider(<ShLoading label="Loading shelves" />));
    const loading = container.querySelector(".sh-loading");
    expect(loading?.getAttribute("role")).toBe("status");
    expect(loading?.querySelector(".sh-spinner[aria-hidden='true']")).not.toBeNull();
    expect(loading?.textContent).toBe("Loading shelves");
  });

  it("draws a note, a hint and an empty line, cut to the lines asked", () => {
    const { container } = render(
      withProvider(
        <>
          <ShNote icon={<b>i</b>}>Kept here</ShNote>
          <ShNote kind="hint" center>
            Newest first
          </ShNote>
          <ShNote kind="empty" lines={2}>
            Nothing yet
          </ShNote>
        </>,
      ),
    );
    const [note, hint, empty] = Array.from(container.querySelectorAll<HTMLElement>(".sh-note"));
    expect(note.dataset.shNote).toBeUndefined();
    expect(note.querySelector(".sh-note__icon")?.textContent).toBe("i");
    expect(hint.dataset).toMatchObject({ shNote: "hint", shCenter: "true" });
    expect(empty.dataset).toMatchObject({ shNote: "empty", shLines: "true" });
    expect(empty.style.getPropertyValue("--sh-note-lines")).toBe("2");
    expect(note.style.getPropertyValue("--sh-note-lines")).toBe("");
  });

  it("draws a note inside a row's description as a span with no inset", () => {
    const { container } = render(
      withProvider(
        <ShRow
          label="Cards"
          description={
            <>
              Shown on the Home. <ShNote inline>Kept here</ShNote>
            </>
          }
        />,
      ),
    );
    const note = container.querySelector<HTMLElement>(".sh-row__desc > .sh-note");
    expect(note?.tagName).toBe("SPAN");
    expect(note?.dataset.shInline).toBe("true");
    expect(container.querySelector(".sh-row__desc p")).toBeNull();
    const base = readCss("base.css");
    expect(base).toMatch(
      /\.sh-note\[data-sh-inline="true"\] \{[^}]*padding: 0;[^}]*font-size: inherit/,
    );
  });

  it("moves the ring and the segment by keyframes only, scheduling nothing", () => {
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-spinner \{[^}]*animation: sh-spin /);
    expect(base).toMatch(
      /data-sh-indeterminate="true"\] \.sh-progress__fill \{[^}]*animation: sh-[a-z-]+ /,
    );
    const timers = [vi.spyOn(window, "setTimeout"), vi.spyOn(window, "setInterval")];
    const frames = vi.spyOn(window, "requestAnimationFrame");
    const { container, rerender } = render(
      withProvider(
        <>
          <ShSpinner label="Loading" />
          <ShProgress label="Syncing" />
        </>,
      ),
    );
    rerender(withProvider(<ShProgress label="Syncing" />));
    for (const spy of [...timers, frames]) expect(spy).not.toHaveBeenCalled();
    for (const el of Array.from(container.querySelectorAll<HTMLElement>("[style]"))) {
      expect(el.getAttribute("style")).not.toMatch(/animation|transition/);
    }
    for (const spy of [...timers, frames]) spy.mockRestore();
  });

  it("holds a known value between zero and the maximum and fills its share", () => {
    const { container } = render(
      withProvider(
        <>
          <ShProgress label="Notes synced" value={30} max={120} valueText="30 of 120" />
          <ShProgress label="Over" value={150} />
          <ShProgress label="Under" value={-5} />
          <ShProgress label="No room" value={4} max={0} />
        </>,
      ),
    );
    const bars = Array.from(container.querySelectorAll<HTMLElement>(".sh-progress"));
    const read = (el: HTMLElement) => [
      el.getAttribute("aria-valuemin"),
      el.getAttribute("aria-valuemax"),
      el.getAttribute("aria-valuenow"),
      el.style.getPropertyValue("--sh-fill"),
    ];
    expect(bars[0].getAttribute("role")).toBe("progressbar");
    expect(bars[0].getAttribute("aria-label")).toBe("Notes synced");
    expect(bars[0].getAttribute("aria-valuetext")).toBe("30 of 120");
    expect(read(bars[0])).toEqual(["0", "120", "30", "25%"]);
    expect(read(bars[1])).toEqual(["0", "100", "100", "100%"]);
    expect(read(bars[2])).toEqual(["0", "100", "0", "0%"]);
    expect(read(bars[3])).toEqual(["0", "0", "0", "0%"]);
  });
});
