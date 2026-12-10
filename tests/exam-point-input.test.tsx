// @vitest-environment jsdom
import { useState } from "react";
import { fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { PointInput } from "../src/exam/PointInput";
afterEach(cleanup);
it("keeps a typed trailing comma and displays the normalized comma value after blur", () => {
  function Form() {
    const [v, set] = useState(0.25);
    return (
      <>
        <PointInput label="Điểm ô 1" value={v} onChange={set} />
        <output>{v}</output>
      </>
    );
  }
  render(<Form />);
  const input = screen.getByLabelText("Điểm ô 1") as HTMLInputElement;
  expect(input.value).toBe("0,25");
  fireEvent.change(input, { target: { value: "1," } });
  expect(input.value).toBe("1,");
  fireEvent.change(input, { target: { value: "1,50" } });
  expect(screen.getByRole("status").textContent).toBe("1.5");
  fireEvent.blur(input);
  expect(input.value).toBe("1,5");
});
