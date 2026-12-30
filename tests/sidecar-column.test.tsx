import { act } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShListDetail, ShSidecarColumn, ShSidecarPanel, elementSpace } from "../src";
import type { ShColumnArea } from "../src";
import {
  BUTTON_CODES,
  createMockFocusable,
  key,
  otherDocument,
  press,
  readCss,
  recordListeners,
  render,
  withProvider,
} from "./helpers";

// A space whose area the test moves, as the host's does when the panel opens, closes or resizes.
function spaceOf(first: ShColumnArea | null) {
  let area = first;
  const listeners = new Set<() => void>();
  return {
    listeners,
    space: {
      area: () => area,
      subscribe(listener: () => void) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
    move(next: ShColumnArea | null) {
      area = next;
      act(() => {
        for (const listener of listeners) listener();
      });
    },
  };
}

const box = (width: number, height: number, left = 0, top?: number): ShColumnArea => ({
  document,
  left,
  top,
  width,
  height,
});

const placed = () => document.querySelector<HTMLElement>(".sh-sidecar-column");

const settle = () => act(() => new Promise((done) => setTimeout(done, 0)));

describe("Sidecar column", () => {
  it("fills the box it is given, of any size, and follows it as it moves and goes", () => {
    const { space, move } = spaceOf(box(800, 480));
    render(
      withProvider(
        <ShSidecarColumn space={space} label="Friends" onClose={() => {}}>
          <button type="button">a</button>
        </ShSidecarColumn>,
      ),
    );
    const sizes = [box(800, 480), box(1280, 800, 0, 40), box(300, 800, 980), box(566, 800, 288)];
    for (const area of sizes) {
      move(area);
      const style = placed()?.style;
      expect(style?.position).toBe("fixed");
      expect([style?.left, style?.top, style?.width, style?.height]).toEqual([
        `${area.left}px`,
        `${area.top ?? 0}px`,
        `${area.width}px`,
        `${area.height}px`,
      ]);
    }
    move(null);
    expect(placed()).toBeNull();
    move(box(300, 480, 10));
    expect(placed()?.style.left).toBe("10px");
    expect(placed()?.querySelector("[role='region']")?.getAttribute("aria-label")).toBe("Friends");
  });

  it("draws in another document through the caller's portal and leaves nothing behind", () => {
    const main = otherDocument();
    const { space, listeners } = spaceOf({ ...box(300, 480), document: main.doc });
    const recorded = recordListeners();
    const { unmount } = render(
      withProvider(
        <ShSidecarColumn
          space={space}
          label="Friends"
          onClose={() => {}}
          portal={(children: ReactNode, container: Element) => createPortal(children, container)}
        >
          <button type="button">a</button>
        </ShSidecarColumn>,
      ),
    );
    expect(main.doc.querySelector(".sh-sidecar-column button")?.textContent).toBe("a");
    expect(placed()).toBeNull();
    unmount();
    recorded.restore();
    expect(main.doc.querySelector(".sh-sidecar-column")).toBeNull();
    expect(main.doc.body.children).toHaveLength(1);
    expect(listeners.size).toBe(0);
    expect(recorded.added).toEqual([]);
  });

  it("takes the focus in, also to a stop drawn later, and gives it back when it goes", async () => {
    const before = document.createElement("button");
    document.body.appendChild(before);
    before.focus();
    const { space } = spaceOf(box(300, 480));
    const draw = (stops: boolean) =>
      withProvider(
        <ShSidecarColumn space={space} label="Friends" onClose={() => {}}>
          {stops ? <button type="button">first</button> : <p>loading</p>}
        </ShSidecarColumn>,
      );
    const { rerender, unmount } = render(draw(false));
    expect(document.activeElement).toBe(before);
    rerender(draw(true));
    await settle();
    expect(document.activeElement?.textContent).toBe("first");
    unmount();
    expect(document.activeElement).toBe(before);
    before.remove();
  });

  it("leaves the focus where it is with focusIn off, and takes it on each new number", () => {
    const { space } = spaceOf(box(300, 480));
    const draw = (focusIn: boolean | number) =>
      withProvider(
        <ShSidecarColumn space={space} label="Friends" onClose={() => {}} focusIn={focusIn}>
          <button type="button">first</button>
        </ShSidecarColumn>,
      );
    const { rerender } = render(draw(false));
    expect(document.activeElement).toBe(document.body);
    rerender(draw(1));
    expect(document.activeElement?.textContent).toBe("first");
    (document.activeElement as HTMLElement).blur();
    rerender(draw(2));
    expect(document.activeElement?.textContent).toBe("first");
  });

  it("closes on Escape without the client, and on B through it", () => {
    const onClose = vi.fn();
    const { space } = spaceOf(box(300, 480));
    const { unmount } = render(
      withProvider(
        <ShSidecarColumn space={space} label="Friends" onClose={onClose}>
          <button type="button">first</button>
        </ShSidecarColumn>,
      ),
    );
    key(placed()?.querySelector("button") ?? null, "Escape");
    expect(onClose).toHaveBeenCalledOnce();
    unmount();
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(
        <ShSidecarColumn space={space} label="Friends" onClose={onClose}>
          <button type="button">first</button>
        </ShSidecarColumn>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const content = calls.find((c) => c.className === "sh-sidecar-column__content");
    const b = press(BUTTON_CODES.CANCEL);
    (content?.onButtonDown as (e: unknown) => void)(b.event);
    expect(onClose).toHaveBeenCalledTimes(2);
    key(placed()?.querySelector("button") ?? null, "Escape");
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("lets the focus out only by the caller's exits, and brings it back otherwise", async () => {
    const onLeave = vi.fn();
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    const { MockFocusable, calls } = createMockFocusable();
    const { space } = spaceOf(box(300, 480, 980));
    render(
      withProvider(
        <ShSidecarColumn
          space={space}
          label="Friends"
          onClose={() => {}}
          onLeave={onLeave}
          exits={["left"]}
        >
          <button type="button">first</button>
        </ShSidecarColumn>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const content = calls.find((c) => c.className === "sh-sidecar-column__content");
    const direction = content?.onGamepadDirection as (e: unknown) => boolean;
    const pressOut = async (button: number) => {
      expect(direction(press(button).event)).toBe(false);
      outside.focus();
      await settle();
    };
    await pressOut(BUTTON_CODES.DIR_RIGHT);
    expect(onLeave).not.toHaveBeenCalled();
    expect(document.activeElement?.textContent).toBe("first");
    await pressOut(BUTTON_CODES.DIR_LEFT);
    expect(onLeave).toHaveBeenCalledWith("left");
    outside.remove();
  });

  it("holds up and down at its first and last stops unless they lead out", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { space } = spaceOf(box(300, 480, 980));
    const draw = (exits?: ReadonlyArray<"up" | "down" | "left" | "right">) =>
      withProvider(
        <ShSidecarColumn space={space} label="Friends" onClose={() => {}} exits={exits}>
          <button type="button">first</button>
        </ShSidecarColumn>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      );
    const content = () =>
      [...calls].reverse().find((c) => c.className === "sh-sidecar-column__content");
    const { rerender } = render(draw());
    expect((content()?.onMoveUp as () => boolean)()).toBe(true);
    expect((content()?.onMoveDown as () => boolean)()).toBe(true);
    rerender(draw(["left", "down"]));
    expect(content()).toHaveProperty("onMoveUp");
    expect(content()).not.toHaveProperty("onMoveDown");
  });

  it("leads out left and right by default and brings up and down back", async () => {
    const onLeave = vi.fn();
    const outside = document.createElement("button");
    document.body.appendChild(outside);
    const { MockFocusable, calls } = createMockFocusable();
    const { space } = spaceOf(box(300, 480, 980));
    render(
      withProvider(
        <ShSidecarColumn space={space} label="Friends" onClose={() => {}} onLeave={onLeave}>
          <button type="button">first</button>
        </ShSidecarColumn>,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const content = calls.find((c) => c.className === "sh-sidecar-column__content");
    const direction = content?.onGamepadDirection as (e: unknown) => boolean;
    for (const button of [BUTTON_CODES.DIR_UP, BUTTON_CODES.DIR_DOWN, BUTTON_CODES.DIR_RIGHT]) {
      direction(press(button).event);
      outside.focus();
      await settle();
    }
    expect(onLeave).toHaveBeenCalledExactlyOnceWith("right");
    outside.remove();
  });

  it("draws in place, inside the tree that mounts it", () => {
    const { space } = spaceOf(box(300, 480, 980));
    const { container } = render(
      withProvider(
        <section className="page">
          <ShSidecarColumn space={space} label="Friends" onClose={() => {}}>
            <button type="button">first</button>
          </ShSidecarColumn>
        </section>,
      ),
    );
    expect(container.querySelector(".page > .sh-sidecar-column")).toBe(placed());
    expect(document.body.children).toHaveLength(1);
  });

  it("gives the box's height to its root and to the panel in it", () => {
    const sheet = document.createElement("style");
    sheet.textContent = readCss("base.css");
    document.head.appendChild(sheet);
    for (const [width, height] of [
      [300, 480],
      [566, 800],
      [1572, 1080],
    ] as const) {
      const { space } = spaceOf(box(width, height));
      const { unmount } = render(
        withProvider(
          <ShSidecarColumn space={space} label="Friends" onClose={() => {}}>
            <ShSidecarPanel tabs={<nav />}>body</ShSidecarPanel>
          </ShSidecarColumn>,
        ),
      );
      expect(placed()?.style.height).toBe(`${height}px`);
      for (const part of [
        ".sh-sidecar-column__root",
        ".sh-sidecar-column__content",
        ".sh-sidecar",
      ]) {
        const element = placed()?.querySelector(part) as Element;
        expect(getComputedStyle(element).height, part).toBe("100%");
      }
      unmount();
    }
    sheet.remove();
  });
});

describe("Element space", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const sized = () => {
    const size = { width: 490, height: 452 };
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(() => size.width);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(() => size.height);
    const observers: { changed: () => void; observed: number }[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        own = { changed: () => {}, observed: 0 };
        constructor(changed: () => void) {
          this.own.changed = changed;
          observers.push(this.own);
        }
        observe() {
          this.own.observed++;
        }
        disconnect() {
          this.own.observed = 0;
        }
      },
    );
    return { size, observers };
  };

  it("is the element's size, the same area until it changes, and none out of the page", () => {
    sized();
    const root = document.createElement("div");
    const space = elementSpace(root);
    expect(space.area()).toBeNull();
    document.body.appendChild(root);
    const area = space.area();
    expect(area).toEqual({ document, left: 0, top: 0, width: 490, height: 452, grows: false });
    expect(space.area()).toBe(area);
    root.remove();
    expect(space.area()).toBeNull();
  });

  it("tells a resize while listened to and stops listening after the last one leaves", () => {
    const { size, observers } = sized();
    const root = document.createElement("div");
    document.body.appendChild(root);
    const space = elementSpace(root);
    const heard = vi.fn();
    const leave = [space.subscribe(heard), space.subscribe(() => {})];
    expect(observers).toHaveLength(1);
    observers[0]?.changed();
    expect(heard).not.toHaveBeenCalled();
    size.width = 1556;
    observers[0]?.changed();
    expect(heard).toHaveBeenCalledOnce();
    expect(space.area()?.width).toBe(1556);
    for (const go of leave) go();
    expect(observers[0]?.observed).toBe(0);
    root.remove();
  });

  it("gives a column the element's box, and nothing stays after it", () => {
    sized();
    const root = document.createElement("div");
    document.body.appendChild(root);
    const { unmount } = render(
      withProvider(
        <ShSidecarColumn space={elementSpace(root)} label="Cards" onClose={() => {}}>
          <button type="button">a</button>
        </ShSidecarColumn>,
      ),
    );
    expect([placed()?.style.width, placed()?.style.height]).toEqual(["490px", "452px"]);
    unmount();
    expect(placed()).toBeNull();
    root.remove();
  });

  it("lets the column give its height to an element that has none", () => {
    const { size, observers } = sized();
    size.height = 0;
    const root = document.createElement("div");
    document.body.appendChild(root);
    const { container, unmount } = render(
      withProvider(
        <ShSidecarColumn space={elementSpace(root)} label="Cards" onClose={() => {}}>
          <button type="button">a</button>
        </ShSidecarColumn>,
      ),
    );
    root.appendChild(container);
    const box = () => [placed()?.style.position, placed()?.style.width, placed()?.style.height];
    expect(box()).toEqual(["relative", "100%", "100%"]);
    size.height = 82;
    act(() => observers[0]?.changed());
    expect(box()).toEqual(["relative", "100%", "100%"]);
    // Its own height comes later: more than what the column shows.
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this === root ? 300 : 82;
    });
    act(() => observers[0]?.changed());
    expect(box()).toEqual(["fixed", "490px", "300px"]);
    unmount();
    root.remove();
  });

  it("asks an element again for its height after it left the page", () => {
    const { size } = sized();
    size.height = 0;
    const root = document.createElement("div");
    document.body.appendChild(root);
    const space = elementSpace(root);
    expect(space.area()?.grows).toBe(true);
    root.remove();
    expect(space.area()).toBeNull();
    size.height = 452;
    document.body.appendChild(root);
    expect(space.area()?.grows).toBe(false);
    root.remove();
  });
});

describe("List and detail", () => {
  let width = 0;
  let sized: (() => void) | undefined;

  const stubSizes = (w: number) => {
    width = w;
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(function (
      this: HTMLElement,
    ) {
      return this.classList.contains("sh-list-detail") ? width : 0;
    });
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(changed: () => void) {
          sized = changed;
        }
        observe() {}
        disconnect() {
          sized = undefined;
        }
      },
    );
  };

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const LIST = (
    <div>
      <button type="button" data-sh-id="ana">
        Ana
      </button>
      <button type="button" data-sh-id="bo">
        Bo
      </button>
    </div>
  );

  const draw = (open: string | undefined, onBack = () => {}, dir = "ltr") => (
    <div dir={dir}>
      {withProvider(
        <ShListDetail
          list={LIST}
          detail={open ? <button type="button">reply to {open}</button> : undefined}
          placeholder={<p>Pick a chat</p>}
          onBack={onBack}
          backTo={open}
          detailLabel="Chat"
        />,
      )}
    </div>
  );

  it("sits side by side with room and one over the other without, as the room changes", () => {
    stubSizes(1280);
    const { container } = render(draw("ana"));
    const root = container.querySelector(".sh-list-detail");
    const list = container.querySelector<HTMLElement>(".sh-list-detail__list");
    for (const [w, layout] of [
      [1280, "split"],
      [800, "split"],
      [480, "stack"],
      [300, "stack"],
      [566, "split"],
    ] as const) {
      width = w;
      act(() => sized?.());
      expect(root?.getAttribute("data-sh-layout"), String(w)).toBe(layout);
      expect(list?.hidden).toBe(layout === "stack");
    }
  });

  it("shows the placeholder beside the list with room, and the list alone without", () => {
    stubSizes(800);
    const { container, unmount } = render(draw(undefined));
    expect(container.querySelector(".sh-list-detail__detail")?.textContent).toBe("Pick a chat");
    unmount();
    stubSizes(300);
    const narrow = render(draw(undefined, () => {}, "rtl"));
    expect(narrow.container.querySelector(".sh-list-detail__detail")).toBeNull();
    expect(narrow.container.querySelector<HTMLElement>(".sh-list-detail__list")?.hidden).toBe(
      false,
    );
  });

  it("moves the focus in on opening, goes back one level on B and returns to the item", () => {
    stubSizes(300);
    const onBack = vi.fn();
    const onClose = vi.fn();
    const { space } = spaceOf(box(300, 480));
    const inColumn = (open: string | undefined) =>
      withProvider(
        <ShSidecarColumn space={space} label="Friends" onClose={onClose}>
          {draw(open, onBack)}
        </ShSidecarColumn>,
      );
    const { rerender } = render(inColumn(undefined));
    rerender(inColumn("bo"));
    expect(document.activeElement?.textContent).toBe("reply to bo");
    key(document.activeElement, "Escape");
    expect(onBack).toHaveBeenCalledOnce();
    expect(onClose).not.toHaveBeenCalled();
    rerender(inColumn(undefined));
    expect(document.activeElement?.getAttribute("data-sh-id")).toBe("bo");
  });

  it("goes back by B through the client", () => {
    stubSizes(800);
    const onBack = vi.fn();
    const { MockFocusable, calls } = createMockFocusable();
    render(
      withProvider(<ShListDetail list={LIST} detail={<p>chat</p>} onBack={onBack} />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES },
      }),
    );
    const view = calls.find((c) => c.className === "sh-list-detail__view");
    (view?.onButtonDown as (e: unknown) => void)(press(BUTTON_CODES.CANCEL).event);
    expect(onBack).toHaveBeenCalledOnce();
  });
});
