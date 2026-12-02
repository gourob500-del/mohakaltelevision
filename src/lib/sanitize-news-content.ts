import sanitizeHtml from "sanitize-html";

const NEWS_CONTENT_TAGS = [
  "a",
  "blockquote",
  "br",
  "em",
  "h2",
  "h3",
  "i",
  "li",
  "ol",
  "p",
  "strong",
  "u",
  "ul",
];

export function sanitizeNewsContent(content: string): string {
  return sanitizeHtml(content, {
    allowedTags: NEWS_CONTENT_TAGS,
    allowedAttributes: { a: ["href"] },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
  });
}