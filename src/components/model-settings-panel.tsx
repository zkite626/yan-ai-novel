"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { SavedModelSettings } from "@/lib/types";

type ProviderType = "deepseek" | "openai-compatible" | "ollama";

export function ModelSettingsPanel({
  initialSettings,
  commonModels,
}: {
  initialSettings: SavedModelSettings;
  commonModels: readonly string[];
}) {
  const [provider, setProvider] = useState<ProviderType>(initialSettings.provider);
  const [model, setModel] = useState(initialSettings.model);
  const [baseUrl, setBaseUrl] = useState(initialSettings.baseUrl ?? "");
  const [apiKey, setApiKey] = useState(initialSettings.apiKey ?? "");
  const [prompt, setPrompt] = useState("请为这本小说生成一个富有戏剧张力的开篇段落（120字以内）。");
  const [response, setResponse] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "testing">("idle");
  const [message, setMessage] = useState("");

  const providerHint = useMemo(() => {
    if (provider === "deepseek") {
      return "DeepSeek 默认 Base URL: https://api.deepseek.com";
    }
    if (provider === "ollama") {
      return "Ollama 默认 Base URL: http://127.0.0.1:11434";
    }
    return "OpenAI 兼容模式：请填写可用 Base URL 与模型名。";
  }, [provider]);

  async function saveSettings() {
    setStatus("saving");
    setMessage("");

    const result = await fetch("/api/settings/models", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, model, baseUrl, apiKey }),
    });

    const data = (await result.json()) as { error?: string };
    if (!result.ok) {
      setStatus("idle");
      setMessage(data.error ?? "保存失败，请检查输入。");
      return;
    }

    setStatus("idle");
    setMessage("设置已保存。");
  }

  async function testProvider() {
    setStatus("testing");
    setMessage("");
    setResponse("");

    const result = await fetch("/api/llm/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt,
        settings: { provider, model, baseUrl, apiKey },
      }),
    });

    const data = (await result.json()) as { content?: string; error?: string };
    if (!result.ok) {
      setStatus("idle");
      setMessage(data.error ?? "调用失败。");
      return;
    }

    setStatus("idle");
    setResponse(data.content ?? "");
    setMessage("模型调用成功。");
  }

  return (
    <section className="mt-6 space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Provider">
          <select
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            value={provider}
            onChange={(event) => setProvider(event.target.value as ProviderType)}
          >
            <option value="deepseek">deepseek</option>
            <option value="openai-compatible">openai-compatible</option>
            <option value="ollama">ollama</option>
          </select>
        </Field>

        <Field label="Model">
          <input
            list="common-models"
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            value={model}
            onChange={(event) => setModel(event.target.value)}
            placeholder="deepseek-chat"
          />
          <datalist id="common-models">
            {commonModels.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </Field>

        <Field label="Base URL (可手动输入)">
          <input
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            value={baseUrl}
            onChange={(event) => setBaseUrl(event.target.value)}
            placeholder="https://api.deepseek.com"
          />
        </Field>

        <Field label="API Key (可选)">
          <input
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            placeholder="sk-..."
            type="password"
          />
        </Field>
      </div>

      <p className="rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900">{providerHint}</p>

      <Field label="测试 Prompt">
        <textarea
          className="min-h-28 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
        />
      </Field>

      <div className="flex flex-wrap gap-3">
        <button
          className="rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
          disabled={status !== "idle"}
          onClick={saveSettings}
          type="button"
        >
          {status === "saving" ? "保存中..." : "保存设置"}
        </button>
        <button
          className="rounded-full border border-slate-900/30 px-5 py-2 text-sm font-semibold text-slate-900 disabled:opacity-50"
          disabled={status !== "idle"}
          onClick={testProvider}
          type="button"
        >
          {status === "testing" ? "测试中..." : "测试模型调用"}
        </button>
      </div>

      {message ? <p className="text-sm text-slate-700">{message}</p> : null}

      {response ? (
        <article className="rounded-2xl border border-teal-700/20 bg-teal-50/60 p-4">
          <h2 className="text-sm font-semibold text-teal-900">模型返回</h2>
          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-800">{response}</p>
        </article>
      ) : null}
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="space-y-2">
      <span className="block text-xs font-semibold tracking-wide text-slate-600 uppercase">{label}</span>
      {children}
    </label>
  );
}