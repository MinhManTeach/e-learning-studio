import { z } from "zod";
import { docxSourceSchema, sourceContextSchema } from "../import/mediaModel";
import {
  metadataSchema as metadata21,
  objectivesSchema as objectives21,
  settingsSchema as settings21,
} from "./schemaV21";
const text = z.string().default("");
const lines = z.array(z.string()).default([]);
const integration = z.object({ code: text, title: text, description: text });
export const stages = [
  "OPENING",
  "DISCOVERY",
  "PRACTICE",
  "ASSESSMENT",
  "APPLICATION",
] as const;
export const layouts = [
  "TEXT_ONLY",
  "TEXT_LEFT_MEDIA_RIGHT",
  "MEDIA_LEFT_TEXT_RIGHT",
  "MEDIA_FULL",
  "CENTERED",
  "MEDIA_COVER",
] as const;
// KIDS ("Vui nhộn") is the look for new lessons; older lessons keep the theme they saved.
export const themes = ["SAFE_TEAL", "NAVY", "FOCUS_DARK", "KIDS"] as const;
export const metadataSchema = metadata21.extend({
  curriculumGrade: text,
  targetAudienceGrade: text,
});
export const objectivesSchema = objectives21.extend({
  curriculumOutcomes: lines,
  curriculumPageId: z.string().optional(),
  curriculumSource: z
    .object({
      title: z.string(),
      url: z.string(),
      page: z.number().int().positive().optional(),
    })
    .optional(),
  digitalCompetencyIntegration: z.array(integration).default([]),
});
export const settingsSchema = settings21.extend({
  theme: z.enum(themes).default("SAFE_TEAL"),
});
export const assetSchema = z.object({
  docxSource: docxSourceSchema.optional(),
  id: z.string().min(1),
  kind: z.enum(["IMAGE", "AUDIO", "VIDEO"]),
  sourceType: z.enum(["UPLOAD", "URL", "LIBRARY", "GENERATED"]),
  name: text,
  fileName: text,
  mimeType: text,
  size: z.number().nonnegative().optional(),
  url: text,
  altText: text,
  status: z.enum(["EXTERNAL", "LOCAL", "BUNDLED"]).default("EXTERNAL"),
});
export const commonSlideFields = {
  sourceContext: z.array(sourceContextSchema).optional(),
  id: z.string().min(1),
  title: z.string().default("Trang chưa đặt tên"),
  subtitle: text,
  stepNumber: z.number().int().nonnegative().default(1),
  stepName: text,
  pedagogicalStage: z.enum(stages).optional(),
  estimatedMinutes: z.number().nonnegative().optional(),
  layout: z.enum(layouts).default("TEXT_ONLY"),
  voiceScript: text,
  teacherNotes: text,
  narration: z
    .object({
      mode: z
        .enum(["NONE", "BROWSER_TTS", "AUDIO_ASSET"])
        .default("BROWSER_TTS"),
      text: text,
      assetId: z.string().nullable().optional(),
      lang: z.string().default("vi-VN"),
    })
    .prefault({}),
  media: z
    .object({
      enabled: z.boolean().default(false),
      assetId: z.string().nullable().optional(),
      suggestion: text,
      caption: text,
    })
    .prefault({}),
  accessibility: z
    .object({
      fontScale: z.number().min(1).max(2).default(1),
      highContrast: z.boolean().default(false),
      reducedMotion: z.boolean().default(false),
      transcript: text,
      captions: text,
    })
    .prefault({}),
};
const percent = z.number().min(0).max(100);
/** A sound the student plays with a button, or by clicking a spot on the slide picture. */
export const slideSoundSchema = z.object({
  id: z.string().min(1),
  /** An AUDIO asset of the lesson. */
  assetId: z.string().min(1),
  label: text,
  /** Where to click on a full-page slide picture, in percent of the slide. */
  area: z
    .object({
      x: percent,
      y: percent,
      w: percent,
      h: percent,
      /** Width / height of the slide the area was measured on. */
      slideRatio: z
        .number()
        .positive()
        .default(16 / 9),
    })
    .optional(),
});
const hexColor = z
  .string()
  .regex(/^#[0-9a-f]{6}$/i)
  .optional();
/** A picture or a text box of the teacher's slide, where PowerPoint put it. */
export const slideItemSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(["IMAGE", "TEXT"]),
  x: z.number(),
  y: z.number(),
  w: z.number().nonnegative(),
  h: z.number().nonnegative(),
  /** IMAGE: an IMAGE asset of the lesson. */
  assetId: z.string().min(1).optional(),
  /** TEXT: its lines. */
  text: lines,
  /** Font size in percent of the slide width. */
  size: z.number().positive().max(30).optional(),
  color: hexColor,
  fill: hexColor,
  bold: z.boolean().optional(),
  align: z.enum(["left", "center", "right", "justify"]).optional(),
  /** Clicking the item plays this sound (id in `sounds`). */
  soundId: z.string().min(1).optional(),
  /** Shown on the student's n-th click (PowerPoint entrance animation). */
  step: z.number().int().positive().optional(),
  italic: z.boolean().optional(),
  /** Font name from PowerPoint (shown when the device has it). */
  font: z.string().max(80).optional(),
  valign: z.enum(["top", "middle", "bottom"]).optional(),
  /** Space inside the box: top, right, bottom, left, in percent of the slide width. */
  pad: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  /** Line height, a multiple of the font size. */
  lineHeight: z.number().positive().max(5).optional(),
  nowrap: z.boolean().optional(),
  /** Corner radius in percent of the slide width. */
  radius: z.number().nonnegative().optional(),
  ellipse: z.boolean().optional(),
  /** Drawn shape: an SVG path on a 1000 × 1000 box, filled with `fill`. */
  path: z.string().max(20000).optional(),
  /** Outline; width in percent of the slide width. */
  line: z
    .object({
      color: z.string().regex(/^#[0-9a-f]{6}$/i),
      width: z.number().nonnegative(),
      dash: z.boolean().optional(),
    })
    .optional(),
  /** Clockwise rotation in degrees. */
  rotate: z.number().optional(),
  flipH: z.boolean().optional(),
  flipV: z.boolean().optional(),
  /** IMAGE: fraction of the picture cut away on each side. */
  crop: z
    .object({ l: z.number(), t: z.number(), r: z.number(), b: z.number() })
    .optional(),
  /** Part of the slide design (background, frame): the editor leaves it alone. */
  locked: z.boolean().optional(),
});
/** One piece of the teacher's spoken explanation of a page. */
export const lecturePieceSchema = z.object({
  text: z.string().max(4000).default(""),
  /** The piece spoken aloud: an AUDIO asset of the lesson. */
  assetId: z.string().min(1).optional(),
  /** Who speaks it: the AI voice or the teacher's own recording. */
  voice: z.enum(["AI", "TEACHER"]).optional(),
  /** The words that were spoken, to tell when the text changed since. */
  spokenText: z.string().max(4000).optional(),
});
/** The slide drawn as PowerPoint laid it out: every picture and text box kept. */
export const slideLayoutSchema = z.object({
  /** Width / height of the slide. */
  ratio: z
    .number()
    .positive()
    .default(16 / 9),
  /** Background colour of the slide. */
  background: hexColor,
  items: z.array(slideItemSchema).default([]),
});
export const basicDataSchema = z.object({
  body: text,
  paragraphs: lines,
  bulletPoints: lines,
  keywords: lines,
  keyTakeaway: text,
  sounds: z.array(slideSoundSchema).default([]),
  /** Bullet points appear one at a time as the student clicks, like PowerPoint animations. */
  revealOnClick: z.boolean().default(false),
  /** When set, the page shows the original slide instead of the text template. */
  original: slideLayoutSchema.optional(),
  /**
   * Lời giảng, in pieces that follow the slide's clicks: piece 0 is spoken
   * when the page opens, piece n when click n shows its items.
   */
  lecture: z.array(lecturePieceSchema).max(31).default([]),
});
// Optional picture shown on an answer card (an IMAGE asset of the lesson).
const choicePicture = z.string().min(1).optional();
export const warmupItemSchema = z.object({
  id: z.string().min(1),
  label: text,
  icon: text,
  imageAssetId: choicePicture,
  isValid: z.boolean().default(true),
  feedback: text,
});
export const scenarioChoiceSchema = z.object({
  id: z.string().min(1),
  label: text,
  text: text,
  imageAssetId: choicePicture,
  isRecommended: z.boolean(),
  feedback: text,
  consequence: text,
});
export const levels = ["RECOGNITION", "UNDERSTANDING", "APPLICATION"] as const;
export const questionSchema = z
  .object({
    id: z.string().min(1),
    level: z.enum(levels),
    prompt: text,
    options: z
      .array(
        z.object({
          id: z.string().min(1),
          text: text,
          imageAssetId: choicePicture,
        }),
      )
      .min(2)
      .max(6),
    correctAnswerIndex: z.number().int().nonnegative(),
    /** Several right answers: the student ticks all of them (see answers.ts). */
    correctAnswerIndexes: z
      .array(z.number().int().nonnegative())
      .max(6)
      .optional(),
    /** Imported without a known right answer: the teacher must choose one. */
    answerUnknown: z.boolean().optional(),
    explanation: text,
    points: z.number().nonnegative(),
  })
  .superRefine((q, c) => {
    if (q.correctAnswerIndexes?.some((i) => i >= q.options.length))
      c.addIssue({
        code: "custom",
        message: "Đáp án đúng nằm ngoài danh sách lựa chọn.",
      });
    if (q.correctAnswerIndex >= q.options.length)
      c.addIssue({
        code: "custom",
        message: "Đáp án đúng nằm ngoài danh sách lựa chọn.",
      });
    if (new Set(q.options.map((o) => o.id)).size !== q.options.length)
      c.addIssue({ code: "custom", message: "Mã lựa chọn bị trùng." });
  });
