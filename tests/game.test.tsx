import { describe, expect, it, vi } from "vitest";
import { ShAchievementBar, ShLiveCount, ShNewBadge } from "../src/game";
import { click, render, withProvider } from "./helpers";

const marks = [
  { id: "a", name: "First flight", image: "a.png", achieved: true },
  { id: "c", name: "Collector", achieved: false, progress: 0.6 },
  { id: "d", name: "Secret", achieved: false },
];

describe("ShAchievementBar", () => {
  it("draws the title, the count and a bar filled to the share unlocked", () => {
    const { container } = render(
      withProvider(<ShAchievementBar label="Achievements" unlocked={11} total={44} />),
    );
    const bar = container.querySelector(".sh-achievement-bar") as HTMLElement;
    expect(bar.dataset.shLook).toBe("own");
    expect(bar.querySelector(".sh-achievement-bar__count")?.textContent).toBe("11/44");
    const track = bar.querySelector("[role='progressbar']") as HTMLElement;
    expect(track.getAttribute("aria-valuenow")).toBe("11");
    expect(track.getAttribute("aria-valuemax")).toBe("44");
    expect(track.style.getPropertyValue("--sh-fill")).toBe("25%");
    expect(bar.querySelector(".sh-achievement-bar__marks")).toBeNull();
  });

  it("holds the count within the total and takes the caller's words for it", () => {
    const { container } = render(
      withProvider(
        <ShAchievementBar label="Achievements" unlocked={50} total={35} countText="All 35" />,
      ),
    );
    const track = container.querySelector("[role='progressbar']") as HTMLElement;
    expect(track.getAttribute("aria-valuenow")).toBe("35");
    expect(track.getAttribute("aria-valuetext")).toBe("All 35");
    expect(track.style.getPropertyValue("--sh-fill")).toBe("100%");
  });

  it("shows the marks, the locked ones with their own progress", () => {
    const { container } = render(
      withProvider(<ShAchievementBar label="Achievements" unlocked={1} total={3} marks={marks} />),
    );
    const shown = Array.from(container.querySelectorAll(".sh-achievement-bar__mark"));
    expect(shown.map((m) => m.getAttribute("aria-label"))).toEqual([
      "First flight",
      "Collector",
      "Secret",
    ]);
    expect((shown[0] as HTMLElement).dataset.shAchieved).toBe("true");
    expect(shown[0]?.querySelector("img")?.getAttribute("src")).toBe("a.png");
    const progress = shown[1]?.querySelector(".sh-achievement-bar__mark-progress") as HTMLElement;
    expect(progress.style.getPropertyValue("--sh-fill")).toBe("60%");
    expect(shown[2]?.querySelector(".sh-achievement-bar__mark-progress")).toBeNull();
  });

  it("puts the client's class names beside its own for the native look", () => {
    const { container } = render(
      withProvider(
        <ShAchievementBar
          label="Achievements"
          unlocked={1}
          total={3}
          marks={marks}
          native={{ root: "cR", track: "cT", fill: "cF", icon: "cI" }}
        />,
      ),
    );
    const bar = container.querySelector(".sh-achievement-bar") as HTMLElement;
    expect(bar.dataset.shLook).toBe("native");
    expect(bar.classList.contains("cR")).toBe(true);
    expect(bar.querySelector(".sh-achievement-bar__track")?.classList.contains("cT")).toBe(true);
    expect(bar.querySelector(".sh-achievement-bar__fill")?.classList.contains("cF")).toBe(true);
    expect(bar.querySelector(".sh-achievement-bar__mark")?.classList.contains("cI")).toBe(true);
    expect(bar.querySelector(".sh-achievement-bar__label")?.className).toBe(
      "sh-achievement-bar__label",
    );
  });

  it("is a focus stop only with an action", () => {
    const open = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShAchievementBar label="A" unlocked={1} total={2} onActivate={open} />
          <ShAchievementBar label="B" unlocked={1} total={2} />
        </>,
      ),
    );
    const [withAction, without] = Array.from(
      container.querySelectorAll<HTMLElement>(".sh-achievement-bar"),
    );
    expect(withAction?.tabIndex).toBe(0);
    expect(without?.hasAttribute("tabindex")).toBe(false);
    click(withAction);
    expect(open).toHaveBeenCalledTimes(1);
  });
});

