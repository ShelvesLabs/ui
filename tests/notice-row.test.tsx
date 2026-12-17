import { describe, expect, it, vi } from "vitest";
import { ShNoticeList, ShNoticeRow } from "../src";
import { BUTTON_CODES, click, createMockFocusable, readCss, render, withProvider } from "./helpers";
import type { Recorded } from "./helpers";

const art = <img src="art.jpg" alt="" />;
const base = readCss("base.css");

describe("Notice rows", () => {
  it("draws the art, the title with the time at its end and the body, with no dot or buttons unasked", () => {
    const { container } = render(
      withProvider(
        <ShNoticeList label="Notices">
          <ShNoticeRow media={art} title="Shelf ready" body="Twelve games joined" time="2 h" />
        </ShNoticeList>,
      ),
    );
    const notice = container.querySelector("ul > li.sh-notice") as HTMLElement;
    expect(container.querySelector("ul")?.getAttribute("aria-label")).toBe("Notices");
    expect(notice.querySelector(".sh-notice__media img")).not.toBeNull();
    expect(notice.querySelector(".sh-notice__head")?.textContent).toBe("Shelf ready2 h");
    expect(notice.querySelector(".sh-notice__body")?.textContent).toBe("Twelve games joined");
    expect(notice.querySelector(".sh-dot")).toBeNull();
    expect(notice.querySelector(".sh-notice__actions")).toBeNull();
    expect(container.querySelectorAll(".sh-btn, .sh-circle-btn")).toHaveLength(0);
  });

  it("marks an unread notice and runs its actions, its activation and its delete", () => {
    const open = vi.fn();
    const later = vi.fn();
    const onActivate = vi.fn();
    const onDelete = vi.fn();
    const { container } = render(
      withProvider(
        <ShNoticeList label="Notices">
          <ShNoticeRow
            media={art}
            title="Update ready"
            time="now"
            unread
            unreadLabel="Unread"
            actions={[
              { label: "Open", onActivate: open },
              { label: "Later", onActivate: later },
            ]}
            onActivate={onActivate}
            onDelete={onDelete}
            deleteLabel="Delete"
          />
        </ShNoticeList>,
      ),
    );
    expect(container.querySelector(".sh-dot")?.getAttribute("aria-label")).toBe("Unread");
    const buttons = Array.from(
      container.querySelectorAll<HTMLElement>(".sh-notice__actions .sh-btn"),
    );
    expect(buttons.map((b) => b.textContent)).toEqual(["Open", "Later"]);
    click(buttons[0]);
    click(container.querySelector(".sh-notice__main"));
    click(container.querySelector(".sh-circle-btn"));
    expect([open, later, onActivate, onDelete].map((f) => f.mock.calls.length)).toEqual([
      1, 0, 1, 1,
    ]);
    expect(container.querySelector(".sh-circle-btn")?.getAttribute("aria-label")).toBe("Delete");
  });

  it("deletes a notice by X with the delete's name in the footer", () => {
    const mock = createMockFocusable();
    const onDelete = vi.fn();
    render(
      withProvider(
        <ShNoticeList label="Notices">
          <ShNoticeRow media={art} title="A" time="1 h" onDelete={onDelete} deleteLabel="Delete" />
        </ShNoticeList>,
        { focus: { FocusTarget: mock.MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const main = mock.calls
      .filter((c: Recorded) => String(c.className).includes("sh-notice__main"))
      .pop();
    expect(main?.onSecondaryActionDescription).toBe("Delete");
    (main?.onSecondaryButton as () => void)();
    expect(onDelete).toHaveBeenCalledTimes(1);
  });

  it("offers deleting them all only when the caller does", () => {
    const onDeleteAll = vi.fn();
    const all = render(
      withProvider(
        <ShNoticeList label="Notices" onDeleteAll={onDeleteAll} deleteAllLabel="Delete all" />,
      ),
    ).container;
    const button = all.querySelector(".sh-btn") as HTMLElement;
    expect(button.textContent).toBe("Delete all");
    click(button);
    expect(onDeleteAll).toHaveBeenCalledTimes(1);
    expect(
      render(withProvider(<ShNoticeList label="Notices" />)).container.querySelector(".sh-btn"),
    ).toBeNull();
  });

  it("takes the client's line between notices, hidden around the focused one, and its small time", () => {
    expect(base).toMatch(
      /\.sh-notice \+ \.sh-notice::before \{[^}]*inset: -1px 10px auto; height: 1px; background: #3d4450;/,
    );
    expect(base).toMatch(
      /\.sh-notice__time \{[^}]*font-size: var\(--sh-fs-xs\); line-height: 14px; font-weight: 500;/,
    );
    expect(base).toMatch(
      /\.sh-notice__title \{[^}]*white-space: nowrap;\s*font-size: var\(--sh-fs-xs\); font-weight: 500;/,
    );
  });
});
