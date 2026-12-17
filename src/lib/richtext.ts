/**
 * Tiny, safe formatter for admin-written text. No raw HTML is ever emitted:
 * the renderer returns structured blocks that React renders as text nodes.
 *
 *   blank line   -> new paragraph
 *   "## Title"   -> sub-heading
 */
export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string };

export function parseBlocks(input: string): Block[] {
  return input
    .replace(/\r\n/g, "\n")
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk): Block => {
      const m = chunk.match(/^#{1,3}\s+(.*)$/s);
      return m ? { type: "h", text: m[1].trim() } : { type: "p", text: chunk };
    });
}
