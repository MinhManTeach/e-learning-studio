// @vitest-environment jsdom
import { afterEach, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { TeacherNavigation } from "../src/navigation/TeacherNavigation";
import groups from "../src/navigation/teacher-menu.json";

afterEach(cleanup);
const expectedLinks = [
  "/",
  ...groups.flatMap((group) => group.links.map((link) => link.href)),
];
it("groups teacher tools under one collapsed menu and preserves every destination", () => {
  const { container } = render(<TeacherNavigation />);
  expect(
    [...container.querySelectorAll("a")].map((a) => a.getAttribute("href")),
  ).toEqual(expectedLinks);
  expect(
    [...container.querySelectorAll("h2")].map((h) => h.textContent),
  ).toEqual(["Soạn bài", "Soạn đề", "Trò chơi học sinh"]);
  expect(container.querySelector("details")!.open).toBe(false);
  expect(
    container.querySelector("summary")!.getAttribute("aria-expanded"),
  ).toBe("false");
});
it("updates expanded state, closes on Escape and returns keyboard focus", () => {
  const { container } = render(<TeacherNavigation />);
  const menu = container.querySelector("details")!;
  menu.open = true;
  fireEvent(menu, new Event("toggle"));
  expect(screen.getByText("Giáo viên").getAttribute("aria-expanded")).toBe(
    "true",
  );
  fireEvent.keyDown(screen.getByText("English Adventure"), { key: "Escape" });
  fireEvent(menu, new Event("toggle"));
  expect(menu.open).toBe(false);
  expect(document.activeElement).toBe(container.querySelector("summary"));
  expect(
    container.querySelector("summary")!.getAttribute("aria-expanded"),
  ).toBe("false");
});
it("closes when clicking outside or leaving with the keyboard", () => {
  const { container } = render(<TeacherNavigation />);
  const menu = container.querySelector("details")!;
  menu.open = true;
  fireEvent.pointerDown(document.body);
  expect(menu.open).toBe(false);
  menu.open = true;
  fireEvent.blur(menu, { relatedTarget: document.body });
  expect(menu.open).toBe(false);
});
for (const page of ["trang-chu", "tro-choi", "hoc-sinh"]) {
  it(`${page} has the same accessible menu and links even before JavaScript loads`, () => {
    const doc = new DOMParser().parseFromString(
      readFileSync(`public/${page}.html`, "utf8"),
      "text/html",
    );
    const nav = doc.querySelector('nav[aria-label="Chính"]')!;
    expect(
      [...nav.querySelectorAll("a")].map((a) => a.getAttribute("href")),
    ).toEqual(expectedLinks);
    expect([...nav.querySelectorAll("h2")].map((h) => h.textContent)).toEqual(
      groups.map((g) => g.title),
    );
    expect(nav.querySelector("summary")!.getAttribute("aria-expanded")).toBe(
      "false",
    );
    expect(nav.querySelector("details")!.open).toBe(false);
    expect(doc.querySelector('script[src="/teacher-menu.js"]')).not.toBeNull();
    expect(doc.querySelector('link[href="/teacher-menu.css"]')).not.toBeNull();
  });
}
it("public menu synchronizes aria and supports Escape and outside taps", () => {
  const doc = new DOMParser().parseFromString(
    readFileSync("public/trang-chu.html", "utf8"),
    "text/html",
  );
  new Function("document", readFileSync("public/teacher-menu.js", "utf8"))(doc);
  const menu = doc.querySelector("details")!;
  const summary = menu.querySelector("summary")!;
  menu.open = true;
  menu.dispatchEvent(new Event("toggle"));
  expect(summary.getAttribute("aria-expanded")).toBe("true");
  summary.dispatchEvent(
    new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
  );
  expect(menu.open).toBe(false);
  menu.open = true;
  doc.body.dispatchEvent(new Event("pointerdown", { bubbles: true }));
  expect(menu.open).toBe(false);
});
