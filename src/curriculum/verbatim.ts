import rows from "./verbatim-outcomes.json";
export interface VerbatimOutcome {
  mon: string;
  lop: number;
  mach_noi_dung: string;
  yccd_nguyen_van: string;
  file_nguon: string;
  trang: number;
  link: string;
}
/** This file is deliberately empty until source-checked verbatim data is supplied. */
export const verbatimOutcomes = rows as VerbatimOutcome[];
