import * as React from "react";
import type { ReactElement } from "react";
import { act } from "react";
import * as ReactDOM from "react-dom";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import {
  bindClientReact,
  bindHostReact,
  bindHostReactDom,
  createElement,
  createHostRoot,
  createPortal,
  useState,
} from "../src/host-react";
import { render } from "./helpers";

afterEach(() => {
  bindHostReact(null);
  bindHostReactDom(null);
});

const page = (dom: Partial<typeof ReactDOM> & { createRoot?: typeof createRoot }) => ({
  react: () => React,
  dom: () => ({ createPortal: ReactDOM.createPortal, ...dom }),
});

function Counter() {
  const [count] = useState(3) as [number];
  return createElement("b", null, String(count));
}

describe("React stand-in on the client page's React", () => {
  it("binds nothing when the page has no React or no ReactDOM", () => {
    expect(bindClientReact({ react: () => undefined, dom: () => undefined })).toBe(false);
    expect(bindClientReact({ react: () => React, dom: () => undefined })).toBe(false);
    expect(() => useState(1)).toThrow("call bindHostReact");
    expect(() => createPortal(null, document.body)).toThrow("no ReactDOM is bound");
  });

  it("keeps the ReactDOM while the same React is bound again, and drops it with another", () => {
    const beside = document.createElement("div");
    expect(bindClientReact(page({}))).toBe(true);
    bindHostReact(React);
    expect(createHostRoot(beside)).toBeUndefined();
    bindHostReact({ ...React });
    expect(() => createHostRoot(beside)).toThrow("no ReactDOM is bound");
  });

  it("draws in a root of its own where the page's ReactDOM makes roots", () => {
    const early = createElement("i", null, "early");
    expect(bindClientReact(page({ createRoot }))).toBe(true);
    const container = document.createElement("div");
    const root = createHostRoot(container);
    act(() => root?.render(createElement("p", null, createElement(Counter), early)));
    expect(container.innerHTML).toBe("<p><b>3</b><i>early</i></p>");
    act(() => root?.unmount());
    expect(container.innerHTML).toBe("");
  });

  it("makes no root where the page's ReactDOM has none, and draws by portal", () => {
    expect(bindClientReact(page({}))).toBe(true);
    const beside = document.createElement("div");
    expect(createHostRoot(beside)).toBeUndefined();
    const Shown = () => createPortal(createElement(Counter), beside);
    render(createElement(Shown) as ReactElement);
    expect(beside.innerHTML).toBe("<b>3</b>");
  });
});
