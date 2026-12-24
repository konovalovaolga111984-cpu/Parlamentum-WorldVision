import sanitizeHtml from "sanitize-html";

/** Серверная очистка HTML редактора (защита от XSS). */
export function cleanHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ["b", "i", "u", "s", "strong", "em", "span", "p", "br", "div", "ul", "ol", "li", "h2", "h3", "blockquote", "font"],
    allowedAttributes: { span: ["style"], div: ["style"], p: ["style"], font: ["color"] },
    allowedStyles: {
      "*": {
        color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\(\s*\d+\s*,\s*\d+\s*,\s*\d+\s*(,\s*[\d.]+\s*)?\)$/],
        "text-align": [/^(left|right|center|justify)$/],
        "font-weight": [/^(bold|normal|\d+)$/],
        "font-style": [/^(italic|normal)$/],
        "text-decoration": [/^[a-z\s-]+$/],
      },
    },
  }).slice(0, 100_000);
}
