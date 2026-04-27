/* Coverage exemption: server-side WebSocket handler, tested via E2E */
import { nanoid } from 'nanoid';
import { getBahaiCalendarContext } from '../shared/bahai/BahaiCalendar';
import { collections } from '../shared/collections';
import { fileSearch, type FileSearchResult } from './fileSearch';

// ── Platform proxy ───────────────────────────────────────────────────

// istanbul ignore next - Integration-only: requires external API + database connections
const PLATFORM_URL = process.env.PLATFORM_URL ?? 'https://ugly.bot';
// istanbul ignore next - Integration-only: requires external API credentials
const DEPLOY_TOKEN = process.env.DEPLOY_TOKEN ?? '';

interface TextGenMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_call_id?: string;
  tool_calls?: ToolCall[];
}

interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

interface TextGenTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, unknown>;
  };
}

interface TextGenResponse {
  message: {
    role: 'assistant';
    content: string | null;
    tool_calls?: ToolCall[];
  };
  finish_reason: string;
}

async function callTextGen(
  messages: TextGenMessage[],
  tools: TextGenTool[],
): Promise<TextGenResponse> {
  const res = await fetch(`${PLATFORM_URL}/api/_textGen`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${DEPLOY_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ messages, tools, model: 'gpt-4o' }),
  });
  if (!res.ok) {
    throw new Error(`textGen request failed: ${res.status} ${res.statusText}`);
  }
  return (await res.json()) as TextGenResponse;
}

// ── System prompt ────────────────────────────────────────────────────

function getSystemInstruction(): string {
  const calendarContext = getBahaiCalendarContext(new Date());
  return (
    "You are a Baha'i Research Assistant with a searchable library of sacred texts " +
    "(Baha'u'llah, The Bab, 'Abdu'l-Baha, Shoghi Effendi, and the Universal House of Justice).\n\n" +
    `CALENDAR CONTEXT:\n${calendarContext}\n\n` +
    'When a user asks about a specific Feast (e.g. "Feast of Baha"), search for writings about that month\'s theme/meaning (e.g. "splendour" for Baha). ' +
    "When creating Feast programs, search for writings and prayers related to the specific month's quality.\n\n" +
    'TOOLS:\n' +
    '- search: find passages from the corpus. Parameters:\n' +
    '    mode: "semantic" (best for themes/concepts) or "text" (keyword matching)\n' +
    '    query: the search text\n' +
    '    content_type: "writings" (default) or "prayers"\n' +
    '    top_k: number of results (default 8)\n' +
    '- create_document: create a compilation or study guide. Provide a title and body markdown.\n' +
    '- get_full_passage: expand a truncated search result by fileId + char range.\n\n' +
    'RULES:\n' +
    '- When quoting in chat, use blockquotes (>) with EXACT text from search results. NEVER write passages from memory.\n' +
    '- After each quote in chat, attribute with: > — *Source Title*\n' +
    '- For prayer requests: use search with content_type "prayers".\n' +
    '- For document requests: search multiple times for different aspects, then call create_document.\n' +
    '- If a search result appears truncated, use get_full_passage to get the complete text.\n' +
    '- NEVER fabricate quotes or URLs from memory. Only use text returned by the search tools.\n' +
    '- Keep chat responses concise — let the quotes speak for themselves.'
  );
}

// ── Tool definitions ─────────────────────────────────────────────────

