import { readFileSync } from "node:fs";
import path from "node:path";

export type LegalDoc = {
  title: string;
  version: string;
  sections: { heading: string; paragraphs: string[] }[];
};

/**
 * Reads content/legal/<name>.md at build time. Server components only (uses fs).
 * The file is parsed into plain text, never rendered as Markdown:
 * "# " = title, "Version: " = year, "## " = section, blank line = new paragraph.
 */
export function loadLegalDoc(name: "terms" | "privacy"): LegalDoc {
  const raw = readFileSync(path.join(process.cwd(), "content", "legal", `${name}.md`), "utf8");
  const text = raw.replace(/<!--[\s\S]*?-->/g, "");
  const doc: LegalDoc = { title: "", version: "", sections: [] };
  let para: string[] = [];

  const flush = () => {
    const current = doc.sections.at(-1);
    if (para.length && current) current.paragraphs.push(para.join(" "));
    para = [];
  };

  for (const line of text.split(/\r?\n/)) {
    const t = line.trim();
    if (t.startsWith("## ")) {
      flush();
      doc.sections.push({ heading: t.slice(3), paragraphs: [] });
    } else if (t.startsWith("# ")) {
      doc.title = t.slice(2);
    } else if (t.startsWith("Version: ") && !doc.sections.length) {
      doc.version = t.slice(9);
    } else if (!t) {
      flush();
    } else if (doc.sections.length) {
      para.push(t);
    }
  }
  flush();
  return doc;
}
