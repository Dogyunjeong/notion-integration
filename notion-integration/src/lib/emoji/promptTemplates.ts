/**
 * Wraps a user's free-text description into a generation prompt. Three variants:
 * - iconPromptTemplate: small, centered, instantly readable as a page icon.
 * - imagePromptTemplate: a richer illustration for a body image block.
 * - thumbnailPromptTemplate: a wide banner that reads well as a page cover.
 */

export function iconPromptTemplate(description: string): string {
  return [
    `A clean, minimal flat icon of: ${description}.`,
    'Centered single subject, simple bold shapes, limited color palette,',
    'flat solid background that fills the entire square frame edge to edge,',
    'no rounded corners, no app icon shape, no badge, no border, no frame,',
    'no text, no words, vector style, highly legible at small sizes.',
  ].join(' ');
}

export function imagePromptTemplate(description: string): string {
  return [
    `A polished digital illustration of: ${description}.`,
    'Rich detail, balanced composition, pleasing lighting and color,',
    'no text, no words, suitable as a featured image inside a document.',
  ].join(' ');
}

export function thumbnailPromptTemplate(description: string): string {
  return [
    `A wide cinematic banner illustration of: ${description}.`,
    'Panoramic landscape composition, generous empty space, soft depth,',
    'cohesive color palette, pleasing lighting,',
    'no text, no words, suitable as a wide page cover header.',
  ].join(' ');
}
