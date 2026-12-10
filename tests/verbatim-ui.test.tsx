// @vitest-environment jsdom
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CurriculumDialog } from "../src/curriculum/CurriculumDialog";
import { OutcomePicker } from "../src/curriculum/OutcomePicker";
import { createProject } from "../src/model/factories";
import { verbatimOutcomes } from "../src/curriculum/verbatim";
import books from "../src/curriculum/primaryBooks.json";
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});
afterEach(cleanup);
it("selects a mapped Khoa học requirement verbatim, saves source and applies it to the lesson", () => {
  const p = createProject("Khoa học 4");
  p.metadata.subject = "Khoa học";
  p.metadata.grade = "4";
  const b = books.find(
    (b) => b.subject === "Khoa học" && b.grade === 4 && b.label === "Bài 1",
  )!;
  p.metadata.topic = `${b.label}: ${b.title}`;
  const apply = vi.fn();
  render(<CurriculumDialog project={p} apply={apply} close={() => {}} />);
  const row = verbatimOutcomes.find((o) => o.id === "YCCD-087")!;
  fireEvent.click(screen.getByLabelText(row.id));
  fireEvent.click(screen.getByRole("button", { name: "Áp dụng YCCĐ" }));
  expect(apply).toHaveBeenCalledOnce();
  const updated = apply.mock.calls[0][0];
  expect(updated.objectives.curriculumOutcomes).toEqual([row.yccd_nguyen_van]);
  expect(updated.objectives.curriculumSource.url).toBe(row.link);
  expect(
    updated.slides.some(
      (s: { type: string; data: { learningOutcomes: string[] } }) =>
        s.type === "objectives" &&
        s.data.learningOutcomes.includes(row.yccd_nguyen_van),
    ),
  ).toBe(true);
});
it("shows TT17 amendment notes without pending warnings and groups English by four skills", () => {
  const { rerender } = render(
    <OutcomePicker
      subject="Lịch sử và Địa lí"
      grade={4}
      topic=""
      selected={[]}
      onChange={() => {}}
    />,
  );
  expect(screen.queryByText(/cần đối chiếu/)).toBeNull();
  expect(screen.getAllByText(/Sửa theo TT17\/2025/)).toHaveLength(34);
  rerender(
    <OutcomePicker
      subject="Ngoại ngữ 1"
      grade={4}
      topic=""
      selected={[]}
      onChange={() => {}}
    />,
  );
  expect(screen.queryByText(/cần đối chiếu/)).toBeNull();
  expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(4);
  expect(screen.getByText(/không theo từng bài/)).toBeDefined();
});
