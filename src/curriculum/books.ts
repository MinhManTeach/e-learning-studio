import math from "./knnt.json";
import primary from "./primaryBooks.json";
export const bookLessons = [
  ...math.lessons.map((l) => ({
    ...l,
    subject: "Toán",
    display: `Bài ${l.number}: ${l.title}`,
    volume: String(l.volume),
  })),
  ...primary.map((l) => ({
    ...l,
    display: `${l.part ? l.part + " · " : ""}${l.label}: ${l.title}`,
  })),
];
export const lessonsFor = (subject: string, grade: number) =>
  bookLessons.filter((l) => l.subject === subject && l.grade === grade);
