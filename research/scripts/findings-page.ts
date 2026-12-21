/**
 * Builds a Groundwork findings page from a findings.md in the shape
 * research/references/publish.md describes.
 *
 * Run it from a scratch folder, away from any node_modules, so Bun fetches
 * @timmo001/groundwork-pages itself:
 *   bun run findings-page.ts findings.md findings.html
 *
 * Interim: once groundwork-pages ships a `findings` template, use that.
 */
import { assets } from "@timmo001/groundwork-pages/assets";
import {
  alert,
  backTo,
  chip,
  diagram,
  escape,
  expansion,
  heading,
  list,
  page,
  paragraph,
  pointsTo,
  raw,
  section,
  table,
  type Content,
  type Tone,
} from "@timmo001/groundwork-pages";

const tagTones = new Map<string, Tone>([
  ["documented", "info"],
  ["template", "accent"],
  ["maintainer practice", "warning"],
  ["one-off", "neutral"],
  ["implemented", "success"],
  ["measured", "info"],
  ["opinion", "neutral"],
  ["secondary", "warning"],
]);

const toneOf = (tag: string): Tone => tagTones.get(tag) ?? "neutral";

const tagNames = [...tagTones.keys()].join("|");

const tagParens = new RegExp(
  `\\s\\(((?:\`(?:${tagNames})\`)(?:, \`(?:${tagNames})\`)*)\\)`,
  "g",
);

const tagChip = (tag: string) => chip(tag, { tone: toneOf(tag) }).value;

const token =
  /`([^`]+)`|\*\*(.+?)\*\*|\[((?:[^\][]|\[[^\]]*\])+)\]\(([^)\s]+)\)|\*([^*\n]+)\*/g;

const inlineRaw = (text: string): string => {
  let out = "";
  let last = 0;

  for (const match of text.matchAll(token)) {
    out += escape(text.slice(last, match.index));
    last = match.index + match[0].length;

    if (match[1] !== undefined) {
      out += tagTones.has(match[1]) ? tagChip(match[1]) : `<code>${escape(match[1])}</code>`;
    } else if (match[2] !== undefined) {
      out += `<strong>${inlineRaw(match[2])}</strong>`;
    } else if (match[3] !== undefined) {
      out += `<a href="${escape(match[4] ?? "")}">${inlineRaw(match[3])}</a>`;
    } else {
      out += `<em>${inlineRaw(match[5] ?? "")}</em>`;
    }
  }

  return out + escape(text.slice(last));
};

/** Inline Markdown to markup. A tag-only parenthesis becomes bare chips. */
const inline = (text: string) =>
  inlineRaw(text.replace(tagParens, (_all, group: string) => ` ${group.split(", ").join(" ")}`));

const plain = (text: string) =>
  text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replaceAll("`", "")
    .replaceAll("**", "");

interface Item {
  text: string;
  ordered: boolean;
  indent: number;
  col: number;
  children: Item[];
  trailing: string[];
}

type Block =
  | { type: "h"; level: number; text: string }
  | { type: "p"; text: string }
  | { type: "list"; items: Item[] }
  | { type: "table"; header: string[]; rows: string[][] }
  | { type: "fence"; lang: string; text: string };

const marker = /^(\s*)([-*]|\d+\.)\s+(.*)$/;

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.trim());

