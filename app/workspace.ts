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
});
export const workspace = z
  .object({
    name: z.string().max(64),
    dark: z.boolean(),
    minutes: z.number().int().min(1).max(180),
    selected: z.number().int().min(0),
    conversation: strings,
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
