import * as React from "react";
import type { ReactElement } from "react";
import * as jsxRuntime from "react/jsx-runtime";
import { afterEach, describe, expect, it, vi } from "vitest";
import standIn, {
  Children,
  Component,
  PureComponent,
  bindHostReact,
  createContext,
  createElement,
  forwardRef,
  memo,
  useContext,
  useState,
} from "../src/host-react";
import { Fragment, jsx, jsxs } from "../src/host-react/jsx-runtime";
import { click, render } from "./helpers";

afterEach(() => bindHostReact(null));

const drawn = (element: unknown) => render(element as ReactElement).container;

describe("React stand-in", () => {
  it("fails with a hint while no React is bound", () => {
    expect(() => useState(1)).toThrow("call bindHostReact(host.React) at boot");
    expect(standIn.version).toBe("");
    expect(Fragment).toBe(React.Fragment);
  });

  it("makes what a module built early on the host's React at its first use", () => {
    // What a library and a plugin do while they are evaluated, before any React is bound.
    const Theme = createContext("default") as { Provider: unknown };
    const Label = memo(
      forwardRef((p: { text: string }, ref: unknown) => createElement("b", { ref }, p.text)),
    );
    const icon = jsx("path", { d: "M0 0" });
    const note = createElement("i", null, "early");
    const host = { ...React, memo: vi.fn(React.memo) };
    bindHostReact(host);
    expect(host.memo).not.toHaveBeenCalled();

    const Reader = (p: { mark: unknown }) =>
      jsxs("span", {
        "data-theme": useContext(Theme),
        children: [p.mark, jsx(Label, { text: "x" }, "label"), note],
      });
    const ref = React.createRef<HTMLElement>();
    const container = drawn(
      createElement(Theme.Provider, { value: "dark" }, jsx(Reader, { mark: icon, ref })),
    );
    const span = container.querySelector("span");
    expect(span?.getAttribute("data-theme")).toBe("dark");
    expect(span?.querySelector("path")?.getAttribute("d")).toBe("M0 0");
    expect(span?.querySelector("b")?.textContent).toBe("x");
    expect(span?.querySelector("i")?.textContent).toBe("early");
    expect(host.memo).toHaveBeenCalledTimes(1);

    const one = jsx("g", { children: icon }) as { props: { children: unknown } };
    const two = jsx("g", { mark: icon }) as { props: { mark: unknown } };
    expect(one.props.children).toBe(two.props.mark);
    expect(React.isValidElement(one.props.children)).toBe(true);

    // Once bound, a call goes straight to the host's React.
    memo(() => null);
    expect(host.memo).toHaveBeenCalledTimes(2);
  });

  it("lets a class declared early extend React's own class", () => {
    const Base = Component as unknown as typeof React.Component;
    class Counter extends Base<object, { count: number }> {
      state = { count: 0 };
      render() {
        const more = () => this.setState({ count: this.state.count + 1 });
        return createElement("button", { onClick: more }, String(this.state.count)) as ReactElement;
      }
    }
    class Boundary extends Base<{ children?: unknown }, { failed: boolean }> {
      state = { failed: false };
      static getDerivedStateFromError() {
        return { failed: true };
      }
      render() {
        const failed = createElement("em", null, "failed") as ReactElement;
        return this.state.failed ? failed : (this.props.children as ReactElement);
      }
    }
    const Broken = () => {
      throw new Error("broken");
    };
    bindHostReact(React);
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const container = drawn(
      createElement(
        "div",
        null,
        createElement(Counter),
        createElement(Boundary, null, createElement(Broken)),
      ),
    );
    errors.mockRestore();
    click(container.querySelector("button"));
    expect(container.querySelector("button")?.textContent).toBe("1");
    expect(container.querySelector("em")?.textContent).toBe("failed");
  });

  it("lets a pure class declared early skip a draw with the same props", () => {
    const Base = PureComponent as unknown as typeof React.PureComponent;
    const draws = vi.fn();
    class Label extends Base<{ text: string }> {
      render() {
        draws();
        return createElement("b", null, this.props.text) as ReactElement;
      }
    }
    bindHostReact(React);
    const view = render(createElement(Label, { text: "a" }) as ReactElement);
    view.rerender(createElement(Label, { text: "a" }) as ReactElement);
    expect(draws).toHaveBeenCalledTimes(1);
    view.rerender(createElement(Label, { text: "b" }) as ReactElement);
    expect(view.container.textContent).toBe("b");
    expect(draws).toHaveBeenCalledTimes(2);
  });

  it("keeps what it made when the same React is bound again, and makes it anew on another", () => {
    const Theme = createContext("default") as { Provider: unknown };
    const Reader = () => createElement("i", null, useContext(Theme));
    const tree = () =>
      drawn(createElement(Theme.Provider, { value: "dark" }, createElement(Reader))).textContent;
    const first = { ...React, createContext: vi.fn(React.createContext) };
    bindHostReact(first);
    expect(tree()).toBe("dark");
    bindHostReact(first);
    expect(tree()).toBe("dark");
    expect(first.createContext).toHaveBeenCalledTimes(1);

    const second = { ...React, createContext: vi.fn(React.createContext) };
    bindHostReact(second);
    expect(tree()).toBe("dark");
    expect(second.createContext).toHaveBeenCalledTimes(1);
  });

  it("draws through the host's JSX runtime when it has one, its element factory otherwise", () => {
    const runtime = { ...jsxRuntime, jsx: vi.fn(jsxRuntime.jsx), jsxs: vi.fn(jsxRuntime.jsxs) };
    bindHostReact(React, runtime);
    expect(
      drawn(jsxs("p", { children: [jsx("i", { children: "a" }, "1"), "b"] })).textContent,
    ).toBe("ab");
    expect([runtime.jsx.mock.calls.length, runtime.jsxs.mock.calls.length]).toEqual([1, 1]);

    bindHostReact(React);
    const list = jsx(Fragment, { children: [jsx("i", { children: "a" }, "1"), "b"] });
    expect(drawn(list).textContent).toBe("ab");
    expect((jsx("i", { children: "a" }, "k") as { key: unknown }).key).toBe("k");
    expect(runtime.jsx).toHaveBeenCalledTimes(1);
  });

  it("answers a default import with the same members", () => {
    bindHostReact(React);
    expect(standIn.useState).toBe(useState);
    expect(standIn.createElement).toBe(createElement);
    expect(standIn.version).toBe(React.version);
    expect(Children.count([1, 2])).toBe(2);
    expect(standIn.createRef()).toEqual({ current: null });
  });
});