const parse = (source: string): Block[] => {
  const lines = source.split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (line.trim() === "") {
      i++;
      continue;
    }

    const head = /^(#{1,6})\s+(.*)$/.exec(line);

    if (head) {
      blocks.push({ type: "h", level: head[1]?.length ?? 1, text: head[2] ?? "" });
      i++;
      continue;
    }

    const fence = /^```(\w*)$/.exec(line);

    if (fence) {
      const body: string[] = [];
      i++;

      while (i < lines.length && !/^```$/.test(lines[i] ?? "")) {
        body.push(lines[i] ?? "");
        i++;
      }

      i++;
      blocks.push({ type: "fence", lang: fence[1] ?? "", text: body.join("\n") });
      continue;
    }

    if (line.startsWith("|")) {
      const rows: string[][] = [];

      while (i < lines.length && (lines[i] ?? "").startsWith("|")) {
        rows.push(cells(lines[i] ?? ""));
        i++;
      }

      blocks.push({ type: "table", header: rows[0] ?? [], rows: rows.slice(2) });
      continue;
    }

    if (marker.test(line)) {
      const root: Item[] = [];
      const stack: Item[] = [];

      while (i < lines.length) {
        const current = lines[i] ?? "";

        if (current.trim() === "") {
          let j = i;

          while (j < lines.length && (lines[j] ?? "").trim() === "") j++;

          if (j < lines.length && marker.test(lines[j] ?? "")) {
            i = j;
            continue;
          }

          break;
        }

        const m = marker.exec(current);

        if (m) {
          const indent = (m[1] ?? "").length;
          const mark = m[2] ?? "-";

          const item: Item = {
            text: m[3] ?? "",
            ordered: /\d/.test(mark),
            indent,
            col: indent + mark.length + 1,
            children: [],
            trailing: [],
          };

          while (stack.length > 0 && (stack.at(-1)?.indent ?? 0) >= indent) stack.pop();

          const parent = stack.at(-1);

          (parent === undefined ? root : parent.children).push(item);
          stack.push(item);
          i++;
          continue;
        }

        const indent = current.length - current.trimStart().length;

        if (indent === 0) break;

        const owner = [...stack].reverse().find((item) => item.col <= indent);

        if (owner === undefined) break;

        if (owner.children.length > 0) owner.trailing.push(current.trim());
        else owner.text += ` ${current.trim()}`;

        i++;
      }

      blocks.push({ type: "list", items: root });
      continue;
    }

    const para: string[] = [];

    while (
      i < lines.length &&
      (lines[i] ?? "").trim() !== "" &&
      !/^(#{1,6}\s|```|\|)/.test(lines[i] ?? "") &&
      !marker.test(lines[i] ?? "")
    ) {
      para.push((lines[i] ?? "").trim());
      i++;
    }

    blocks.push({ type: "p", text: para.join(" ") });
  }

  return blocks;
};

const listHtml = (items: Item[], top = true): string => {
  const tag = items[0]?.ordered === true ? "ol" : "ul";

  return `<${tag}${top ? ' class="gw-report-list"' : ""}>${items
    .map(
      (item) =>
        `<li>${inline(item.text)}${
          item.children.length > 0 ? listHtml(item.children, false) : ""
        }${item.trailing.map((t) => `<p>${inline(t)}</p>`).join("")}</li>`,
    )
    .join("")}</${tag}>`;
};

const slug = (text: string) =>
  plain(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const rawInline = (text: string) => raw(inline(text));

const tagCell = (cell: string) => {
  const tags = plain(cell)
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");

  return { value: tags.join(", "), chips: tags.map((tag) => ({ text: tag, tone: toneOf(tag) })) };
};

// A cell takes one link, so only a cell that is a single link keeps it
const textCell = (cell: string) => {
  const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(cell.trim());

  if (link !== null) return { text: plain(link[1] ?? ""), href: link[2] };

  if (/\]\([^)]*\)/.test(cell)) {
    console.warn(`Table cell "${plain(cell).slice(0, 40)}" mixes text and links: the links are dropped. Move them into a list.`);
  }

  return plain(cell);
};

const renderTable = (block: Extract<Block, { type: "table" }>, label: string) => {
  const tagColumn = block.header.findIndex((cell) => /^tags?$/i.test(plain(cell)));

  const length = (index: number) =>
    Math.max(0, ...block.rows.map((row) => plain(row[index] ?? "").length));

  // Only the longest column takes the spare width; the table sizes the rest
  const wideColumn = block.header.reduce(
    (best, _cell, index) =>
      index !== tagColumn && (best === -1 || length(index) > length(best)) ? index : best,
    -1,
  );

  return table({
    label,
    search: "never",
    columns: block.header.map((cell, index) =>
      index === wideColumn
        ? { id: `c${index}`, header: plain(cell), wide: true }
        : { id: `c${index}`, header: plain(cell) },
    ),
    rows: block.rows.map((row) =>
      Object.fromEntries(
        block.header.map((_cell, index) => [
          `c${index}`,
          index === tagColumn ? tagCell(row[index] ?? "") : textCell(row[index] ?? ""),
        ]),
      ),
    ),
  });
};

