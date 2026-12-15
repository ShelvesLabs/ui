import { act } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/conversations";
import {
  ShComposer,
  ShConversationList,
  ShConversationTabs,
  ShMessageList,
  ShTypingNote,
} from "../src/conversations";
import type { ShConversation, ShMessage } from "../src/conversations";
import { click, createMockFocusable, key, readCss, render, withProvider } from "./helpers";

const ANA = { id: "ana", name: "Ana Lima", presence: "online" as const };
const ME = { id: "me", name: "Traveler", presence: "online" as const };
const MIN = 60_000;

const said = (
  id: string,
  sent: number,
  more: Partial<ShMessage> = {},
  author: typeof ANA = ANA,
): ShMessage => ({
  id,
  direction: "received",
  author,
  sent,
  time: `t${id}`,
  day: "Today",
  text: `text ${id}`,
  ...more,
});

const CHATS: ShConversation[] = [
  {
    id: "ana",
    kind: "direct",
    title: "Ana Lima",
    presence: "online",
    last: "Hello, traveler",
    time: "9:41",
    unread: 2,
    unreadText: "2 unread",
    favorite: true,
  },
  { id: "camp", kind: "group", title: "Campfire", subtitle: "4 members", muted: true, unread: 5 },
  { id: "news", kind: "channel", title: "News", last: "A new map" },
];

// The scrolling box's measures, which jsdom does not lay out.
function measured(el: Element | null, size: { height: number; view: number }) {
  let top = 0;
  Object.defineProperties(el, {
    scrollHeight: { get: () => size.height, configurable: true },
    clientHeight: { get: () => size.view, configurable: true },
    scrollTop: { get: () => top, set: (v: number) => (top = v), configurable: true },
  });
  return {
    get top() {
      return top;
    },
    scrollTo(value: number) {
      top = value;
      act(() => {
        el?.dispatchEvent(new Event("scroll"));
      });
    },
  };
}

