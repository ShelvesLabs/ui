import { describe, expect, it, vi } from "vitest";
import { ShMediaCard, ShResultRow, ShShelf, ShTileGrid, ShTag } from "../src";
import { act } from "react";
import { click, readCss, render, withProvider } from "./helpers";

const base = readCss("base.css");

describe("Media cards", () => {
  it("draws each size with its art ratio and the title under the wide ones", () => {
    const { container } = render(
      withProvider(
        <>
          <ShMediaCard title="Cover" art="a.png" />
          <ShMediaCard title="Square" size="square" />
          <ShMediaCard title="Wide" size="wide" caption="2 h played" />
          <ShMediaCard title="Featured" size="featured" titleBelow={false} />
        </>,
      ),
    );
    const cards = Array.from(container.querySelectorAll<HTMLElement>(".sh-media-card"));
    expect(cards.map((c) => c.getAttribute("data-sh-size"))).toEqual([
      "cover",
      "square",
      "wide",
      "featured",
    ]);
    expect(cards.map((c) => c.querySelector(".sh-art-box")?.getAttribute("data-sh-ratio"))).toEqual(
      ["portrait", "square", "landscape", "landscape"],
    );
    expect(cards.map((c) => c.querySelector(".sh-media-card__title")?.textContent ?? null)).toEqual(
      [null, null, "Wide", null],
    );
    expect(cards[2].querySelector(".sh-media-card__caption")?.textContent).toBe("2 h played");
    expect(cards[0].getAttribute("aria-label")).toBe("Cover");
  });

  it("puts badges and an icon over the art and a body with a description and tags", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <ShMediaCard
          title="Clock"
          size="wide"
          badges={<ShTag tone="ok" label="Installed" />}
          icon={<span className="tile" />}
          description="A clock in the corner"
          tags={<ShTag label="tool" />}
          onActivate={onActivate}
        />,
      ),
    );
    const card = container.querySelector(".sh-media-card") as HTMLElement;
    expect(card.querySelector(".sh-art-box__badges")?.textContent).toBe("Installed");
    expect(card.querySelector(".sh-media-card__icon .tile")).not.toBeNull();
    const body = card.querySelector(".sh-media-card__body") as HTMLElement;
    expect(body.querySelector(".sh-media-card__desc")?.textContent).toBe("A clock in the corner");
    expect(body.querySelector(".sh-media-card__tags")?.textContent).toBe("tool");
    click(card);
    expect(onActivate).toHaveBeenCalledTimes(1);
  });

  it("draws a fill where there is no image, with the title under the art and not over it", () => {
    const { container } = render(
      withProvider(
        <>
          <ShMediaCard
            title="Clock"
            size="wide"
            fill="linear-gradient(135deg, #234, #012)"
            icon={<span className="tile" />}
            badges={<ShTag label="Installed" />}
            description="A clock in the corner"
            tags={<ShTag label="tool" />}
          />
          <ShMediaCard title="Broken" size="wide" art="missing.png" fill="#234" />
          <ShMediaCard title="Cover" fill="#345" />
          <ShMediaCard title="Plain" size="wide" />
        </>,
      ),
    );
    const [entry, broken, cover, plain] = Array.from(
      container.querySelectorAll<HTMLElement>(".sh-media-card"),
    );
    const frame = (card: HTMLElement) => card.querySelector(".sh-art-box__frame") as HTMLElement;
    expect(frame(entry).style.getPropertyValue("--sh-art-fill")).toBe(
      "linear-gradient(135deg, #234, #012)",
    );
    expect(entry.querySelector(".sh-art-box__title")).toBeNull();
    expect(entry.querySelector(".sh-media-card__title")?.textContent).toBe("Clock");
    expect(entry.querySelector(".sh-media-card__body .sh-media-card__desc")).not.toBeNull();

    act(() => {
      broken.querySelector("img")?.dispatchEvent(new Event("error"));
    });
    expect(broken.querySelector("img")).toBeNull();
    expect(frame(broken).style.getPropertyValue("--sh-art-fill")).toBe("#234");
    expect(broken.querySelector(".sh-art-box__title")).toBeNull();

    expect(cover.querySelector(".sh-art-box__title")?.textContent).toBe("Cover");
    expect(frame(plain).getAttribute("style")).toBeNull();
    expect(plain.querySelector(".sh-art-box__title")?.textContent).toBe("Plain");
    expect(base).toMatch(
      /\.sh-art-box__frame \{[^}]*background: var\(--sh-art-fill, var\(--sh-look-page-bg, var\(--sh-page-bg\)\)\);/,
    );
  });

  it("takes its width in a shelf from the item height, and two columns in a grid", () => {
    const { container } = render(
      withProvider(
        <>
          <ShShelf itemHeight={150}>
            <ShMediaCard title="A" />
          </ShShelf>
          <ShShelf>
            <ShMediaCard title="B" />
          </ShShelf>
          <ShTileGrid>
            <ShMediaCard title="C" size="featured" />
          </ShTileGrid>
          <ShTileGrid minWidth={300}>
            <ShMediaCard title="D" size="featured" />
          </ShTileGrid>
        </>,
      ),
    );
    const [given, plain] = Array.from(container.querySelectorAll<HTMLElement>(".sh-shelf"));
    expect(given.style.getPropertyValue("--sh-shelf-h")).toBe("150px");
    expect(plain.style.getPropertyValue("--sh-shelf-h")).toBe("");
    expect(base).toMatch(
      /\.sh-shelf__items > \.sh-media-card \{ width: calc\(var\(--sh-shelf-h\) \* \(var\(--sh-card-ratio\)\)\); \}/,
    );
    expect(base).toMatch(
      /@container sh-grid \(min-width: 368px\) \{\s*:where\(\[data-sh-plugin\]\) \.sh-tile-grid > \.sh-media-card\[data-sh-size="featured"\] \{ grid-column: span 2; \}/,
    );
    const [, custom] = Array.from(container.querySelectorAll(".sh-tile-grid"));
    expect(custom?.getAttribute("data-sh-tile-min")).toBe("custom");
    expect(base).toMatch(
      /\.sh-tile-grid\[data-sh-tile-min\] > \[data-sh-size="featured"\] \{ grid-column: 1 \/ -1; \}/,
    );
  });

  it("draws a result row's art in the ratio asked", () => {
    const { container } = render(
      withProvider(
        <>
          <ShResultRow title="A" />
          <ShResultRow title="B" artRatio="portrait" />
          <ShResultRow title="C" artRatio="square" />
        </>,
      ),
    );
    expect(
      Array.from(container.querySelectorAll(".sh-result-row .sh-art-box"), (a) =>
        a.getAttribute("data-sh-ratio"),
      ),
    ).toEqual(["landscape", "portrait", "square"]);
  });
});
