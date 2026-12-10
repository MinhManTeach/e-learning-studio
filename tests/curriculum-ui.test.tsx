// @vitest-environment jsdom
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CurriculumDialog } from "../src/curriculum/CurriculumDialog";
import { createProject } from "../src/model/factories";
import catalog from "../src/curriculum/math2018.json";

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  localStorage.clear();
});
function setup() {
  const p = createProject("Toán 5");
  p.metadata.grade = "5";
  p.metadata.subject = "Toán";
  const apply = vi.fn(),
    close = vi.fn();
  render(<CurriculumDialog project={p} apply={apply} close={close} />);
  return { p, apply, close };
}
it("lets a teacher select a grade/topic, tick requirements, edit them and apply atomically", () => {
  const { apply } = setup();
  const t = catalog.topics.find(
    (t) => t.grade === 5 && t.topic === "Các phép tính với số thập phân",
  )!;
  fireEvent.change(screen.getByLabelText("Gợi ý chủ đề trong chương trình"), {
    target: { value: t.id },
  });
  fireEvent.click(screen.getByLabelText(t.outcomes[0]));
  const edit = screen.getByLabelText(/YCCĐ đã chọn/);
  expect((edit as HTMLTextAreaElement).value).toBe(t.outcomes[0]);
  fireEvent.change(edit, {
    target: { value: t.outcomes[0] + "\nVận dụng vào mua bán." },
  });
  fireEvent.change(screen.getByLabelText("Bài Kết nối tri thức"), { target: { value: "knnt-5-1-1" } });
  fireEvent.click(screen.getByText("Áp dụng YCCĐ"));
  expect(apply).toHaveBeenCalledOnce();
  const p = apply.mock.calls[0][0];
  expect(p.metadata.topic).toMatch(/^Bài 1:/);
  expect(p.objectives.curriculumOutcomes).toEqual([
    t.outcomes[0],
    "Vận dụng vào mua bán.",
  ]);
  expect(p.slides[1].type).toBe("objectives");
});
it("supports unsupported subjects manually and cancels without changing the project", () => {
  const { p, apply, close } = setup();
  fireEvent.change(screen.getByLabelText("Môn học"), {
    target: { value: "Tin học" },
  });
  expect(screen.getByRole("status").textContent).toContain("chưa có danh mục");
  fireEvent.change(screen.getByLabelText(/YCCĐ đã chọn/), {
    target: { value: "Dùng bàn phím đúng cách." },
  });
  fireEvent.click(screen.getByText("Hủy"));
  expect(close).toHaveBeenCalled();
  expect(apply).not.toHaveBeenCalled();
  expect(p.objectives.curriculumOutcomes).toEqual([]);
});
it("prevents applying a missing topic and clears temporary selections when grade changes", () => {
  const { apply } = setup();
  fireEvent.click(screen.getByText("Áp dụng YCCĐ"));
  expect(screen.getByRole("alert").textContent).toContain("chủ đề");
  expect(apply).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/YCCĐ đã chọn/), {
    target: { value: "Yêu cầu lớp cũ" },
  });
  fireEvent.change(screen.getByLabelText("Lớp"), { target: { value: "6" } });
  expect(
    (screen.getByLabelText(/YCCĐ đã chọn/) as HTMLTextAreaElement).value,
  ).toBe("");
});
it("opens a new exam tab with a local handoff rather than leaking the lesson into its URL", () => {
  const { apply } = setup();
  const open = vi.spyOn(window, "open").mockReturnValue(null);
  fireEvent.change(screen.getByLabelText("Bài / chủ đề"), {
    target: { value: "Bài riêng" },
  });
  fireEvent.change(screen.getByLabelText(/YCCĐ đã chọn/), {
    target: { value: "Yêu cầu chuyển đề" },
  });
  fireEvent.click(screen.getByText("Áp dụng và mở soạn đề"));
  expect(apply).toHaveBeenCalled();
  expect(open).toHaveBeenCalled();
  const url = String(open.mock.calls[0][0]);
  expect(url).toContain("?lessonExam=");
  expect(url).not.toContain("Yêu cầu");
  expect(localStorage.length).toBe(1);
});