describe("Conversations", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual([
      "ShComposer",
      "ShConversationList",
      "ShConversationRow",
      "ShConversationTabs",
      "ShMessageList",
      "ShMessageRow",
      "ShTypingNote",
    ]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });

  it("lists conversations by id with their texts, marks and the open one", () => {
    const onSelect = vi.fn();
    const onOptions = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const { container, rerender } = render(
      withProvider(
        <ShConversationList
          conversations={CHATS}
          label="Chats"
          selected="camp"
          onSelect={onSelect}
          onOptions={onOptions}
          optionsLabel="More"
          favoriteLabel="Favorite"
          mutedLabel="Muted"
        />,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const rows = [...container.querySelectorAll(".sh-conversation-row")];
    expect(rows.map((r) => r.getAttribute("data-sh-kind"))).toEqual(["direct", "group", "channel"]);
    const [ana, camp] = rows;
    expect(ana?.querySelector(".sh-conversation-row__last")?.textContent).toBe("Hello, traveler");
    expect(ana?.querySelector(".sh-conversation-row__time")?.textContent).toBe("9:41");
    expect(ana?.querySelector(".sh-conversation-row__unread")?.getAttribute("aria-label")).toBe(
      "2 unread",
    );
    expect(ana?.querySelector("[data-sh-mark='favorite']")?.textContent).toBe("★Favorite");
    expect(ana?.querySelector(".sh-avatar")?.getAttribute("data-sh-presence")).toBe("online");
    expect(camp?.getAttribute("aria-current")).toBe("true");
    expect(camp?.getAttribute("data-sh-muted")).toBe("true");
    expect(camp?.querySelector(".sh-conversation-row__last")?.textContent).toBe("4 members");
    expect(camp?.textContent).toContain("Muted");
    click(ana ?? null);
    expect(onSelect).toHaveBeenCalledWith("ana");
    const props = calls.find((c) => c["data-sh-id"] === "news") as Record<string, unknown>;
    (props.onOptionsButton as () => void)();
    expect(onOptions).toHaveBeenCalledWith("news");
    rerender(
      withProvider(
        <ShConversationList
          conversations={[...CHATS].reverse()}
          label="Chats"
          onSelect={onSelect}
        />,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    expect(container.querySelector("[data-sh-id='ana']")).toBe(ana);
  });

  it("says so when there is no conversation", () => {
    const { container } = render(
      withProvider(
        <ShConversationList
          conversations={[]}
          label="Chats"
          onSelect={() => {}}
          emptyText="None"
        />,
      ),
    );
    expect(container.querySelector(".sh-conversation-list__empty")?.textContent).toBe("None");
  });

  it("heads each author's stretch and draws the caller's days, times and lines", () => {
    const messages = [
      said("1", 0),
      said("2", MIN),
      said("3", 2 * MIN, { direction: "sent", delivery: "failed", deliveryText: "Not sent" }, ME),
      said("4", 3 * MIN, { direction: "system", author: undefined, text: "Bo joined" }),
      said("5", 4 * MIN),
      said("6", 40 * MIN),
      said("7", 41 * MIN, { day: "Tomorrow" }),
    ];
    const { container } = render(
      withProvider(
        <ShMessageList messages={messages} label="Ana" newFrom="5" newLabel="New messages" />,
      ),
    );
    const heads = [...container.querySelectorAll(".sh-message-block__speaker")];
    expect(heads.map((h) => h.querySelector(".sh-message-block__time")?.textContent)).toEqual([
      "t1",
      "t3",
      "t5",
      "t6",
      "t7",
    ]);
    expect(heads[1]?.querySelector(".sh-message-block__name")?.textContent).toBe("Traveler");
    const breaks = [...container.querySelectorAll(".sh-message-break")].map((b) => b.textContent);
    expect(breaks).toEqual(["Today", "New messages", "Tomorrow"]);
    const rows = container.querySelectorAll(".sh-message");
    expect(rows).toHaveLength(7);
    expect(rows[0]?.textContent).toBe("Ana Lima: text 1t1");
    expect(rows[2]?.getAttribute("data-sh-direction")).toBe("sent");
    expect(rows[2]?.getAttribute("data-sh-delivery")).toBe("failed");
    expect(rows[2]?.querySelector(".sh-message__delivery")?.textContent).toBe("Not sent");
    expect(rows[3]?.getAttribute("data-sh-direction")).toBe("system");
    expect(rows[3]?.textContent).toBe("Bo joined" + "t4");
    expect(container.querySelector("[role='log']")?.getAttribute("aria-label")).toBe("Ana");
  });

  it("follows new messages at the end and counts them while the user reads up", () => {
    const first = [said("1", 0), said("2", MIN)];
    const draw = (messages: ShMessage[]) =>
      withProvider(<ShMessageList messages={messages} label="Ana" jumpLabel={(n) => `${n} new`} />);
    const { container, rerender } = render(draw(first));
    const box = container.querySelector(".sh-messages");
    const size = { height: 1000, view: 200 };
    const scroll = measured(box, size);
    size.height = 1100;
    rerender(draw([...first, said("3", 2 * MIN)]));
    expect(scroll.top).toBe(1100);
    scroll.scrollTo(300);
    size.height = 1300;
    rerender(draw([...first, said("3", 2 * MIN), said("4", 3 * MIN), said("5", 4 * MIN)]));
    expect(scroll.top).toBe(300);
    const jump = container.querySelector(".sh-messages__jump .sh-btn");
    expect(jump?.textContent).toBe("2 new");
    click(jump);
    expect(document.activeElement?.getAttribute("data-sh-id")).toBe("5");
    scroll.scrollTo(1100);
    expect(container.querySelector(".sh-messages__jump")).toBeNull();
  });

  it("keeps its place and the focus when older messages come on top", () => {
    const onLoad = vi.fn();
    const recent = [said("5", 10 * MIN), said("6", 11 * MIN)];
    const draw = (messages: ShMessage[]) =>
      withProvider(
        <ShMessageList messages={messages} label="Ana" older={{ label: "Earlier", onLoad }} />,
      );
    const { container, rerender } = render(draw(recent));
    const box = container.querySelector(".sh-messages");
    const size = { height: 600, view: 200 };
    const scroll = measured(box, size);
    scroll.scrollTo(100);
    const row = container.querySelector<HTMLElement>("[data-sh-id='5']");
    row?.focus();
    click(container.querySelector(".sh-messages__log > .sh-btn"));
    expect(onLoad).toHaveBeenCalledOnce();
    size.height = 900;
    rerender(draw([said("3", 0), said("4", MIN), ...recent]));
    expect(scroll.top).toBe(400);
    expect(document.activeElement).toBe(row);
    expect(container.querySelector("[data-sh-id='5']")).toBe(row);
  });

  it("sends on Enter or the button only, never blanks, and holds sending while busy", () => {
    const onSend = vi.fn();
    const onChange = vi.fn();
    const draw = (value: string, busy = false) =>
      withProvider(
        <ShComposer
          value={value}
          onChange={onChange}
          onSend={onSend}
          label="Message"
          sendLabel="Send"
          lines={4}
          busy={busy}
          reply={<span>Answering Ana</span>}
          attach={<button type="button">Add</button>}
        />,
      );
    const { container, rerender } = render(draw("   "));
    const input = container.querySelector("textarea");
    key(input, "Enter");
    expect(onSend).not.toHaveBeenCalled();
    rerender(draw("Hello, traveler"));
    key(input, "Enter", { shiftKey: true });
    expect(onSend).not.toHaveBeenCalled();
    key(input, "Enter");
    click(container.querySelector(".sh-composer__send"));
    expect(onSend.mock.calls).toEqual([["Hello, traveler"], ["Hello, traveler"]]);
    rerender(draw("Hello again", true));
    key(input, "Enter");
    expect(onSend).toHaveBeenCalledTimes(2);
    expect(input?.disabled).toBe(false);
    const composer = container.querySelector<HTMLElement>(".sh-composer");
    expect(composer?.getAttribute("aria-busy")).toBe("true");
    expect(composer?.style.getPropertyValue("--sh-composer-lines")).toBe("4");
    expect(container.querySelector(".sh-composer__reply")?.textContent).toBe("Answering Ana");
    expect(container.querySelector(".sh-composer__attach button")?.textContent).toBe("Add");
  });

  it("shows open conversations as tabs with avatars, counts and close, muted ones calm", () => {
    const onClose = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(
        <ShConversationTabs
          conversations={CHATS}
          active="ana"
          onChange={() => {}}
          onClose={onClose}
          ariaLabel="Open chats"
        />,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const tabs = [...container.querySelectorAll("[role='tab']")];
    expect(tabs).toHaveLength(3);
    expect(tabs[0]?.getAttribute("data-sh-unread")).toBe("true");
    expect(tabs[1]?.getAttribute("data-sh-unread")).toBeNull();
    expect(tabs[0]?.querySelector(".sh-avatar")?.getAttribute("data-sh-size")).toBe("xs");
    const camp = calls.filter((c) => c.role === "tab")[1];
    (camp?.onSecondaryButton as () => void)();
    expect(onClose).toHaveBeenCalledWith("camp");
  });

  it("fades the typing note in only with text, read out politely", () => {
    const { container, rerender } = render(withProvider(<ShTypingNote />));
    const note = container.querySelector(".sh-typing");
    expect(note?.getAttribute("data-sh-shown")).toBeNull();
    expect(note?.getAttribute("aria-live")).toBe("polite");
    rerender(withProvider(<ShTypingNote text="Ana is typing" />));
    expect(note?.getAttribute("data-sh-shown")).toBe("true");
  });

  it("lays out with logical sides, so a right-to-left page mirrors it", () => {
    const css = readCss("base.css");
    const block = css.slice(css.indexOf("/* Conversations:"), css.indexOf("/* QR code:"));
    expect(block).not.toMatch(/(margin|padding|border)-(left|right)|\b(left|right):/);
    expect(block).toMatch(/\.sh-conversation-row__title \{[^}]*text-overflow: ellipsis/);
    expect(block).toMatch(/\.sh-message \{[^}]*overflow-wrap: anywhere/);
    const long = "Ana ".repeat(80);
    const { container } = render(
      <div dir="rtl">
        {withProvider(
          <ShConversationList
            conversations={[{ id: "l", kind: "direct", title: long, last: long }]}
            label="Chats"
            onSelect={() => {}}
          />,
        )}
      </div>,
    );
    expect(container.querySelector(".sh-conversation-row__title")?.textContent).toBe(long);
  });
});
