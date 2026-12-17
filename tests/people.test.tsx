import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/people";
import { ShAvatar, ShPersonHeader, ShPersonList, ShPersonRow } from "../src/people";
import { click, createMockFocusable, readCss, render, withProvider } from "./helpers";

const ANA = { id: "ana", name: "Ana Lima", presence: "active" as const, status: "In Tidewater" };
const BO = { id: "bo", name: "Bo", presence: "offline" as const, status: "Last seen 2 days ago" };

describe("People", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual([
      "ShAvatar",
      "ShPersonHeader",
      "ShPersonList",
      "ShPersonRow",
    ]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });

  it("draws an avatar's image, or the initials once it fails, named by name and presence", () => {
    const { container } = render(
      withProvider(
        <>
          <ShAvatar
            name="Ana Lima"
            src="ana.png"
            presence="online"
            presenceText="Online"
            size="lg"
          />
          <ShAvatar name="Bo" presence="offline" decorative />
        </>,
      ),
    );
    const [ana, bo] = container.querySelectorAll(".sh-avatar");
    expect(ana?.getAttribute("aria-label")).toBe("Ana Lima, Online");
    expect(ana?.getAttribute("data-sh-presence")).toBe("online");
    expect(ana?.getAttribute("data-sh-size")).toBe("lg");
    act(() => ana?.querySelector("img")?.dispatchEvent(new Event("error")));
    expect(ana?.querySelector(".sh-avatar__initials")?.textContent).toBe("AL");
    expect(bo?.getAttribute("aria-hidden")).toBe("true");
    expect(bo?.getAttribute("data-sh-presence")).toBeNull();
    expect(bo?.textContent).toBe("B");
  });

  it("makes a person row one stop with the name, the status line and three actions", () => {
    const onActivate = vi.fn();
    const onOptions = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShPersonRow
          person={ANA}
          onActivate={onActivate}
          onOptions={onOptions}
          optionsLabel="Profile"
        />,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const row = container.querySelector(".sh-person-row");
    expect(row?.getAttribute("data-sh-presence")).toBe("active");
    expect(row?.querySelector(".sh-person-row__status")?.textContent).toBe("In Tidewater");
    expect(row?.querySelector(".sh-avatar")?.getAttribute("aria-hidden")).toBe("true");
    const props = calls.find((c) => String(c.className).includes("sh-person-row")) as Record<
      string,
      unknown
    >;
    expect(props.onOptionsActionDescription).toBe("Profile");
    click(row);
    expect(onActivate).toHaveBeenCalledOnce();
  });

  it("lists groups in order under their headers and counts, with the empty text", () => {
    const { container } = render(
      withProvider(
        <ShPersonList
          label="Friends"
          groups={[
            { id: "on", title: "Online", people: [ANA] },
            { id: "off", title: "Offline", people: [BO] },
            { id: "req", title: "Requests", people: [], emptyText: "No requests" },
          ]}
        />,
      ),
    );
    const heads = [...container.querySelectorAll(".sh-person-list__head")].map(
      (h) => h.textContent,
    );
    expect(heads).toEqual(["Online1", "Offline1", "Requests0"]);
    expect(
      [...container.querySelectorAll(".sh-person-row__name")].map((n) => n.textContent),
    ).toEqual(["Ana Lima", "Bo"]);
    expect(container.querySelector(".sh-person-list__empty")?.textContent).toBe("No requests");
  });

  it("keeps presence and availability apart, and says both in words", () => {
    const { container } = render(
      withProvider(
        <>
          <ShPersonRow
            person={{
              ...ANA,
              presence: "online",
              availability: "do-not-disturb",
              presenceText: "Online, do not disturb",
            }}
          />
          <ShAvatar name="Cy" presence="unknown" availability="available" />
        </>,
      ),
    );
    const row = container.querySelector(".sh-person-row");
    const avatar = row?.querySelector(".sh-avatar");
    expect(avatar?.getAttribute("data-sh-presence")).toBe("online");
    expect(avatar?.getAttribute("data-sh-availability")).toBe("do-not-disturb");
    expect(row?.querySelector(".sh-person-row__name")?.textContent).toBe(
      "Ana Lima, Online, do not disturb",
    );
    expect(row?.querySelector(".sh-sr-only")?.textContent).toBe(", Online, do not disturb");
    const cy = container.querySelectorAll(".sh-avatar")[1];
    expect(cy?.getAttribute("data-sh-presence")).toBeNull();
    expect(cy?.getAttribute("data-sh-availability")).toBeNull();
    expect(readCss("base.css")).toMatch(/\[data-sh-presence="unknown"\]/);
    expect(readCss("base.css")).not.toMatch(/data-sh-presence="(busy|invisible)"/);
  });

  it("folds a group from its header, which then shows only the count", () => {
    const onToggle = vi.fn();
    const { container } = render(
      withProvider(
        <ShPersonList
          label="Friends"
          onToggle={onToggle}
          toggleLabel="Fold"
          groups={[
            { id: "on", title: "Online", people: [ANA], collapsed: true, after: <i>sort</i> },
            { id: "off", title: "Offline", people: [BO] },
          ]}
        />,
      ),
    );
    const [on, off] = container.querySelectorAll(".sh-person-list__group");
    expect(on?.getAttribute("data-sh-collapsed")).toBe("true");
    expect(on?.querySelector(".sh-person-row")).toBeNull();
    expect(on?.querySelector(".sh-person-list__toggle")?.getAttribute("aria-expanded")).toBe(
      "false",
    );
    expect(on?.querySelector(".sh-person-list__after")?.textContent).toBe("sort");
    expect(off?.querySelector(".sh-person-row")).not.toBeNull();
    click(on?.querySelector(".sh-person-list__toggle") ?? null);
    expect(onToggle).toHaveBeenCalledWith("on");
  });

  it("heads a conversation or the user's column with the person, actions and unread count", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <ShPersonHeader
          person={{ ...ANA, presence: "away", presenceText: "Away" }}
          onActivate={onActivate}
          actions={[{ id: "x", label: "Close", icon: <i />, onActivate: () => {} }]}
          unread={3}
          unreadLabel="3 unread"
        />,
      ),
    );
    const header = container.querySelector(".sh-person-header");
    expect(header?.getAttribute("data-sh-presence")).toBe("away");
    expect(header?.querySelector(".sh-person-row__name")?.textContent).toBe("Ana Lima, Away");
    expect(header?.querySelector(".sh-person-header__unread")?.getAttribute("aria-label")).toBe(
      "3 unread",
    );
    click(header?.querySelector(".sh-person-header__person") ?? null);
    expect(onActivate).toHaveBeenCalledOnce();
  });
});
