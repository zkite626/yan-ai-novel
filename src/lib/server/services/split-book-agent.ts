type SplitBookSource = {
  fileName: string;
  text: string;
};

export type SplitBookChapter = {
  chapter: number;
  title: string;
  content: string;
  source: string;
};

export type SplitBookResult = {
  chapters: SplitBookChapter[];
  mergedLength: number;
  sourceCount: number;
};

const headingRegex = /^(\s*(?:第[\d一二三四五六七八九十百千零〇两]+章[^\n]{0,40}|chapter\s*\d+[^\n]{0,40}|CHAPTER\s*\d+[^\n]{0,40}))\s*$/gim;

function normalizeText(input: string): string {
  return input.replace(/\r\n/g, "\n").replace(/\u0000/g, "").trim();
}

function splitByHeading(text: string, source: string): Array<Omit<SplitBookChapter, "chapter">> {
  const normalized = normalizeText(text);
  if (!normalized) {
    return [];
  }

  const matches = Array.from(normalized.matchAll(headingRegex));

  if (matches.length === 0) {
    return splitByLength(normalized, source);
  }

  const segments: Array<Omit<SplitBookChapter, "chapter">> = [];
  for (let i = 0; i < matches.length; i += 1) {
    const current = matches[i];
    const start = current.index ?? 0;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? normalized.length) : normalized.length;
    const block = normalized.slice(start, end).trim();
    if (!block) {
      continue;
    }

    const lines = block.split("\n");
    const rawTitle = (lines[0] ?? "").trim();
    const title = rawTitle.length <= 48 ? rawTitle : "";
    const body = (title ? lines.slice(1).join("\n") : block).trim();

    if (!body) {
      continue;
    }

    segments.push({
      title: title || "未命名章节",
      content: body,
      source,
    });
  }

  return segments.length > 0 ? segments : splitByLength(normalized, source);
}

function splitByLength(text: string, source: string): Array<Omit<SplitBookChapter, "chapter">> {
  const paragraphs = text.split(/\n{2,}/).map((item) => item.trim()).filter(Boolean);
  if (paragraphs.length === 0) {
    return [];
  }

  const targetChunkLength = 3800;
  const minChunkLength = 1600;
  const chunks: Array<Omit<SplitBookChapter, "chapter">> = [];
  let buffer = "";

  for (const paragraph of paragraphs) {
    const candidate = buffer ? `${buffer}\n\n${paragraph}` : paragraph;
    if (candidate.length >= targetChunkLength && buffer.length >= minChunkLength) {
      chunks.push({
        title: `拆分段 ${chunks.length + 1}`,
        content: buffer,
        source,
      });
      buffer = paragraph;
    } else {
      buffer = candidate;
    }
  }

  if (buffer.trim()) {
    chunks.push({
      title: `拆分段 ${chunks.length + 1}`,
      content: buffer.trim(),
      source,
    });
  }

  return chunks;
}

function mergeTinyTail(chapters: Array<Omit<SplitBookChapter, "chapter">>): Array<Omit<SplitBookChapter, "chapter">> {
  if (chapters.length <= 1) {
    return chapters;
  }

  const merged: Array<Omit<SplitBookChapter, "chapter">> = [];
  for (const part of chapters) {
    if (part.content.length < 800 && merged.length > 0) {
      const prev = merged[merged.length - 1];
      merged[merged.length - 1] = {
        ...prev,
        content: `${prev.content}\n\n${part.content}`,
      };
      continue;
    }
    merged.push(part);
  }

  return merged;
}

export function splitBookWithAgent(sources: SplitBookSource[], maxChapters = 300): SplitBookResult {
  const normalizedSources = sources
    .map((item) => ({ fileName: item.fileName || "untitled.txt", text: normalizeText(item.text) }))
    .filter((item) => item.text.length > 0);

  const parsed = normalizedSources.flatMap((source) => splitByHeading(source.text, source.fileName));
  const compacted = mergeTinyTail(parsed).slice(0, maxChapters);

  const chapters: SplitBookChapter[] = compacted.map((item, index) => ({
    chapter: index + 1,
    title: item.title || `第${index + 1}章`,
    content: item.content,
    source: item.source,
  }));

  return {
    chapters,
    mergedLength: normalizedSources.reduce((acc, item) => acc + item.text.length, 0),
    sourceCount: normalizedSources.length,
  };
}
