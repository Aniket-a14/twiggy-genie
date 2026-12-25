/** The yes or no questions code can ask. Only a "yes" to one of these unlocks anything. */
export type Pending =
  | { kind: 'place'; confirmationId: string; total: number; highValue: boolean }
  | { kind: 'high_value'; confirmationId: string; total: number }
  | { kind: 'over_budget'; args: Record<string, unknown> }
  | { kind: 'replace_cart'; args: Record<string, unknown> };

export const PENDING_MINUTES = 10;

/** Flags that stand for the user's agreement. The model may never set them itself. */
const CONSENT_FLAGS: Record<string, readonly string[]> = {
  add_to_cart: ['allow_over_budget', 'replace_cart'],
};

export function withoutConsentFlags(
  tool: string,
  args: Record<string, unknown>,
): Record<string, unknown> {
  const blocked = CONSENT_FLAGS[tool] ?? [];
  return Object.fromEntries(Object.entries(args).filter(([name]) => !blocked.includes(name)));
}

/** Arguments Genie reads itself and never sends to the tool. */
const MODEL_ONLY: Record<string, Record<string, unknown>> = {
  preview_order: {
    note: {
      type: 'string',
      description:
        'Shown to the user above the order summary. Say in one or two sentences why you picked this, and anything they asked for that you could not do. Do not repeat prices.',
    },
  },
};

/** The tool's input schema as the model sees it, without the consent flags. */
export function modelSchema(tool: string, schema: Record<string, unknown>) {
  const properties = (schema.properties ?? {}) as Record<string, unknown>;
  const required = (schema.required ?? []) as string[];
  const blocked = CONSENT_FLAGS[tool] ?? [];
  const offered = { ...withoutConsentFlags(tool, properties), ...MODEL_ONLY[tool] };
  return {
    ...schema,
    properties: Object.fromEntries(
      Object.entries(offered).map(([name, value]) => [
        name,
        required.includes(name) ? value : nullable(value),
      ]),
    ),
    required: required.filter((name) => !blocked.includes(name)),
  };
}

/** Some models send null for an argument they mean to leave out, and some providers check that. */
function nullable(schema: unknown) {
  const { description, ...rest } = schema as Record<string, unknown>;
  return { ...(description ? { description } : {}), anyOf: [rest, { type: 'null' }] };
}

export function withoutNulls(args: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(args).filter(([, value]) => value !== null));
}

/** Tools the model is never offered. Orders are placed by code after the user agrees. */
export const CODE_ONLY_TOOLS: readonly string[] = ['place_order'];
