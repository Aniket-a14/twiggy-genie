/** Genie reaches the platform only through the public MCP tools, with the user's own token. */
import { createMCPClient } from '@ai-sdk/mcp';
import { TOOL_NAMES, type ToolName } from '@twiggy/contracts';
import type { ToolBox, ToolOutcome } from '../application/ports.ts';

export async function connectToolBox(url: string, token: string, requestId: string) {
  const client = await createMCPClient({
    clientName: 'genie',
    transport: {
      type: 'http',
      url,
      headers: { authorization: `Bearer ${token}`, 'x-request-id': requestId },
    },
  });

  const toolbox: ToolBox = {
    async definitions() {
      const { tools } = await client.listTools();
      return tools
        .filter((tool) => (TOOL_NAMES as string[]).includes(tool.name))
        .map((tool) => ({
          name: tool.name as ToolName,
          description: tool.description ?? '',
          inputSchema: tool.inputSchema as Record<string, unknown>,
        }));
    },

    async call(tool, args): Promise<ToolOutcome> {
      try {
        const result = await client.callTool({ name: tool, arguments: args });
        const [first] = result.content as { type: string; text?: string }[];
        const text = first?.type === 'text' ? (first.text ?? '') : '';
        if (!result.isError) {
          return { ok: true, data: result.structuredContent ?? JSON.parse(text) };
        }
        return { ok: false, ...failureFrom(text) };
      } catch {
        return {
          ok: false,
          code: 'UPSTREAM_UNAVAILABLE',
          message: 'The ordering service is unavailable, try again shortly',
          details: {},
        };
      }
    },
  };
  return { toolbox, close: () => client.close() };
}

/** Our errors arrive as JSON; the protocol's own argument errors arrive as plain text. */
function failureFrom(text: string) {
  try {
    const { code, message, details } = JSON.parse(text);
    return { code: String(code), message: String(message), details: details ?? {} };
  } catch {
    return { code: 'VALIDATION_FAILED', message: text.slice(0, 300), details: {} };
  }
}