describe("ShLiveCount", () => {
  it("shows the number in a short form with its label and trend", () => {
    const { container } = render(
      withProvider(<ShLiveCount label="Playing now" count={4512} trend="up" locale="en" />),
    );
    const mark = container.querySelector(".sh-live-count") as HTMLElement;
    expect(mark.getAttribute("aria-label")).toBe("Playing now: 4.5K");
    expect(mark.dataset.shTrend).toBe("up");
    expect(mark.querySelector(".sh-live-count__value")?.textContent).toBe("4.5K");
    expect(mark.querySelector(".sh-live-count__trend")).not.toBeNull();
  });

  it("writes the number the caller's way and draws nothing without one", () => {
    const { container } = render(
      withProvider(
        <>
          <ShLiveCount label="Playing now" count={87} format={(n) => `${n} online`} />
          <ShLiveCount label="Playing now" />
          <ShLiveCount label="Playing now" count={-1} />
          <ShLiveCount label="Playing now" count={Number.NaN} />
        </>,
      ),
    );
    const shown = container.querySelectorAll(".sh-live-count");
    expect(shown).toHaveLength(1);
    expect(shown[0]?.textContent).toBe("87 online");
    expect(shown[0]?.querySelector(".sh-live-count__trend")).toBeNull();
  });
});

describe("ShAchievementBar for the QuickLayer's cards", () => {
  const mixed = [
    { id: "a", name: "First flight", achieved: true },
    { id: "b", name: "Tidewater", achieved: true },
    { id: "c", name: "Collector", achieved: false, progress: 0.25 },
    { id: "d", name: "Hidden achievement", achieved: false, hidden: true, progress: 0.5 },
  ];

  it("parts the unlocked icons from the locked ones and draws a hidden one as a question mark", () => {
    const { container } = render(
      withProvider(
        <ShAchievementBar
          label="Achievements"
          unlocked={2}
          total={35}
          marks={mixed}
          hint="Last 2 you got, then the closest"
        />,
      ),
    );
    const row = container.querySelector(".sh-achievement-bar__marks") as HTMLElement;
    expect(Array.from(row.children, (el) => el.className)).toEqual([
      "sh-achievement-bar__mark",
      "sh-achievement-bar__mark",
      "sh-achievement-bar__divider",
      "sh-achievement-bar__mark",
      "sh-achievement-bar__mark",
    ]);
    const hidden = row.querySelector("[data-sh-hidden]") as HTMLElement;
    expect(hidden.getAttribute("aria-label")).toBe("Hidden achievement");
    expect(hidden.textContent).toBe("?");
    expect(hidden.querySelector(".sh-achievement-bar__mark-progress")).toBeNull();
    expect(container.querySelector(".sh-achievement-bar__hint")?.textContent).toBe(
      "Last 2 you got, then the closest",
    );
  });

  it("puts the icons first and the count at the end in the strip layout, with no hint", () => {
    const { container } = render(
      withProvider(
        <ShAchievementBar
          label="Achievements"
          unlocked={2}
          total={35}
          marks={mixed}
          hint="not shown"
          layout="strip"
        />,
      ),
    );
    const bar = container.querySelector(".sh-achievement-bar") as HTMLElement;
    expect(bar.dataset.shLayout).toBe("strip");
    expect(bar.firstElementChild?.className).toBe("sh-achievement-bar__row");
    expect(bar.lastElementChild?.className).toBe("sh-achievement-bar__end");
    expect(bar.querySelector(".sh-achievement-bar__end [role='progressbar']")).not.toBeNull();
    expect(bar.querySelector(".sh-achievement-bar__hint")).toBeNull();
    expect(bar.getAttribute("aria-label")).toBe("Achievements");
  });
});

describe("ShNewBadge", () => {
  it("draws the caller's word on the badge, with no focus stop", () => {
    const { container } = render(withProvider(<ShNewBadge label="New" />));
    const badge = container.querySelector(".sh-new-badge") as HTMLElement;
    expect(badge.textContent).toBe("New");
    expect(badge.tabIndex).toBe(-1);
    expect(badge.closest("[data-sh-plugin]")).not.toBeNull();
  });
});
