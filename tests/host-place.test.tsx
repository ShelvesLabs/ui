import * as React from "react";
import { Component, act, useState } from "react";
import type { ReactNode } from "react";
import * as ReactDOM from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShButton, ShProvider, ShTextField, useSh } from "../src";
import type { HostUiPort } from "../src";
import { bindClientReact, bindHostReact, createHostPlace } from "../src/host-react";
import type { ShHostPlace, ShPlaceAnswer } from "../src/host-react";
import { click, otherDocument, render, silenced, stylesIn } from "./helpers";

const CSS = ".sh-btn { color: red; }";
const places: ShHostPlace[] = [];

afterEach(() => {
  act(() => {
    for (const place of places.splice(0)) place.close();
  });
  bindHostReact(null);
});

const roots = {
  react: () => React,
  dom: () => ({ createPortal: ReactDOM.createPortal, createRoot }),
};
const portals = { react: () => React, dom: () => ({ createPortal: ReactDOM.createPortal }) };

const words = (answer: ShPlaceAnswer) => (answer.state === "drawn" ? "drawn" : answer.reason);

// A place over an element that `at` changes, with every answer its listener heard.
function placed(children: ReactNode) {
  let element: Element | null = null;
  const heard: string[] = [];
  const place = createHostPlace({
    children,
    element: () => element,
    onAnswer: (answer) => heard.push(words(answer)),
  });
  places.push(place);
  const at = (next: Element | null) => {
    element = next;
    let answer: ShPlaceAnswer | undefined;
    act(() => {
      answer = place.look();
    });
    return words(answer as ShPlaceAnswer);
  };
  return { place, heard, at };
}

function Counter() {
  const [count, setCount] = useState(0);
  return <ShButton onActivate={() => setCount(count + 1)}>{`Count ${count}`}</ShButton>;
}

const section = (inside: ReactNode, ui?: HostUiPort) => (
  <ShProvider pluginId="placed" css={CSS} ui={ui}>
    {inside}
  </ShProvider>
);

const spot = (doc = document) => {
  const element = doc.createElement("div");
  doc.body.append(element);
  return element;
};

const button = (element: Element) => element.querySelector("button");

describe("A place for a section", () => {
  it("draws in a root of its own where the ReactDOM makes roots, with no carrier", () => {
    bindClientReact(roots);
    const { heard, at } = placed(section(<Counter />));
    expect(heard).toEqual(["no-element"]);
    const element = spot();
    expect(at(element)).toBe("drawn");
    expect(button(element)?.textContent).toBe("Count 0");
    expect(heard).toEqual(["no-element", "drawn"]);
  });

  it("tells each thing it waits for, in order, then draws by portal from its carrier", () => {
    const { place, heard, at } = placed(section(<Counter />));
    expect(heard).toEqual(["no-renderer"]);
    bindClientReact(portals);
    const element = spot();
    expect(at(element)).toBe("no-carrier");
    expect(at(null)).toBe("no-carrier");
    const { container, unmount } = render(<place.Carrier />);
    expect(container.innerHTML).toBe("");
    expect(at(document.createElement("div"))).toBe("no-element");
    expect(at(element)).toBe("drawn");
    expect(at(element)).toBe("drawn");
    expect(button(element)?.textContent).toBe("Count 0");
    unmount();
    expect(element.innerHTML).toBe("");
    expect(heard).toEqual(["no-renderer", "no-carrier", "no-element", "drawn", "no-carrier"]);
  });

  it.each([
    ["a root of its own", roots],
    ["a portal", portals],
  ])("in %s, keeps the same element's section and mounts it anew in another", (_how, client) => {
    bindClientReact(client);
    const { place, at } = placed(section(<Counter />));
    render(<place.Carrier />);
    const first = spot();
    at(first);
    click(button(first));
    at(first);
    expect(button(first)?.textContent).toBe("Count 1");

    const { doc } = otherDocument();
    const second = spot(doc);
    at(second);
    expect(first.innerHTML).toBe("");
    expect(stylesIn(document)).toEqual([]);
    expect(button(second)?.textContent).toBe("Count 0");
    expect(stylesIn(doc)).toEqual([CSS]);

    expect(at(null)).toBe("no-element");
    expect(second.innerHTML).toBe("");
    expect(stylesIn(doc)).toEqual([]);
  });

  it("leaves the element empty and tells nothing more once closed", () => {
    bindClientReact(portals);
    const { place, heard, at } = placed(section(<Counter />));
    render(<place.Carrier />);
    const element = spot();
    at(element);
    const before = heard.length;
    act(() => place.close());
    expect(element.innerHTML).toBe("");
    expect(stylesIn(document)).toEqual([]);
    expect(at(element)).toBe("no-element");
    expect(heard).toHaveLength(before);
  });

  it("sends an error to the boundary around the carrier, and draws again at a look", () => {
    silenced();
    bindClientReact(portals);
    const broken = { now: true };
    const Fragile = () => {
      if (broken.now) throw new Error("cannot draw");
      return <p>drawn</p>;
    };
    const { place, at } = placed(section(<Fragile />));
    const caught = vi.fn();
    class Around extends Component<{ children: ReactNode }, { failed: boolean }> {
      state = { failed: false };
      static getDerivedStateFromError = () => ({ failed: true });
      componentDidCatch(error: unknown) {
        caught(String(error));
      }
      render() {
        return this.state.failed ? (
          <button
            type="button"
            className="again"
            onClick={() => this.setState({ failed: false })}
          />
        ) : (
          this.props.children
        );
      }
    }
    const { container } = render(
      <Around>
        <place.Carrier />
      </Around>,
    );
    const element = spot();
    at(element);
    expect(caught).toHaveBeenCalledWith("Error: cannot draw");
    broken.now = false;
    click(container.querySelector(".again"));
    expect(at(element)).toBe("drawn");
    expect(element.textContent).toBe("drawn");
  });

  it("gives the section its own document, port and plugin id", () => {
    bindClientReact(portals);
    const moveTo = vi.fn(() => false);
    const seen: Array<string | null> = [];
    const Reader = () => {
      seen.push(useSh().pluginId);
      return <ShTextField id="n" label="Name" value="" autoFocus onChange={() => undefined} />;
    };
    const { place, at } = placed(section(<Reader />, { focus: { moveTo } }));
    render(
      <ShProvider pluginId="around">
        <place.Carrier />
      </ShProvider>,
    );
    const { doc } = otherDocument();
    const element = spot(doc);
    at(element);
    expect(new Set(seen)).toEqual(new Set(["placed"]));
    expect(moveTo).toHaveBeenCalledTimes(1);
    expect((moveTo.mock.calls as unknown[][])[0][0]).toHaveProperty("ownerDocument", doc);
  });
});
