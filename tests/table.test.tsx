import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import * as library from "../src";
import * as entry from "../src/table";
import { ShPagination, ShTable } from "../src/table";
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

const COLUMNS = [
  { key: "game", label: "Game", width: "2fr" },
  { key: "hours", label: "Hours", align: "end" as const },
];
const ROWS = [
  { key: "hades", cells: { game: "Hades", hours: "41" } },
  { key: "celeste", cells: { game: "Celeste" } },
];

describe("Table", () => {
  it("offers its pieces on their own entry, apart from the package entry", () => {
    expect(Object.keys(entry).sort()).toEqual(["ShPagination", "ShTable"]);
    for (const name of Object.keys(entry)) expect(name in library, name).toBe(false);
  });

  it("draws a head row and a row per item, each cell in its column", () => {
    const { container } = render(
      withProvider(<ShTable label="Play time" columns={COLUMNS} rows={ROWS} />),
    );
    const table = container.querySelector(".sh-table") as HTMLElement;
    expect(table.getAttribute("role")).toBe("table");
    expect(table.getAttribute("aria-label")).toBe("Play time");
    expect(table.style.getPropertyValue("--sh-table-cols")).toBe("2fr minmax(0, 1fr)");
    const rows = Array.from(table.querySelectorAll("[role='row']"), (row) =>
      Array.from(row.children, (cell) => `${cell.getAttribute("role")}:${cell.textContent}`),
    );
    expect(rows).toEqual([
      ["columnheader:Game", "columnheader:Hours"],
      ["cell:Hades", "cell:41"],
      ["cell:Celeste", "cell:"],
    ]);
    expect(table.querySelectorAll("[data-sh-align='end']")).toHaveLength(3);
  });

  it("makes each row a stop, read-only or reporting its key", () => {
    const onActivate = vi.fn();
    const { container } = render(
      withProvider(
        <>
          <ShTable label="Read" columns={COLUMNS} rows={ROWS} />
          <ShTable label="Pick" columns={COLUMNS} rows={ROWS} onActivate={onActivate} />
        </>,
      ),
    );
    const [read, pick] = Array.from(container.querySelectorAll(".sh-table"));
    const readRows = read.querySelectorAll<HTMLElement>(".sh-table__row");
    expect(Array.from(readRows, (row) => row.tabIndex)).toEqual([0, 0]);
    expect(readRows[0].classList.contains("sh-focusable")).toBe(false);
    key(pick.querySelectorAll(".sh-table__row")[1], "Enter");
    expect(onActivate).toHaveBeenCalledWith("celeste");
  });

  it("shows the caller's text in place of no rows", () => {
    const { container } = render(
      withProvider(
        <ShTable label="Play time" columns={COLUMNS} rows={[]} empty="Nothing played yet" />,
      ),
    );
    expect(container.querySelector(".sh-table__empty")?.textContent).toBe("Nothing played yet");
    expect(container.querySelectorAll(".sh-table__row")).toHaveLength(0);
  });
});

describe("Pagination", () => {
  function Pages(p: { count?: number }) {
    const [page, setPage] = useState(0);
    const count = p.count ?? 3;
    return (
      <ShPagination
        page={page}
        count={count}
        onPageChange={setPage}
        positionText={`Page ${page + 1} of ${count}`}
        previousLabel="Previous page"
        nextLabel="Next page"
      />
    );
  }

  it("steps with its buttons, faded at either end, and reads the position", () => {
    const { container } = render(withProvider(<Pages />));
    const [back, next] = Array.from(container.querySelectorAll<HTMLElement>(".sh-circle-btn"));
    const text = container.querySelector(".sh-pagination__text") as HTMLElement;
    expect(text.getAttribute("aria-live")).toBe("polite");
    expect(back.getAttribute("aria-label")).toBe("Previous page");
    expect(back.getAttribute("aria-disabled")).toBe("true");
    click(next);
    click(next);
    expect(text.textContent).toBe("Page 3 of 3");
    expect(next.getAttribute("aria-disabled")).toBe("true");
    click(next);
    click(back);
    expect(text.textContent).toBe("Page 2 of 3");
  });

  it("turns with L1 and R1 through the host, which go on at either end", () => {
    const { MockFocusable, calls } = createMockFocusable();
    const onPageChange = vi.fn();
    render(
      withProvider(
        <ShPagination
          page={0}
          count={2}
          onPageChange={onPageChange}
          positionText="Page 1 of 2"
          previousLabel="Previous page"
          nextLabel="Next page"
        />,
        { focus: { FocusTarget: MockFocusable, buttonCodes: BUTTON_CODES } },
      ),
    );
    const group = calls.find((c) => c.className === "sh-pagination") as Recorded;
    expect(group.actionDescriptionMap).toEqual({
      [BUTTON_CODES.BUMPER_LEFT]: "Previous page",
      [BUTTON_CODES.BUMPER_RIGHT]: "Next page",
    });
    expect((group.onButtonDown as Handler)(press(BUTTON_CODES.BUMPER_LEFT).event)).toBe(false);
    expect((group.onButtonDown as Handler)(press(BUTTON_CODES.BUMPER_RIGHT).event)).toBe(true);
    expect(onPageChange.mock.calls).toEqual([[1]]);
  });
});
