#!/usr/bin/env node

const API_BASE = process.env.YAN_API_BASE ?? "http://127.0.0.1:3000";

function printHelp() {
  console.log(`Yan CLI (v1.0.0)\n\nUsage:\n  yan init <title> [genre] [targetChapters]\n  yan book list|get|delete <bookId>\n  yan setup init-templates <bookId>\n  yan setup load <bookId>\n  yan setup show <bookId>\n  yan threads list <bookId>\n  yan threads create <bookId> --id <threadId> --name <name> [--type subplot]\n  yan threads update <bookId> <threadId> [--name xxx] [--status active]\n  yan threads delete <bookId> <threadId>\n  yan write <bookId> <chapter>\n  yan audit <bookId> <chapter>\n  yan revise <bookId> <chapter> [mode]\n  yan revise <content> <instruction>\n  yan status [bookId]\n  yan export <bookId> [txt|md]\n  yan doctor\n\nEnv:\n  YAN_API_BASE (default: http://127.0.0.1:3000)`);
}

function parseCliArgs(args) {
  const flags = {};
  const positional = [];

  for (let i = 0; i < args.length; i += 1) {
    const token = args[i];
    if (token.startsWith("--")) {
      const key = token.slice(2);
      const next = args[i + 1];
      if (next && !next.startsWith("--")) {
        flags[key] = next;
        i += 1;
      } else {
        flags[key] = "true";
      }
    } else {
      positional.push(token);
    }
  }

  return { flags, positional };
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
    ...options,
  });

  let body;
  try {
    body = await response.json();
  } catch {
    body = {};
  }

  if (!response.ok) {
    const reason = body?.error || `HTTP ${response.status}`;
    throw new Error(`${path} failed: ${reason}`);
  }

  return body;
}

