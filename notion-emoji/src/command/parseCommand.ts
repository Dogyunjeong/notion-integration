/**
 * Detects whether a paragraph block contains an /icon-gen or /image-gen command
 * and extracts the description after the prefix. Returns null for anything that
 * isn't a command (including a prefix with no description).
 */
import { COMMAND_PREFIX, type CommandType, type ParsedCommand } from './commandTypes.js';
import type { NotionBlock, RichText } from '../notion/fetchPageBlocks.js';

// Reads the block's rich text regardless of block type (paragraph, heading,
// list item, to-do, callout, quote, toggle all expose `rich_text` under the
// property named after block.type), so commands work wherever they are typed.
function blockPlainText(block: NotionBlock): string {
  const content = block[block.type];

  if (typeof content !== 'object' || content === null) {
    return '';
  }

  const richText = (content as { rich_text?: RichText[] }).rich_text;

  if (!Array.isArray(richText)) {
    return '';
  }

  return richText.map((segment) => segment.plain_text).join('');
}

function matchCommandType(text: string): CommandType | null {
  const trimmed = text.trimStart();
  const entries = Object.entries(COMMAND_PREFIX) as [CommandType, string][];
  const match = entries.find(([, prefix]) => trimmed.startsWith(`${prefix} `));

  return match?.[0] ?? null;
}

export function parseCommand(block: NotionBlock): ParsedCommand | null {
  const text = blockPlainText(block).trim();
  const type = matchCommandType(text);

  if (type === null) {
    return null;
  }

  const prompt = text.slice(COMMAND_PREFIX[type].length).trim();

  if (prompt === '') {
    return null;
  }

  return { type, prompt, blockId: block.id };
}
