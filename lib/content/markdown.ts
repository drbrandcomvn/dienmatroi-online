import "server-only";
import { Marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { slugify } from "@/lib/utils/format";

export interface TocItem { id: string; text: string; level: 2 | 3 }

/** Markdown -> HTML đã lọc an toàn + mục lục tự động từ heading H2/H3. */
export function renderMarkdown(md: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  const used = new Map<string, number>();
  const marked = new Marked({
    gfm: true,
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        const plain = text.replace(/<[^>]+>/g, "");
        let id = slugify(plain) || "muc";
        const n = used.get(id) ?? 0;
        used.set(id, n + 1);
        if (n) id = `${id}-${n}`;
        const level = Math.min(Math.max(depth, 2), 4);
        if (level === 2 || level === 3) toc.push({ id, text: plain, level });
        return `<h${level} id="${id}">${text}</h${level}>`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const external = /^https?:\/\//.test(href) && !href.includes("dienmatroi.online");
        const t = title ? ` title="${title}"` : "";
        return external
          ? `<a href="${href}"${t} target="_blank" rel="noopener noreferrer nofollow">${text}</a>`
          : `<a href="${href}"${t}>${text}</a>`;
      },
    },
  });
  const raw = marked.parse(md ?? "", { async: false }) as string;
  const html = sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h2", "h3", "h4", "figure", "figcaption"]),
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      h2: ["id"], h3: ["id"], h4: ["id"], th: ["align"], td: ["align"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: { img: (tagName, attribs) => ({ tagName, attribs: { ...attribs, loading: "lazy" } }) },
  });
  return { html, toc };
}
