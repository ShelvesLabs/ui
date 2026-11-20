import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { ShNotesBox } from "../src/client";
import { click, readCss, render, withProvider } from "./helpers";

const NOTES = ["# 1.2.0", "", "Faster start.", "", "- Fixed the shelf order", "- New icons"].join(
  "\n",
);

describe("Notes box", () => {
  it("shows the date, the title and the start of the notes as one stop", () => {
    const onActivate = vi.fn();
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    const { container } = render(
      withProvider(
        <ShNotesBox
          title="Version 1.2.0"
          date="Nov 18"
          notes={NOTES}
          height={96}
          onActivate={onActivate}
        />,
      ),
    );
    const box = container.querySelector(".sh-notes-box") as HTMLElement;
    expect(box.querySelector(".sh-notes-box__date")?.textContent).toBe("Nov 18");
    expect(box.querySelector(".sh-notes-box__title")?.textContent).toBe("Version 1.2.0");
    const body = box.querySelector(".sh-notes-box__body") as HTMLElement;
    expect(body.style.getPropertyValue("--sh-cut")).toBe("96px");
    expect(body.querySelector(".sh-notes")?.textContent).toContain("Faster start.");
    expect(box.getAttribute("role")).toBe("button");
    expect(box.querySelectorAll("[tabindex], button, a")).toHaveLength(0);
    click(box);
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(open).not.toHaveBeenCalled();
    open.mockRestore();
  });

  it("draws the body through the client's rich text when the host lends it", () => {
    const seen: string[] = [];
    const RichText = (p: { text: string; children?: ReactNode }) => {
      seen.push(p.text);
      return <div data-member="text.RichText" />;
    };
    const { container } = render(
      withProvider(
        <ShNotesBox title="Version 1.2.0" notes={NOTES} height={80} onActivate={() => undefined} />,
        { text: { RichText } },
      ),
    );
    expect(container.querySelector(".sh-notes-box__body [data-member]")).not.toBeNull();
    expect(container.querySelector(".sh-notes")).toBeNull();
    expect(seen[0]).toContain("[p]Faster start.[/p]");
    expect(container.querySelector(".sh-notes-box__date")).toBeNull();
  });

  it("cuts the body with a fade at the caller's height, on the client's row panel", () => {
    const base = readCss("base.css");
    expect(base).toMatch(
      /\.sh-notes-box \{[^}]*padding: 10px 15px;[^}]*background: var\(--sh-row-panel\);/,
    );
    expect(base).toMatch(
      /\.sh-notes-box__body \{\s*max-height: var\(--sh-cut\); overflow: hidden;\s*mask-image: linear-gradient\(to bottom, #000 calc\(100% - 24px\), transparent\);/,
    );
  });
});
