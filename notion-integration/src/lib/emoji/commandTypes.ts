/** Shared types for the magic-text commands users type inside a Notion page. */

export type CommandType = 'page-icon' | 'icon' | 'image' | 'thumbnail';

export type ParsedCommand = {
  type: CommandType;
  prompt: string;
  blockId: string;
};

/** The text prefix that selects each command target. */
export const COMMAND_PREFIX: Record<CommandType, string> = {
  'page-icon': '/page-icon-gen',
  icon: '/icon-gen',
  image: '/image-gen',
  thumbnail: '/thumbnail-gen',
};
