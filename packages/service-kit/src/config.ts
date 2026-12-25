import { z } from 'zod';

const base = z.object({
  PORT: z.coerce.number().int().positive(),
  LOG_LEVEL: z.enum(['silent', 'error', 'warn', 'info', 'debug']).default('info'),
  JWT_PUBLIC_KEY: z.string().min(1),
});
export type BaseConfig = z.infer<typeof base>;

/** Reads and validates the environment once, at start-up. Never prints values. */
export function loadConfig<Shape extends z.ZodRawShape>(shape: Shape) {
  const result = base.extend(shape).safeParse(process.env);
  if (!result.success) {
    const names = result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
    throw new Error(`Invalid configuration:\n${names.join('\n')}`);
  }
  return result.data;
}
