import { describe, expect, it, vi } from "vitest";
import { ShErrorGuard, ShSkeleton, ShSteps, ShVerdict } from "../src";
import { click, createMockFocusable, readCss, render, silenced, withProvider } from "./helpers";

const STEPS = [
  { id: "choose", label: "Choose" },
  { id: "review", label: "Review" },
  { id: "done", label: "Done" },
];

function Throws(p: { fail: { now: boolean } }) {
  if (p.fail.now) throw new Error("no shelves");
  return <span className="drawn">shelves</span>;
}

describe("Verdicts, skeletons, error guards and steps", () => {
  it("writes a verdict's words beside its toned icon, a stop only with an action", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShVerdict icon="✓" label="Verified" tone="ok" detail="Plays well" />
          <ShVerdict icon="◎" label="Full controller support" onActivate={onActivate} />
        </>,
        { focus: { FocusTarget: MockFocusable } },
      ),
    );
    const verdicts = container.querySelectorAll(".sh-verdict");
    expect(verdicts[0]?.getAttribute("data-sh-tone")).toBe("ok");
    expect(verdicts[0]?.textContent).toBe("✓VerifiedPlays well");
    expect(verdicts[0]?.querySelector(".sh-verdict__icon")?.getAttribute("aria-hidden")).toBe(
      "true",
    );
    expect(verdicts[1]?.getAttribute("data-sh-tone")).toBe("neutral");
    expect(calls.filter((c) => String(c.className).includes("sh-verdict"))).toHaveLength(1);
    click(verdicts[1] ?? null);
    expect(onActivate).toHaveBeenCalledOnce();
  });

  it("hides every skeleton from assistive technology and pulses it in the stylesheet only", () => {
    const { container } = render(
      withProvider(
        <>
          <ShSkeleton lines={4} />
          <ShSkeleton shape="row" />
          <ShSkeleton shape="block" ratio={2 / 3} />
        </>,
      ),
    );
    const skeletons = container.querySelectorAll(".sh-skeleton");
    expect([...skeletons].map((s) => s.getAttribute("aria-hidden"))).toEqual([
      "true",
      "true",
      "true",
    ]);
    expect(skeletons[0]?.querySelectorAll(".sh-skeleton__line")).toHaveLength(4);
    expect(skeletons[1]?.querySelector(".sh-skeleton__icon")).not.toBeNull();
    expect((skeletons[2] as HTMLElement).style.aspectRatio).not.toBe("");
    const base = readCss("base.css");
    expect(base).toMatch(/\.sh-skeleton__part \{[^}]*animation: sh-pulse/);
    expect(base).toMatch(/@keyframes sh-pulse \{ from \{ opacity: 0\.5; \} \}/);
  });

  it("draws a danger box in place of a child that throws, reports it once, and retries", () => {
    silenced();
    const fail = { now: true };
    const onError = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShErrorGuard
            title="The shelves did not draw"
            body="The rest of the page still works."
            retryLabel="Try again"
            onError={onError}
          >
            <Throws fail={fail} />
          </ShErrorGuard>
          <span className="neighbour">next</span>
        </>,
      ),
    );
    expect(container.querySelector(".sh-banner")?.getAttribute("data-sh-state")).toBe("danger");
    expect(container.querySelector(".sh-banner")?.getAttribute("role")).toBe("alert");
    expect(container.querySelector(".neighbour")).not.toBeNull();
    expect(onError).toHaveBeenCalledOnce();
    fail.now = false;
    click(container.querySelector(".sh-banner .sh-btn"));
    expect(container.querySelector(".drawn")).not.toBeNull();
    expect(container.querySelector(".sh-banner")).toBeNull();
  });

  it("marks the done steps, names the current one for assistive technology, and is no stop", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const { container } = render(
      withProvider(<ShSteps steps={STEPS} current={1} label="Steps" />, {
        focus: { FocusTarget: MockFocusable },
      }),
    );
    const steps = container.querySelectorAll(".sh-steps__step");
    expect(container.querySelector("ol")?.getAttribute("aria-label")).toBe("Steps");
    expect([...steps].map((s) => s.getAttribute("data-sh-step"))).toEqual([
      "done",
      "current",
      null,
    ]);
    expect(steps[1]?.getAttribute("aria-current")).toBe("step");
    expect(steps[0]?.textContent).toBe("✓Choose");
    expect(steps[2]?.textContent).toBe("3Done");
    expect(calls).toHaveLength(0);
  });
});
