import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/people";
import { ShAvatar, ShPersonList, ShPersonRow } from "../src/people";
import { click, createMockFocusable, render, withProvider } from "./helpers";

const ANA = { id: "ana", name: "Ana Lima", presence: "active" as const, status: "In Tidewater" };
const BO = { id: "bo", name: "Bo", presence: "offline" as const, status: "Last seen 2 days ago" };

describe("People", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual(["ShAvatar", "ShPersonList", "ShPersonRow"]);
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
});