export const quizDataSchema = z
  .object({
    title: text,
    instructions: text,
    passingScore: z.number().min(0).max(100).default(80),
    attemptsAllowed: z.number().int().positive().nullable().default(null),
    shuffleQuestions: z.boolean().default(false),
    shuffleAnswers: z.boolean().default(false),
    showFeedbackAfterSubmit: z.boolean().default(true),
    allowReview: z.boolean().default(true),
    questions: z.array(questionSchema).default([]),
  })
  .superRefine((q, c) => {
    if (new Set(q.questions.map((x) => x.id)).size !== q.questions.length)
      c.addIssue({ code: "custom", message: "Mã câu hỏi bị trùng." });
  });
export const helpChannelSchema = z.object({
  id: z.string().min(1),
  label: text,
  value: text,
  description: text,
  enabled: z.boolean().default(true),
});
/** Page designs for knowledge pages (no scoring). */
export const cardStyles = [
  "STEPS",
  "COMPARE",
  "TIMELINE",
  "MINDMAP",
  "FLIP",
] as const;
export const cardItemSchema = z.object({
  id: z.string().min(1),
  title: text,
  text: text,
  imageAssetId: choicePicture,
  /** COMPARE: index of the column (0 or 1). */
  group: z.number().int().min(0).max(1).default(0),
});
/** Practice activities checked on the page (not part of the quiz score). */
export const activityKinds = ["ORDER", "SORT", "MATCH"] as const;
export const activityItemSchema = z.object({
  id: z.string().min(1),
  text: text,
  imageAssetId: choicePicture,
  /** SORT: index of the right group (0 or 1). */
  group: z.number().int().min(0).max(1).default(0),
  /** MATCH: the text this item pairs with. */
  match: text,
});
export const slideSchemas = {
  welcome: z.object({
    ...commonSlideFields,
    type: z.literal("welcome"),
    data: basicDataSchema,
  }),
  content: z.object({
    ...commonSlideFields,
    type: z.literal("content"),
    data: basicDataSchema,
  }),
  objectives: z.object({
    ...commonSlideFields,
    type: z.literal("objectives"),
    data: z.object({
      learningOutcomes: lines,
      keyMessages: lines,
      icons: lines,
    }),
  }),
  warmup: z.object({
    ...commonSlideFields,
    type: z.literal("warmup"),
    data: z
      .object({
        scored: z.boolean().default(false),
        question: text,
        instruction: text,
        items: z.array(warmupItemSchema).default([]),
      })
      .superRefine((v, c) => {
        if (new Set(v.items.map((i) => i.id)).size !== v.items.length)
          c.addIssue({ code: "custom", message: "Mã mục khởi động bị trùng." });
      }),
  }),
  scenario: z.object({
    ...commonSlideFields,
    type: z.literal("scenario"),
    data: z
      .object({
        character: text,
        context: text,
        situation: text,
        question: text,
        choices: z.array(scenarioChoiceSchema).min(2).max(4),
        allowRetry: z.boolean().default(true),
      })
      .superRefine((v, c) => {
        if (!v.choices.some((x) => x.isRecommended))
          c.addIssue({
            code: "custom",
            message: "Cần ít nhất một cách xử lý được khuyến nghị.",
          });
        if (new Set(v.choices.map((i) => i.id)).size !== v.choices.length)
          c.addIssue({ code: "custom", message: "Mã phương án bị trùng." });
      }),
  }),
  quiz: z.object({
    ...commonSlideFields,
    type: z.literal("quiz"),
    data: quizDataSchema,
  }),
  summary: z.object({
    ...commonSlideFields,
    type: z.literal("summary"),
    data: z.object({
      keyMessages: lines,
      mindMapNodes: z
        .array(
          z.object({ id: z.string().min(1), label: text, description: text }),
        )
        .default([]),
      safetyTips: lines,
      helpChannels: z.array(helpChannelSchema).default([]),
    }),
  }),
  cards: z.object({
    ...commonSlideFields,
    type: z.literal("cards"),
    data: z
      .object({
        style: z.enum(cardStyles).default("STEPS"),
        intro: text,
        /** MINDMAP: the idea in the middle. */
        center: text,
        /** COMPARE: the two column headings. */
        groups: z.array(z.string()).max(2).default(["Nên", "Không nên"]),
        items: z.array(cardItemSchema).max(12).default([]),
        keyTakeaway: text,
      })
      .superRefine((v, c) => {
        if (new Set(v.items.map((i) => i.id)).size !== v.items.length)
          c.addIssue({ code: "custom", message: "Mã thẻ bị trùng." });
      }),
  }),
  activity: z.object({
    ...commonSlideFields,
    type: z.literal("activity"),
    data: z
      .object({
        kind: z.enum(activityKinds).default("ORDER"),
        instruction: text,
        /** SORT: the two group names. */
        groups: z.array(z.string()).max(2).default(["Nên", "Không nên"]),
        /** ORDER: items in the right order (shown shuffled). */
        items: z.array(activityItemSchema).max(10).default([]),
        feedbackCorrect: z.string().default("Chính xác! Em làm rất tốt."),
        feedbackRetry: z
          .string()
          .default("Chưa đúng hết. Em xem lại các ô màu cam rồi thử lại nhé."),
      })
      .superRefine((v, c) => {
        if (new Set(v.items.map((i) => i.id)).size !== v.items.length)
          c.addIssue({ code: "custom", message: "Mã mục bị trùng." });
      }),
  }),
  completion: z.object({
    ...commonSlideFields,
    type: z.literal("completion"),
    data: z.object({
      message: text,
      reviewLabel: z.string().default("Ôn lại bài"),
      retryLabel: z.string().default("Làm lại bài kiểm tra"),
    }),
  }),
  legacy: z.object({
    ...commonSlideFields,
    type: z.literal("legacy"),
    data: z.object({
      originalType: z.string(),
      original: z.record(z.string(), z.unknown()),
    }),
  }),
};
export const slideSchema = z.discriminatedUnion("type", [
  slideSchemas.welcome,
  slideSchemas.content,
  slideSchemas.objectives,
  slideSchemas.warmup,
  slideSchemas.scenario,
  slideSchemas.quiz,
  slideSchemas.summary,
  slideSchemas.cards,
  slideSchemas.activity,
  slideSchemas.completion,
  slideSchemas.legacy,
]);
export const projectSchema = z
  .object({
    schemaVersion: z.literal("2.2"),
    projectId: z.string().min(1),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
    metadata: metadataSchema,
    objectives: objectivesSchema.prefault({}),
    settings: settingsSchema.prefault({}),
    pedagogy: z
      .object({
        model: z.literal("STUDIO").default("STUDIO"),
        stages: z.array(z.enum(stages)).default([...stages]),
      })
      .prefault({}),
    slides: z.array(slideSchema),
    assets: z.array(assetSchema).default([]),
    legacySource: z.record(z.string(), z.unknown()).optional(),
    migrationSource: z.record(z.string(), z.unknown()).optional(),
  })
  .superRefine((p, c) => {
    for (const key of ["slides", "assets"] as const)
      if (new Set(p[key].map((x) => x.id)).size !== p[key].length)
        c.addIssue({
          code: "custom",
          message: "Mã định danh bị trùng.",
          path: [key],
        });
    const assets = new Map(p.assets.map((a) => [a.id, a]));
    p.slides.forEach((s, i) => {
      if (s.media.enabled && s.media.assetId && !assets.has(s.media.assetId))
        c.addIssue({
          code: "custom",
          message: "Không tìm thấy hình ảnh được tham chiếu.",
          path: ["slides", i, "media"],
        });
    });
  });
export type LessonProject = z.infer<typeof projectSchema>;
export type Metadata = z.infer<typeof metadataSchema>;
export type Objectives = z.infer<typeof objectivesSchema>;
export type Slide = z.infer<typeof slideSchema>;
export type SlideType = Exclude<Slide["type"], "legacy">;
export type BasicSlide = Extract<Slide, { type: "welcome" | "content" }>;
export type BasicData = z.infer<typeof basicDataSchema>;
export type AssetReference = z.infer<typeof assetSchema>;
export type QuizData = z.infer<typeof quizDataSchema>;
export type CardStyle = (typeof cardStyles)[number];
export type ActivityKind = (typeof activityKinds)[number];
export type Question = z.infer<typeof questionSchema>;
export type Stage = (typeof stages)[number];
export type Layout = (typeof layouts)[number];
export function parseProject(value: unknown): LessonProject {
  return projectSchema.parse(value);
}
export type SlideSound = z.infer<typeof slideSoundSchema>;
export type SlideItem = z.infer<typeof slideItemSchema>;
export type SlideLayout = z.infer<typeof slideLayoutSchema>;
export type LecturePiece = z.infer<typeof lecturePieceSchema>;
