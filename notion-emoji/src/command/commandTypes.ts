/** Shared types for the magic-text commands users type inside a Notion page. */

export type CommandType = 'icon' | 'image';

export type ParsedCommand = {
  type: CommandType;
  prompt: string;
  blockId: string;
};

/** The text prefix that selects each command target. */
export const COMMAND_PREFIX: Record<CommandType, string> = {
  icon: '/icon-gen',
  image: '/img-gen',
};
