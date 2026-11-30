import { act, useState } from "react";
import { describe, expect, it } from "vitest";
import { ShProvider, ShTextField, openShModal, useSh } from "../src";
import type { HostUiPort, ShLook } from "../src";
import { shKit } from "../src/vanilla";
import { render } from "./helpers";

// A host's forced look: one value for every plugin and a listener set, as the contract's fan-out.
function forcing() {
  let forced: unknown = null;
  const listeners = new Set<(look: ShLook | null) => void>();
  const look = {
    current: () => forced as ShLook | null,
    onChange(listener: (look: ShLook | null) => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
  const force = (next: unknown) =>
    act(() => {
      forced = next;
      for (const l of [...listeners]) l(next as ShLook | null);
    });
  return { ui: { look } satisfies HostUiPort, force, listeners };
}

function Read(props: { id: string }) {
  const { look, lookForced } = useSh();
  return (
    <output data-read={props.id}>{`${look ?? "unset"}/${lookForced ? "forced" : "own"}`}</output>
  );
}

function Field() {
  const [text, setText] = useState("typed");
  return <ShTextField id="name" label="Name" value={text} onChange={setText} />;
}

describe("Forced look", () => {
  it("draws every root in the forced look, in place, and gives each its own back", () => {
    const host = forcing();
    const { container } = render(
      <ShProvider pluginId="a" ui={host.ui} look="own">
        <Read id="outer" />
        <Field />
        <ShProvider pluginId="b" look="client">
          <Read id="inner" />
        </ShProvider>
      </ShProvider>,
    );
    const root = (id: string) => container.querySelector(`[data-sh-plugin='${id}']`);
    const attrs = (id: string) => [
      root(id)?.getAttribute("data-sh-look"),
      root(id)?.getAttribute("data-sh-look-forced"),
    ];
    const read = (id: string) => container.querySelector(`[data-read='${id}']`)?.textContent;
    const input = container.querySelector("input");
    input?.focus();
    expect(attrs("a")).toEqual(["own", null]);
    expect(attrs("b")).toEqual(["client", null]);
    expect(read("outer")).toBe("own/own");

    host.force("client");
    expect(attrs("a")).toEqual(["client", "client"]);
    expect(attrs("b")).toEqual(["client", "client"]);
    expect(read("outer")).toBe("client/forced");
    expect(read("inner")).toBe("client/forced");

    host.force("own");
    expect(attrs("b")).toEqual(["own", "own"]);
    expect(read("inner")).toBe("own/forced");
    expect(container.querySelector("input")).toBe(input);
    expect(input?.value).toBe("typed");
    expect(document.activeElement).toBe(input);

    host.force(null);
    expect(attrs("a")).toEqual(["own", null]);
    expect(attrs("b")).toEqual(["client", null]);
    expect(read("inner")).toBe("client/own");
  });

  it("reads anything but a look as none, and stops listening at unmount", () => {
    const host = forcing();
    const { container, unmount } = render(<ShProvider pluginId="a" ui={host.ui} look="own" />);
    host.force("Own");
    expect(container.firstElementChild?.getAttribute("data-sh-look")).toBe("own");
    expect(container.firstElementChild?.hasAttribute("data-sh-look-forced")).toBe(false);
    expect(host.listeners.size).toBe(1);
    unmount();
    expect(host.listeners.size).toBe(0);
  });

  it("keeps a root drawing when the host's subscription throws", () => {
    const ui: HostUiPort = {
      look: {
        current: () => "client",
        onChange: () => {
          throw new Error("disposed");
        },
      },
    };
    const { container } = render(<ShProvider pluginId="a" ui={ui} look="own" />);
    expect(container.firstElementChild?.getAttribute("data-sh-look")).toBe("client");
  });

  it("opens a dialog on the host's stack in the forced look", () => {
    const host = forcing();
    const shown: unknown[] = [];
    const ui: HostUiPort = { ...host.ui, dialogs: { open: (el) => void shown.push(el) } };
    host.force("own");
    const handle = openShModal({ ui, pluginId: "a", look: "client" }, <p>Body</p>);
    expect(handle).not.toBeNull();
    const { container } = render(<>{shown[0] as never}</>);
    const scopedRoot = container.querySelector("[data-sh-plugin='a']");
    expect(scopedRoot?.getAttribute("data-sh-look")).toBe("own");
    expect(scopedRoot?.getAttribute("data-sh-look-forced")).toBe("own");
  });

  it("lets a root without React take the forced look", () => {
    const kit = shKit((tag: string, props: Record<string, unknown> | null) => ({ tag, props }));
    expect(kit.root("a", { look: "own", forcedLook: "client" })).toMatchObject({
      props: { "data-sh-look": "client", "data-sh-look-forced": "client" },
    });
    expect(kit.root("a", { look: "own", forcedLook: null })).toMatchObject({
      props: { "data-sh-look": "own", "data-sh-look-forced": undefined },
    });
  });
});
