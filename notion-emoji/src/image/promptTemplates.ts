/**
 * Wraps a user's free-text description into a generation prompt. Two variants:
 * - iconPromptTemplate: small, centered, instantly readable as a page icon.
 * - imagePromptTemplate: a richer illustration for a body image block.
 */

export function iconPromptTemplate(description: string): string {
  return [
    `A clean, minimal flat app icon of: ${description}.`,
    'Centered single subject, simple bold shapes, limited color palette,',
    'soft solid background, no text, no words, vector style,',
    'highly legible when scaled down to a small icon.',
  ].join(' ');
}

export function imagePromptTemplate(description: string): string {
  return [
    `A polished digital illustration of: ${description}.`,
    'Rich detail, balanced composition, pleasing lighting and color,',
    'no text, no words, suitable as a featured image inside a document.',
  ].join(' ');
}
