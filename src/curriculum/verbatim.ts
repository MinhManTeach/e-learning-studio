import rows from "./verbatim-outcomes.json";
import books from "./primaryBooks.json";
export interface VerbatimOutcome {
  id: string;
  mon: string;
  lop: number;
  mach_noi_dung: string;
  yccd_nguyen_van: string;
  file_nguon: string;
  trang: number;
  link: string;
  nhan: string;
  subject: string;
  part: string;
  sua_doi: string;
  needsReview: boolean;
}
export const verbatimOutcomes = rows as VerbatimOutcome[];
export function outcomeSelection(
  subject: string,
  grade: number,
  topic: string,
  all = false,
) {
  const available = verbatimOutcomes.filter(
    (o) => o.subject === subject && o.lop === grade,
  );
  const book = books.find(
    (b) =>
      b.subject === subject &&
      b.grade === grade &&
      `${b.part ? b.part + " · " : ""}${b.label}: ${b.title}` === topic,
  );
  const mapped =
    !["Tiếng Việt", "Ngoại ngữ 1"].includes(subject) &&
    book?.outcomeIds?.length;
  const visible =
    mapped && !all
      ? available.filter((o) => book.outcomeIds.includes(o.id))
      : available;
  const groups = new Map<string, VerbatimOutcome[]>();
  for (const row of visible) {
    const key = (row.part ? row.part + " · " : "") + row.mach_noi_dung;
    groups.set(key, [...(groups.get(key) || []), row]);
  }
  return { available, groups: [...groups], mapped: !!mapped };
}
