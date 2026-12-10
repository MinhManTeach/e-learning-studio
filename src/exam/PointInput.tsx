import { useState } from "react";
import { formatPoints, parsePoints } from "./format";
/** Keep a partially typed comma (e.g. "0,") until the teacher leaves the input. */
export function PointInput({
  value,
  label,
  onChange,
}: {
  value: number;
  label: string;
  onChange: (value: number) => void;
}) {
  const [entry, setEntry] = useState<string | null>(null);
  return (
    <input
      aria-label={label}
      type="text"
      inputMode="decimal"
      value={entry ?? formatPoints(value)}
      onChange={(e) => {
        setEntry(e.target.value);
        onChange(parsePoints(e.target.value));
      }}
      onBlur={() => setEntry(null)}
    />
  );
}
