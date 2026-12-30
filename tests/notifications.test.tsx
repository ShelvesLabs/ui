import { describe, expect, it, vi } from "vitest";
import {
  ShNotificationEntry,
  ShNotificationList,
  ShToast,
  ShToastStack,
  filterNotifications,
} from "../src";
import type { ShNotification } from "../src";
import {
  click,
  createMockFocusable,
  key,
  readCss,
  recordListeners,
  render,
  withProvider,
} from "./helpers";

const Icon = () => <svg data-icon="" />;
const base = readCss("base.css");

const NOTES = {
  senderId: "org.example.notes",
  sender: "Game Notes",
  icon: <Icon />,
  iconBg: "#2f6fd6",
};
const HUB = { senderId: "example", sender: "Example", icon: <Icon /> };
const LIST: ShNotification[] = [
  { id: "3", ...NOTES, title: "Notebook synced", body: "34 notes", time: "17:42" },
  { id: "2", ...HUB, body: "Game Notes was updated", time: "17:40" },
  { id: "1", ...NOTES, title: "Sync paused", body: "Folder missing", time: "17:38" },
];
const FILTER = {
  id: NOTES.senderId,
  label: "Game Notes",
  icon: <Icon />,
  iconBg: "#2f6fd6",
  removeLabel: "Show all plugins",
};

const texts = (root: ParentNode, selector: string) =>
  Array.from(root.querySelectorAll(selector), (el) => el.textContent);

