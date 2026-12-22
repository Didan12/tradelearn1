import { z } from "zod";

/** Result shape shared by every form action, read by <Form> in components/form.tsx. */
export type FormState = { error?: string; fields?: Record<string, string>; ok?: string };

export function parse<T extends z.ZodType>(schema: T, form: FormData):
  | { data: z.infer<T>; state?: undefined }
  | { data?: undefined; state: FormState } {
  const raw: Record<string, unknown> = {};
  for (const key of new Set(form.keys())) {
    if (key.startsWith("$ACTION")) continue;
    const all = form.getAll(key);
    raw[key] = key.endsWith("[]") ? all : all[0];
  }
  const result = schema.safeParse(raw);
  if (result.success) return { data: result.data };
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) fields[String(issue.path[0])] ??= issue.message;
  return { state: { fields, error: "Please check the highlighted fields." } };
}

export const text = (label: string, max: number, min = 1) =>
  z.string({ error: `${label} is required.` }).trim()
    .min(min, min > 1 ? `${label} needs at least ${min} characters.` : `${label} is required.`)
    .max(max, `${label} can be at most ${max} characters.`);

export const optionalText = (label: string, max: number) =>
  z.string().trim().max(max, `${label} can be at most ${max} characters.`).optional().transform((v) => v || null);

export const price = (label: string) =>
  z.string({ error: `${label} is required.` }).trim().min(1, `${label} is required.`)
    .transform((v) => Number(v.replace(",", ".")))
    .refine((n) => Number.isFinite(n) && n > 0, `${label} must be a number above zero.`);

export const oneOf = <const T extends readonly string[]>(options: T, message: string) => z.enum(options, { error: message });