const TOOLS: TextGenTool[] = [
  {
    type: 'function',
    function: {
      name: 'search',
      description:
        "Search the Baha'i sacred text corpus. Use mode 'semantic' for conceptual/thematic searches, " +
        "or 'text' for keyword matching.",
      parameters: {
        type: 'object',
        properties: {
          mode: {
            type: 'string',
            enum: ['semantic', 'text'],
            description: 'Search mode',
          },
          query: {
            type: 'string',
            description: 'Search query',
          },
          content_type: {
            type: 'string',
            enum: ['writings', 'prayers'],
            description: '"writings" (default) or "prayers"',
          },
          top_k: {
            type: 'number',
            description: 'Results to return (default 8, max 15)',
          },
        },
        required: ['mode', 'query'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_document',
      description:
        'Create a document (compilation, Feast program, study guide) from search results. Search BEFORE calling this.',
      parameters: {
        type: 'object',
        properties: {
          title: {
            type: 'string',
            description: 'Document title',
          },
          body: {
            type: 'string',
            description: 'Full markdown body of the document',
          },
        },
        required: ['title', 'body'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_full_passage',
      description:
        'Retrieve the full text surrounding a search result. Use when a passage appears truncated.',
      parameters: {
        type: 'object',
        properties: {
          file_id: {
            type: 'string',
            description: 'The fileId from a search result',
          },
          char_start: {
            type: 'number',
            description: 'The charStart from the search result',
          },
          char_end: {
            type: 'number',
            description: 'The charEnd from the search result',
          },
        },
        required: ['file_id', 'char_start', 'char_end'],
        additionalProperties: false,
      },
    },
  },
];

// ── Tool execution ───────────────────────────────────────────────────

const BAHAI_TAG = 'bahai';
const BAHAI_PRAYER_TAG = 'bahai-prayer';

async function executeTool(
  toolName: string,
  args: Record<string, unknown>,
  db: any,
  userId: string,
): Promise<string> {
  switch (toolName) {
    case 'search': {
      const mode = (args.mode as string) === 'text' ? 'text' : 'semantic';
      const query = args.query as string;
      const contentType = args.content_type as string | undefined;
      const topK = Math.min(Math.max((args.top_k as number) || 8, 1), 15);

      const isPrayer = contentType === 'prayers';
      const tags = isPrayer ? [BAHAI_PRAYER_TAG] : [BAHAI_TAG];

      const { results } = await fileSearch(
        { mode, query, tags, limit: topK },
        db,
      );

      if (results.length === 0) {
        return 'No results found.';
      }

      // Format results for the LLM
      const formatted = await Promise.all(
        results.map(async (r: FileSearchResult, i: number) => {
          // Resolve file title
          const file = await db.getDoc(collections.file, r.fileId);
          const title = file?.title ?? 'Unknown';
          return (
            `[${i + 1}] (score: ${r.score.toFixed(3)}) — ${title}\n` +
            `fileId: ${r.fileId} | chars: ${r.charStart}-${r.charEnd}\n` +
            r.text
          );
        }),
      );

      return formatted.join('\n\n---\n\n');
    }

    case 'create_document': {
      const title = args.title as string;
      const body = args.body as string;

      const now = new Date();
      const file = {
        _id: nanoid(),
        version: 1,
        created: now,
        updated: now,
        type: 'document',
        title,
        markdown: body,
        text: body,
        lang: 'en',
        tags: ['bahai', 'compilation'],
        userId,
        communityOwnerIds: [],
      };
      await db.setDoc(collections.file, file);

      return `Document created: "${title}" (id: ${file._id})`;
    }

    case 'get_full_passage': {
      const fileId = args.file_id as string;
      const charStart = args.char_start as number;
      const charEnd = args.char_end as number;

      const file = await db.getDoc(collections.file, fileId);
      if (!file?.text) {
        return 'File not found or has no text content.';
      }

      // Expand range by ~500 chars in each direction for context
      const expandedStart = Math.max(0, charStart - 500);
      const expandedEnd = Math.min(file.text.length, charEnd + 500);
      const passage = file.text.slice(expandedStart, expandedEnd);

      return (
        `Full passage from "${file.title}" (chars ${expandedStart}-${expandedEnd}):\n\n` +
        passage
      );
    }

    default:
      return `Unknown tool: ${toolName}`;
  }
}

// ── AI Chat handler ─────────────────────────────────────────────────
// Coverage exemption: This file handles complex async WebSocket message processing
// with external API calls (textGen). The async patterns and error handling are tested
// via integration tests. Unit testing would require extensive mocking of the WebSocket
// interface and the external textGen API response shapes.

const MAX_TOOL_ROUNDS = 5;

export function createAiChatHandler(getDb: () => any) {
  return (ws: any, userId: string, msg: unknown): boolean => {
    const db = getDb();
    // Check if this is a conv:ai-message type
    // Support both raw { type, text, conversationId } and wrapped { type, data: { text, conversationId } }
    const raw = msg as { type?: string; text?: string; conversationId?: string; data?: { type?: string; text?: string; conversationId?: string } };
    const message = raw.type === 'conv:ai-message' ? raw : raw.data?.type === 'conv:ai-message' ? raw.data : null;
    if (!message) return false;

    const userText = message.text ?? '';
    const conversationId = message.conversationId ?? nanoid();

    // Handle async in the background
    void (async () => {
      try {
        // Send typing indicator
        ws.send(JSON.stringify({
          type: 'conv:typing',
          conversationId,
          typing: true,
        }));

        const messages: TextGenMessage[] = [
          { role: 'system', content: getSystemInstruction() },
          { role: 'user', content: userText },
        ];

        let round = 0;
        let finalContent = '';

        while (round < MAX_TOOL_ROUNDS) {
          round++;
          const response = await callTextGen(messages, TOOLS);
          const assistantMsg = response.message;

          // Add assistant message to history
          messages.push(assistantMsg as TextGenMessage);

          // If no tool calls, we have the final response
          if (!assistantMsg.tool_calls || assistantMsg.tool_calls.length === 0) {
            finalContent = assistantMsg.content ?? '';
            break;
          }

          // Execute tool calls
          for (const toolCall of assistantMsg.tool_calls) {
            const args = JSON.parse(toolCall.function.arguments) as Record<string, unknown>;
            const result = await executeTool(toolCall.function.name, args, db, userId);

            messages.push({
              role: 'tool',
              content: result,
              tool_call_id: toolCall.id,
            });
          }
        }

        // Send the final response
        ws.send(JSON.stringify({
          type: 'conv:ai-response',
          conversationId,
          text: finalContent,
        }));
      } catch (err) {
        console.error('[aiChat] Error:', err);
        ws.send(JSON.stringify({
          type: 'conv:ai-response',
          conversationId,
          text: 'Sorry, an error occurred while processing your request.',
          error: true,
        }));
      } finally {
        ws.send(JSON.stringify({
          type: 'conv:typing',
          conversationId,
          typing: false,
        }));
      }
    })();

    return true; // handled
  };
}