describe("Notification components", () => {
  it("draws a toast: tile, hidden announcement, heading, body, no focus", () => {
    const { container } = render(
      withProvider(
        <ShToast
          icon={<Icon />}
          iconBg="#2f6fd6"
          sender="Game Notes"
          title="Notebook synced"
          body="34 notes are up to date."
          announce="Notification from Game Notes"
        />,
      ),
    );
    const toast = container.querySelector(".sh-toast") as HTMLElement;
    const [tile, text] = Array.from(toast.children) as HTMLElement[];
    expect(tile.classList.contains("sh-icon-tile")).toBe(true);
    expect(tile.classList.contains("sh-toast__icon")).toBe(true);
    expect(tile.style.getPropertyValue("--sh-icon-bg")).toBe("#2f6fd6");
    expect(tile.querySelector("[data-icon]")).not.toBeNull();
    expect(Array.from(text.children, (c) => [c.className, c.textContent])).toEqual([
      ["sh-sr-only", "Notification from Game Notes"],
      ["sh-toast__title", "Notebook synced"],
      ["sh-toast__body", "34 notes are up to date."],
    ]);
    expect(toast.querySelector("[tabindex], button, a, [role='button']")).toBeNull();
    expect(toast.querySelector(".sh-focusable")).toBeNull();
  });

  it("stacks toasts in order in a polite live region placed by the caller", () => {
    const { container } = render(
      withProvider(
        <ShToastStack className="layer" style={{ right: "16px", bottom: "78px" }}>
          <ShToast icon={<Icon />} sender="A" body="1" />
          <ShToast icon={<Icon />} sender="B" body="2" />
          <ShToast icon={<Icon />} sender="C" body="3" />
        </ShToastStack>,
      ),
    );
    const stack = container.querySelector(".sh-toast-stack") as HTMLElement;
    expect(stack.className).toBe("sh-toast-stack layer");
    expect(stack.getAttribute("aria-live")).toBe("polite");
    expect(stack.style.right).toBe("16px");
    expect(stack.style.bottom).toBe("78px");
    expect(texts(stack, ".sh-toast__title")).toEqual(["A", "B", "C"]);
    expect(stack.querySelector("[tabindex], button")).toBeNull();
  });

  it("draws an entry as a read-only focus stop and a dismiss button", () => {
    const onDismiss = vi.fn();
    const { container } = render(
      withProvider(
        <ul>
          <ShNotificationEntry
            icon={<Icon />}
            iconBg="#2f6fd6"
            sender="Game Notes"
            title="Sync paused"
            body="Folder missing"
            time="17:38"
            notShown="Not shown: too many at once"
            onDismiss={onDismiss}
            dismissLabel="Dismiss"
          />
        </ul>,
      ),
    );
    const entry = container.querySelector("li.sh-notification") as HTMLElement;
    expect(entry.getAttribute("role")).toBe("group");
    const [main, dismiss] = Array.from(entry.children) as HTMLElement[];
    expect(main.className).toBe("sh-notification__main");
    expect(main.tabIndex).toBe(0);
    expect(main.getAttribute("role")).toBeNull();
    const tile = main.querySelector(".sh-notification__icon") as HTMLElement;
    expect(tile.style.getPropertyValue("--sh-icon-bg")).toBe("#2f6fd6");
    expect(main.querySelector(".sh-notification__title")?.textContent).toBe("Sync paused");
    expect(main.querySelector(".sh-notification__body")?.textContent).toBe("Folder missing");
    const meta = main.querySelector(".sh-notification__meta") as HTMLElement;
    expect(Array.from(meta.children, (c) => c.className)).toEqual([
      "sh-notification__sender",
      "sh-notification__sep",
      "sh-notification__time",
    ]);
    expect(meta.textContent).toBe("Game Notes·17:38");
    expect(meta.querySelector(".sh-notification__sep")?.getAttribute("aria-hidden")).toBe("true");
    expect(main.querySelector(".sh-notification__note")?.textContent).toBe(
      "Not shown: too many at once",
    );
    expect(dismiss.tagName).toBe("BUTTON");
    expect(dismiss.classList.contains("sh-circle-btn")).toBe(true);
    expect(dismiss.getAttribute("aria-label")).toBe("Dismiss");
    click(dismiss);
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(base).toMatch(
      /\.sh-notification[^)]*\):is\(\.sh-focus, \.gpfocus, \.sh-focus-within, \.gpfocuswithin, :focus-within/,
    );
  });

  it("marks an unread entry and offers its actions only when asked, else nothing changes", () => {
    const onAction = vi.fn();
    const items: ShNotification[] = [
      {
        ...LIST[0],
        unread: true,
        unreadLabel: "Unread",
        actions: [
          { id: "reply", label: "Reply" },
          { id: "mute", label: "Mute" },
        ],
      },
      LIST[1],
    ];
    const { container } = render(
      withProvider(
        <ShNotificationList
          notifications={items}
          onDismiss={() => {}}
          onAction={onAction}
          dismissLabel="Dismiss"
        />,
      ),
    );
    const [first, second] = Array.from(container.querySelectorAll(".sh-notification"));
    expect(first?.getAttribute("data-sh-unread")).toBe("true");
    expect(first?.querySelector(".sh-notification__title")?.textContent).toBe(
      "UnreadNotebook synced",
    );
    expect(texts(first ?? container, ".sh-notification__actions .sh-btn")).toEqual([
      "Reply",
      "Mute",
    ]);
    click(first?.querySelectorAll(".sh-notification__actions .sh-btn")[1] ?? null);
    expect(onAction).toHaveBeenCalledWith("3", "mute");
    expect(second?.hasAttribute("data-sh-unread")).toBe(false);
    expect(second?.querySelector(".sh-notification__unread, .sh-notification__actions")).toBeNull();
  });

  it("filters by sender chip, dismisses by id, clears on A or Escape", () => {
    const onDismiss = vi.fn();
    const onClearSender = vi.fn();
    const { container } = render(
      withProvider(
        <ShNotificationList
          notifications={LIST}
          sender={FILTER}
          onClearSender={onClearSender}
          onDismiss={onDismiss}
          dismissLabel="Dismiss"
          ariaLabel="Notifications"
        />,
      ),
    );
    const toolbar = container.querySelector(".sh-notification-list__toolbar") as HTMLElement;
    expect(toolbar.getAttribute("role")).toBe("group");
    const chip = toolbar.querySelector(".sh-chip") as HTMLElement;
    expect(chip.getAttribute("data-sh-selected")).toBe("true");
    expect(chip.getAttribute("aria-label")).toBe("Show all plugins");
    const tile = chip.querySelector(".sh-icon-tile") as HTMLElement;
    expect(tile.style.getPropertyValue("--sh-icon-bg")).toBe("#2f6fd6");
    expect(chip.textContent).toContain("Game Notes");
    const list = container.querySelector("ul.sh-notification-list__items") as HTMLElement;
    expect(list.getAttribute("aria-label")).toBe("Notifications");
    expect(texts(list, ".sh-notification__title")).toEqual(["Notebook synced", "Sync paused"]);
    click(list.querySelectorAll(".sh-notification .sh-circle-btn")[1]);
    expect(onDismiss).toHaveBeenCalledWith("1");
    click(chip);
    key(chip, "Escape");
    expect(onClearSender).toHaveBeenCalledTimes(2);
  });

  it("shows the sender as the heading without a title, and markup-like texts literally", () => {
    const { container } = render(
      withProvider(
        <>
          <ShToast icon={<Icon />} sender="<b>Notes</b>" body="<i>34</i> notes" />
          <ul>
            <ShNotificationEntry
              icon={<Icon />}
              sender="Game Notes"
              body="Synced"
              time="17:38"
              onDismiss={vi.fn()}
              dismissLabel="Dismiss"
            />
          </ul>
        </>,
      ),
    );
    const toast = container.querySelector(".sh-toast") as HTMLElement;
    expect(toast.querySelector(".sh-toast__title")?.textContent).toBe("<b>Notes</b>");
    expect(toast.querySelector(".sh-toast__body")?.textContent).toBe("<i>34</i> notes");
    expect(toast.querySelector("b, i")).toBeNull();
    const entry = container.querySelector(".sh-notification") as HTMLElement;
    expect(entry.querySelector(".sh-notification__title")?.textContent).toBe("Game Notes");
    expect(entry.querySelector(".sh-notification__sender")).toBeNull();
    expect(entry.querySelector(".sh-notification__meta")?.textContent).toBe("17:38");
  });

  it("takes no focus in a toast even through a host focus target, and adds no listener", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const listeners = recordListeners();
    try {
      const { container } = render(
        withProvider(
          <ShToastStack>
            <ShToast icon={<Icon />} sender="A" body="1" />
          </ShToastStack>,
          { focus: { FocusTarget: MockFocusable } },
        ),
      );
      expect(calls).toEqual([]);
      expect(container.querySelector("[data-focus-class], [tabindex]")).toBeNull();
      expect(listeners.added).toEqual([]);
    } finally {
      listeners.restore();
    }
  });

  it("styles the toast with an ellipsis heading, a three-line body, no pointer and its tokens", () => {
    expect(base).toMatch(/\.sh-toast__title \{[^}]*text-overflow: ellipsis; white-space: nowrap/);
    expect(base).toMatch(/\.sh-toast__body \{[^}]*-webkit-line-clamp: var\(--sh-toast-lines, 3\)/);
    expect(base).toMatch(/\.sh-toast-stack \{[^}]*pointer-events: none/);
    expect(base).toMatch(/\.sh-toast \{[^}]*pointer-events: none/);
    for (const token of ["width", "radius", "bg", "shadow", "icon"]) {
      expect(base).toContain(`var(--sh-toast-${token})`);
    }
  });

  it("keeps the dismiss button beside the text, with the actions on the line under them", () => {
    const { container } = render(
      withProvider(
        <ShNotificationList
          notifications={[{ ...LIST[0], actions: [{ id: "restart", label: "Restart" }] }]}
          onDismiss={() => {}}
          onAction={() => {}}
          dismissLabel="Dismiss"
        />,
      ),
    );
    const entry = container.querySelector(".sh-notification") as HTMLElement;
    const parts = [".sh-notification__main", ".sh-circle-btn", ".sh-notification__actions"];
    expect(Array.from(entry.children, (c) => parts.find((s) => c.matches(s)))).toEqual(parts);
    const main = /:has\(\.sh-notification__actions\) > \.sh-notification__main \{([^}]*)\}/;
    expect(main.exec(base)?.[1]).toBe(" flex-basis: 0; ");
    const actions = /\.sh-notification__actions \{([^}]*)\}/.exec(base)?.[1] ?? "";
    expect(actions).toMatch(/flex: 1 0 100%;/);
    expect(actions).toMatch(/gap: var\(--sh-gap-sm\);/);
    expect(actions).not.toMatch(/order:/);
  });

  it("cuts an entry's heading on one line and leaves its body whole", () => {
    expect(base).toMatch(
      /\.sh-notification__title \{[^}]*text-overflow: ellipsis; white-space: nowrap/,
    );
    const body = /\.sh-notification__body \{([^}]*)\}/.exec(base)?.[1] ?? "";
    expect(body).toMatch(/overflow-wrap: anywhere;/);
    expect(body).not.toMatch(/line-clamp|white-space|text-overflow/);
  });

  it("keeps one sender's notifications in order, or all of them", () => {
    expect(filterNotifications(LIST, NOTES.senderId).map((n) => n.id)).toEqual(["3", "1"]);
    expect(filterNotifications(LIST).map((n) => n.id)).toEqual(["3", "2", "1"]);
    expect(filterNotifications(LIST, null)).not.toBe(LIST);
    expect(filterNotifications(LIST, "nobody")).toEqual([]);
  });

  it("shows the empty state when no notification passes, and schedules nothing", () => {
    const listeners = recordListeners();
    try {
      const { container } = render(
        withProvider(
          <ShNotificationList
            notifications={[]}
            onDismiss={vi.fn()}
            dismissLabel="Dismiss"
            emptyTitle="All caught up"
            emptyBody="Nothing new."
          />,
        ),
      );
      expect(container.querySelector(".sh-empty__title")?.textContent).toBe("All caught up");
      expect(container.querySelector(".sh-empty__body")?.textContent).toBe("Nothing new.");
      expect(container.querySelector(".sh-notification")).toBeNull();
      expect(listeners.added).toEqual([]);
    } finally {
      listeners.restore();
    }
  });
});

describe("A toast in the client's toast box", () => {
  const toast = (frame?: { width: number; height: number }) =>
    render(
      withProvider(<ShToast icon={<Icon />} sender="Game Notes" body="Saved." frame={frame} />),
    ).container.querySelector<HTMLElement>(".sh-toast");

  it("takes the box's size exactly", () => {
    const shown = toast({ width: 300, height: 80 });
    expect(shown?.hasAttribute("data-sh-frame")).toBe(true);
    expect([shown?.style.width, shown?.style.height]).toEqual(["300px", "80px"]);
  });

  it("keeps its own width without a box", () => {
    const shown = toast();
    expect(shown?.hasAttribute("data-sh-frame")).toBe(false);
    expect(shown?.getAttribute("style")).toBeNull();
  });

  it("stays inside the box, with no shadow past it and the body on the lines left", () => {
    expect(base).toContain(
      ".sh-toast[data-sh-frame] { max-width: none; overflow: hidden; box-shadow: none; --sh-toast-lines: var(--sh-toast-frame-lines); }",
    );
    expect(readCss("tokens.css")).toContain("--sh-toast-frame-lines: 2;");
  });
});