async function run() {
  const args = process.argv.slice(2);
  const [cmd, ...rest] = args;

  if (!cmd || cmd === "-h" || cmd === "--help") {
    printHelp();
    return;
  }

  if (cmd === "init") {
    const [title, genre = "未分类", targetChaptersRaw = "100"] = rest;
    if (!title) {
      throw new Error("init requires title");
    }
    const targetChapters = Number(targetChaptersRaw);
    const data = await request("/api/books", {
      method: "POST",
      body: JSON.stringify({ title, genre, targetChapters }),
    });
    console.log(JSON.stringify(data.book, null, 2));
    return;
  }

  if (cmd === "book") {
    const [action, bookId] = rest;
    if (action === "list") {
      const data = await request("/api/books");
      console.log(JSON.stringify(data.books, null, 2));
      return;
    }
    if (action === "get" && bookId) {
      const data = await request(`/api/books/${bookId}`);
      console.log(JSON.stringify(data.book, null, 2));
      return;
    }
    if (action === "delete" && bookId) {
      const data = await request(`/api/books/${bookId}`, { method: "DELETE" });
      console.log(JSON.stringify(data, null, 2));
      return;
    }
    throw new Error("book command usage: book list|get <bookId>|delete <bookId>");
  }

  if (cmd === "setup") {
    const [action, bookId] = rest;
    if (!action || !bookId) {
      throw new Error("setup command usage: setup init-templates|load|show <bookId>");
    }

    if (action === "init-templates" || action === "init") {
      const data = await request(`/api/books/${bookId}/setup/init`, { method: "POST" });
      console.log(JSON.stringify(data, null, 2));
      return;
    }

    if (action === "load") {
      await request(`/api/books/${bookId}/setup/load`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      const status = await request(`/api/books/${bookId}/setup/status`);
      console.log(JSON.stringify(status, null, 2));
      return;
    }

    if (action === "show") {
      const [characters, world, events] = await Promise.all([
        request(`/api/books/${bookId}/setup/characters`),
        request(`/api/books/${bookId}/setup/world`),
        request(`/api/books/${bookId}/setup/events`),
      ]);
      console.log(JSON.stringify({ characters: characters.data, world: world.data, events: events.data }, null, 2));
      return;
    }

    throw new Error("setup command usage: setup init-templates|load|show <bookId>");
  }

  if (cmd === "threads") {
    const { positional, flags } = parseCliArgs(rest);
    const [action, bookId, threadId] = positional;
    if (!action || !bookId) {
      throw new Error("threads command usage: threads list|create|update|delete <bookId> [threadId]");
    }

    if (action === "list") {
      const [threads, status] = await Promise.all([
        request(`/api/books/${bookId}/threads`),
        request(`/api/books/${bookId}/threads/status`),
      ]);
      console.log(JSON.stringify({ threads: threads.threads, status: status.status }, null, 2));
      return;
    }

    if (action === "create") {
      const payload = {
        id: flags.id,
        title: flags.name || flags.title || "未命名线程",
        type: flags.type || "subplot",
        status: flags.status || "active",
        lastChapter: Number(flags.lastChapter || flags.last_chapter || 0),
        povCharacterId: flags.pov || flags.povCharacterId,
        weight: flags.weight ? Number(flags.weight) : undefined,
        goal: flags.goal,
      };
      const data = await request(`/api/books/${bookId}/threads`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
      console.log(JSON.stringify(data.thread, null, 2));
      return;
    }

    if (action === "update") {
      if (!threadId) {
        throw new Error("threads update requires <threadId>");
      }
      const payload = {
        title: flags.name || flags.title,
        type: flags.type,
        status: flags.status,
        lastChapter: flags.lastChapter || flags.last_chapter ? Number(flags.lastChapter || flags.last_chapter) : undefined,
        povCharacterId: flags.pov || flags.povCharacterId,
        weight: flags.weight ? Number(flags.weight) : undefined,
        goal: flags.goal,
      };
      const data = await request(`/api/books/${bookId}/threads/${threadId}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      console.log(JSON.stringify(data.thread, null, 2));
      return;
    }

    if (action === "delete") {
      if (!threadId) {
        throw new Error("threads delete requires <threadId>");
      }
      const data = await request(`/api/books/${bookId}/threads/${threadId}`, {
        method: "DELETE",
      });
      console.log(JSON.stringify(data, null, 2));
      return;
    }

    throw new Error("threads command usage: threads list|create|update|delete <bookId> [threadId]");
  }

  if (cmd === "write") {
    const [bookId, chapterRaw] = rest;
    if (!bookId || !chapterRaw) {
      throw new Error("write requires <bookId> <chapter>");
    }
    const chapter = Number(chapterRaw);
    const data = await request("/api/action/write", {
      method: "POST",
      body: JSON.stringify({ bookId, chapter }),
    });
    console.log(JSON.stringify(data.chapter, null, 2));
    return;
  }

  if (cmd === "audit") {
    const [bookId, chapterRaw] = rest;
    if (!bookId || !chapterRaw) {
      throw new Error("audit requires <bookId> <chapter>");
    }
    const chapter = Number(chapterRaw);
    const data = await request("/api/action/audit", {
      method: "POST",
      body: JSON.stringify({ bookId, chapter }),
    });
    console.log(JSON.stringify(data.report, null, 2));
    return;
  }

  if (cmd === "revise") {
    const [arg1, arg2, arg3] = rest;
    if (!arg1 || !arg2) {
      throw new Error("revise requires <bookId> <chapter> [mode] OR <content> <instruction>");
    }

    if (!Number.isNaN(Number(arg2))) {
      const bookId = arg1;
      const chapter = Number(arg2);
      const mode = arg3 || "spot-fix";
      const data = await request("/api/action/revise", {
        method: "POST",
        body: JSON.stringify({ bookId, chapter, mode }),
      });
      console.log(JSON.stringify({ ok: data.ok, chapter: data.chapter?.chapter }, null, 2));
      return;
    }

    const content = arg1;
    const instruction = arg2;
    const data = await request("/api/action/revise", {
      method: "POST",
      body: JSON.stringify({ content, instruction }),
    });
    console.log(data.revised ?? data.chapter?.content ?? "");
    return;
  }

  if (cmd === "status") {
    const [bookId] = rest;
    if (!bookId) {
      const data = await request("/api/settings/status");
      console.log(JSON.stringify(data, null, 2));
      return;
    }

    const [book, chapters, setupStatus, threadsStatus] = await Promise.all([
      request(`/api/books/${bookId}`),
      request(`/api/books/${bookId}/chapters`),
      request(`/api/books/${bookId}/setup/status`),
      request(`/api/books/${bookId}/threads/status`),
    ]);
    console.log(
      JSON.stringify(
        {
          book: book.book,
          chapters: chapters.chapters?.length ?? 0,
          setup: setupStatus.status,
          threads: threadsStatus.status,
        },
        null,
        2,
      ),
    );
    return;
  }

  if (cmd === "export") {
    const [bookId, format = "txt"] = rest;
    if (!bookId) {
      throw new Error("export requires <bookId>");
    }
    const data = await request("/api/action/export", {
      method: "POST",
      body: JSON.stringify({ bookId, format }),
    });
    console.log(JSON.stringify(data.exported, null, 2));
    return;
  }

  if (cmd === "doctor") {
    const data = await request("/api/health");
    console.log(JSON.stringify(data, null, 2));
    return;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

run().catch((error) => {
  console.error(`[yan-cli] ${error.message}`);
  process.exitCode = 1;
});
