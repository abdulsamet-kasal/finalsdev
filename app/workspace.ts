import { z } from "zod";
const strings = z.array(z.string());
const card = z.object({
  q: z.string(),
  a: z.string(),
  due: z.number(),
  gap: z.number(),
  wrong: z.boolean(),
  star: z.boolean(),
});
const text = z.string().trim().min(1).max(1000);
const pair = z.object({ q: text, a: text });
const question = pair
  .extend({ options: z.array(text).length(4) })
  .refine((x) => new Set(x.options).size === 4 && x.options.includes(x.a));
export const materials = z.object({
  subject: z.string().trim().min(1).max(100),
  summary: z.string().trim().min(1).max(5000),
  topics: z.array(text).min(1).max(20),
  cards: z.array(pair).min(1).max(30),
  questions: z.array(question).min(1).max(20),
});
const course = z.object({
  name: z.string().min(1),
  exam: z.string(),
  time: z.string().default(""),
  room: z.string().default(""),
  notes: z.string(),
  level: z.string().default("Orta"),
  daily: z.number().int().min(1).max(1440).default(30),
  topics: z.array(z.object({ title: z.string(), done: z.boolean() })),
  cards: z.array(card),
  tests: z
    .array(z.object({ title: z.string(), questions: z.array(question).min(1) }))
    .optional(),
});
export const workspace = z
  .object({
    name: z.string().max(64),
    dark: z.boolean(),
    minutes: z.number().int().min(1).max(180),
    selected: z.number().int().min(0),
    conversation: strings,
    chatTitle: z.string().optional(),
    chatSubject: z.string().optional(),
    archive: z
      .array(
        z.object({ title: z.string(), subject: z.string(), messages: strings }),
      )
      .optional(),
    focus: strings,
    history: z.array(
      z.object({
        date: z.string(),
        name: z.string(),
        right: z.number(),
        total: z.number(),
      }),
    ),
    courses: z.array(course),
  })
  .refine((s) => s.selected < Math.max(1, s.courses.length));
export type Workspace = z.infer<typeof workspace>;
export function blank(name: string): Workspace {
  return {
    name: name.slice(0, 32),
    dark: false,
    minutes: 25,
    selected: 0,
    conversation: [],
    history: [],
    focus: [],
    courses: [],
  };
}
export function fromDevice(raw: string) {
  const data = JSON.parse(raw);
  data.conversation ??= data.courses.flatMap(
    (c: { chat?: string[] }) => c.chat || [],
  );
  return workspace.parse(data);
}