const renderBlock = (block: Block, under: string): Content => {
  switch (block.type) {
    case "h":
      return heading(rawInline(block.text));
    case "p":
      return paragraph(rawInline(block.text));
    case "list":
      return raw(listHtml(block.items));
    case "table":
      return renderTable(block, under);
    case "fence":
      return block.lang === "mermaid"
        ? [raw("<!-- prettier-ignore -->\n"), diagram({ mermaid: block.text, label: `Diagram: ${under}` })]
        : raw(`<pre><code>${escape(block.text)}</code></pre>`);
  }
};

interface Part {
  title: string;
  blocks: Block[];
}

const [inputPath, outputPath] = process.argv.slice(2);

if (inputPath === undefined || outputPath === undefined) {
  throw new Error("Usage: bun run findings-page.ts <findings.md> <out.html>");
}

const blocks = parse(await Bun.file(inputPath).text());
const title = blocks.find((b) => b.type === "h" && b.level === 1);
const pageTitle = title?.type === "h" ? title.text : "Findings";

const intro: Block[] = [];
const parts: Part[] = [];

for (const block of blocks) {
  if (block.type === "h" && block.level === 1) continue;

  if (block.type === "h" && block.level === 2) parts.push({ title: block.text, blocks: [] });
  else if (parts.length === 0) intro.push(block);
  else parts.at(-1)?.blocks.push(block);
}

const summary = parts.find((p) => p.title === "Summary");
const summaryBlock = summary?.blocks[0];

if (summaryBlock?.type !== "list") throw new Error('Needs a "## Summary" section that opens with a list');

const gapsTitle = /^gaps\b/i;
const body = parts.filter((p) => p !== summary);

const sourcesPart = body.find((p) => p.title === "Sources");

const gapContent = (part: Part): Content =>
  part.blocks.map((block): Content => {
    if (block.type !== "list") return renderBlock(block, part.title);

    return block.items.map((item, index) => [
      heading(rawInline(`${index + 1}. ${item.text}`)),
      item.children.length > 0 ? raw(listHtml(item.children)) : "",
    ]);
  });

const sourceContent = (part: Part): Content => {
  const loose: Block[] = [];
  const groups: Part[] = [];

  for (const block of part.blocks) {
    if (block.type === "h") groups.push({ title: block.text, blocks: [] });
    else (groups.at(-1)?.blocks ?? loose).push(block);
  }

  return [
    loose.map((block) => renderBlock(block, part.title)),
    groups.map((group) => {
      const match = /^(.*?)\s+\(`([^`]+)`\)$/.exec(group.title);
      const tag = match?.[2];

      return expansion(
        {
          heading: match?.[1] ?? group.title,
          aside: tag === undefined ? undefined : raw(tagChip(tag)),
        },
        group.blocks.map((block) => renderBlock(block, group.title)),
      );
    }),
  ];
};

const sectionContent = (part: Part): Content => {
  const content =
    part === sourcesPart
      ? sourceContent(part)
      : gapsTitle.test(part.title)
        ? gapContent(part)
        : part.blocks.map((block) => renderBlock(block, part.title));

  return section({ id: slug(part.title), title: part.title }, [content, backTo("#summary")]);
};

// The first paragraph is the page description, which the header shows
const firstParagraph = intro.find((b) => b.type === "p");

const markup = page({
  kind: "findings",
  title: pageTitle,
  description: firstParagraph?.type === "p" ? plain(firstParagraph.text) : pageTitle,
  assets: await assets(),
  meta: [chip(new Date().toISOString().slice(0, 10))],
  body: [
    intro.flatMap((block) => (block === firstParagraph ? [] : [renderBlock(block, pageTitle)])),
    alert({ tone: "info", heading: "Summary", id: "summary" }, raw(listHtml(summaryBlock.items))),
    list(body.map((part) => pointsTo(`#${slug(part.title)}`, part.title))),
    body.map(sectionContent),
  ],
});

await Bun.write(outputPath, markup);

console.log(`Wrote ${outputPath}`);
