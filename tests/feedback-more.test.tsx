import { describe, expect, it } from "vitest";
import { ShBanner, ShProgress, ShRow, ShSection, ShSpinner } from "../src";
import { render, withProvider } from "./helpers";

describe("Sections", () => {
  it("draws each look, with the ring beside the title while it loads", () => {
    const { container } = render(
      withProvider(
        <>
          <ShSection title="Quick" />
          <ShSection title="Display" variant="page" loading loadingLabel="Loading" />
          <ShSection title="Downloads" variant="list" count={3} loading />
          <ShSection title="Achievements" variant="detail" aside={<p>side</p>}>
            <ShRow label="First" />
          </ShSection>
        </>,
      ),
    );
    const [panel, page, list, detail] = Array.from(container.querySelectorAll(".sh-section"));
    expect(panel.hasAttribute("data-sh-variant")).toBe(false);
    expect(page.getAttribute("data-sh-variant")).toBe("page");
    const header = page.querySelector(".sh-section__header") as HTMLElement;
    expect(Array.from(header.children, (c) => c.className)).toEqual([
      "sh-section__title",
      "sh-spinner",
    ]);
    expect(header.querySelector(".sh-spinner")?.getAttribute("aria-label")).toBe("Loading");
    expect(header.querySelector(".sh-spinner")?.getAttribute("data-sh-size")).toBe("xs");
    const line = list.querySelector(".sh-section__header") as HTMLElement;
    expect(Array.from(line.children, (c) => c.className)).toEqual([
      "sh-section__title",
      "sh-spinner",
      "sh-count",
      "sh-hairline",
    ]);
    expect(line.querySelector(".sh-spinner")?.getAttribute("aria-hidden")).toBe("true");
    expect(detail.getAttribute("data-sh-variant")).toBe("detail");
    expect(detail.querySelector(".sh-section__body .sh-row")).not.toBeNull();
    expect(detail.querySelector(".sh-section__aside")?.textContent).toBe("side");
    expect(panel.querySelector(".sh-spinner, .sh-hairline, .sh-section__detail")).toBeNull();
  });

  it("keeps the aside to the detail look", () => {
    const { container } = render(withProvider(<ShSection title="T" aside={<p>side</p>} />));
    expect(container.querySelector(".sh-section__aside")).toBeNull();
  });
});

describe("Warning box", () => {
  it("puts the caller's icon at the start, the text and action beside it", () => {
    const { container } = render(
      withProvider(
        <ShBanner
          state="warning"
          icon={<i data-icon="" />}
          title="Low space"
          action={{ label: "Free up", onActivate: () => undefined }}
        >
          2 GB left
        </ShBanner>,
      ),
    );
    const banner = container.querySelector(".sh-banner") as HTMLElement;
    expect(Array.from(banner.children, (c) => c.className)).toEqual([
      "sh-banner__icon",
      "sh-banner__content",
    ]);
    expect(banner.querySelector(".sh-banner__icon [data-icon]")).not.toBeNull();
    const content = banner.querySelector(".sh-banner__content") as HTMLElement;
    expect(content.querySelector(".sh-banner__title")?.textContent).toBe("Low space");
    expect(content.querySelector(".sh-banner__body")?.textContent).toBe("2 GB left");
    expect(content.querySelectorAll("button")).toHaveLength(1);
  });
});

describe("Loading", () => {
  it("draws the ring in four sizes, the medium one by default", () => {
    const { container } = render(
      withProvider(
        <>
          <ShSpinner size="xs" />
          <ShSpinner size="sm" />
          <ShSpinner />
          <ShSpinner size="lg" />
        </>,
      ),
    );
    expect(
      Array.from(container.querySelectorAll(".sh-spinner"), (s) => s.getAttribute("data-sh-size")),
    ).toEqual(["xs", "sm", null, "lg"]);
  });

  it("puts the caller's status and time left above the bar", () => {
    const { container } = render(
      withProvider(
        <>
          <ShProgress label="Download" value={40} status="Downloading 3 of 10" timeLeft="2 min" />
          <ShProgress label="Plain" value={10} />
        </>,
      ),
    );
    const line = container.querySelector(".sh-progress-line") as HTMLElement;
    expect(line.querySelector(".sh-progress__status")?.textContent).toBe(
      "Downloading 3 of 10" + "2 min",
    );
    expect(line.querySelector(".sh-progress__time")?.textContent).toBe("2 min");
    expect(line.querySelector("[role='progressbar']")?.getAttribute("aria-valuenow")).toBe("40");
    expect(container.querySelectorAll(".sh-progress-line")).toHaveLength(1);
    expect(container.querySelectorAll("[role='progressbar']")).toHaveLength(2);
  });
});
