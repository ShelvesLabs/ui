import { act, useState } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/gallery";
import { ShCarousel, ShImageViewer } from "../src/gallery";
import {
  BUTTON_CODES,
  click,
  createMockFocusable,
  key,
  press,
  render,
  withProvider,
} from "./helpers";
import type { Recorded } from "./helpers";

type Handler = (e: ReturnType<typeof press>["event"]) => boolean;

describe("Gallery", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual(["ShCarousel", "ShImageViewer"]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });
});

describe("Carousel", () => {
  function Games(p: { start?: number }) {
    const [page, setPage] = useState(p.start ?? 0);
    return (
      <ShCarousel
        perPage={2}
        page={page}
        onPageChange={setPage}
        label="Recently played"
        positionText={`Page ${page + 1} of 3`}
        previousLabel="Previous page"
        nextLabel="Next page"
      >
        {["a", "b", "c", "d", "e"].map((id) => (
          <button key={id} type="button" data-item={id}>
            {id}
          </button>
        ))}
      </ShCarousel>
    );
  }

  const shown = (c: HTMLElement) =>
    Array.from(c.querySelectorAll(".sh-carousel__track [data-item]"), (el) => el.textContent);

  it("shows a page of items with dots for the pages, the buttons turning it", () => {
    const { container } = render(withProvider(<Games />));
    const region = container.querySelector(".sh-carousel") as HTMLElement;
    expect(region.getAttribute("role")).toBe("region");
    expect(region.getAttribute("aria-label")).toBe("Recently played");
    expect(shown(container)).toEqual(["a", "b"]);
    const track = container.querySelector(".sh-carousel__track") as HTMLElement;
    expect(track.style.getPropertyValue("--sh-per-page")).toBe("2");
    expect(container.querySelector(".sh-slide-strip")?.getAttribute("data-sh-variant")).toBe(
      "dots",
    );
    expect(container.querySelectorAll(".sh-slide-strip__part")).toHaveLength(3);
    const [back, next] = Array.from(container.querySelectorAll<HTMLElement>(".sh-circle-btn"));
    expect(back.getAttribute("aria-disabled")).toBe("true");
    click(next);
    click(next);
    expect(shown(container)).toEqual(["e"]);
    expect(container.querySelector("[aria-live='polite']")?.textContent).toBe("Page 3 of 3");
    expect(next.getAttribute("aria-disabled")).toBe("true");
  });

  it("turns with L1 and R1 through the host and gives the focus to the new page's first item", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const moveTo = vi.fn(() => true);
    const { container } = render(
      withProvider(<Games start={1} />, {
        focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES, moveTo },
      }),
    );
    const region = () => calls.filter((c) => c.className === "sh-carousel").pop() as Recorded;
    expect(region().actionDescriptionMap).toEqual({
      [BUTTON_CODES.BUMPER_LEFT]: "Previous page",
      [BUTTON_CODES.BUMPER_RIGHT]: "Next page",
    });
    act(() => {
      (region().onButtonDown as Handler)(press(BUTTON_CODES.BUMPER_RIGHT).event);
    });
    expect(shown(container)).toEqual(["e"]);
    expect(moveTo).toHaveBeenLastCalledWith(container.querySelector("[data-item='e']"));
    expect((region().onButtonDown as Handler)(press(BUTTON_CODES.BUMPER_RIGHT).event)).toBe(false);
  });
});

describe("Image viewer", () => {
  const transform = (c: HTMLElement) =>
    (c.querySelector("img") as HTMLImageElement).style.transform;

  it("fits the image, named by its label, and zooms in and back with A or a click", () => {
    const { container } = render(
      withProvider(<ShImageViewer src="shot.png" label="Screenshot of Hades" zoom={3} />),
    );
    const viewer = container.querySelector(".sh-image-viewer") as HTMLElement;
    expect(container.querySelector("img")?.getAttribute("alt")).toBe("Screenshot of Hades");
    expect(transform(container)).toBe("");
    expect(key(viewer, "ArrowRight").defaultPrevented).toBe(false);
    key(viewer, "Enter");
    expect(viewer.dataset.shZoomed).toBe("true");
    expect(transform(container)).toBe("scale(3) translate(0%, 0%)");
    click(viewer);
    expect(transform(container)).toBe("");
  });

  it("pans with the D-pad while zoomed in, and lets the press go at the image's edge", () => {
    const { container } = render(withProvider(<ShImageViewer src="shot.png" label="Screenshot" />));
    const viewer = container.querySelector(".sh-image-viewer") as HTMLElement;
    key(viewer, "Enter");
    key(viewer, "ArrowRight");
    key(viewer, "ArrowUp");
    expect(transform(container)).toBe("scale(2) translate(-10%, 10%)");
    key(viewer, "ArrowRight");
    key(viewer, "ArrowRight");
    expect(transform(container)).toBe("scale(2) translate(-25%, 10%)");
    expect(key(viewer, "ArrowRight").defaultPrevented).toBe(false);
    expect(key(viewer, "ArrowLeft").defaultPrevented).toBe(true);
  });

  it("closes with B and gives A's footer text for each state through the host", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onCancel = vi.fn();
    render(
      withProvider(
        <ShImageViewer
          src="shot.png"
          label="Screenshot"
          onCancel={onCancel}
          zoomLabel="Zoom in"
          fitLabel="Fit"
        />,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const viewer = () =>
      calls.filter((c) => String(c.className).includes("sh-image-viewer")).pop() as Recorded;
    expect(viewer().onOKActionDescription).toBe("Zoom in");
    act(() => (viewer().onActivate as () => void)());
    expect(viewer().onOKActionDescription).toBe("Fit");
    (viewer().onCancelButton as () => void)();
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
