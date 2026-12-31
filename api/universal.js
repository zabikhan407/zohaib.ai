const PROVIDERS = [
  { name: "Shangxin AI", type: "openai", baseUrl: "https://api.shangxinai.com/v1", prefixes: ["sk-sx-"] },
  { name: "Soulex", type: "openai", baseUrl: "https://soulex.cc/v1", prefixes: ["sk-sx-"] },
  { name: "SearchX (Web Search & Answer)", type: "searchx", baseUrl: "https://searchx.dev/api/v1", prefixes: ["sk-sx-"] },
  { name: "OpenRouter", type: "openai", baseUrl: "https://openrouter.ai/api/v1", prefixes: ["sk-or-"] },
  { name: "Groq", type: "openai", baseUrl: "https://api.groq.com/openai/v1", prefixes: ["gsk_"] },
  { name: "xAI (Grok)", type: "openai", baseUrl: "https://api.x.ai/v1", prefixes: ["xai-"] },
  { name: "Google Gemini", type: "openai", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", prefixes: ["AIza"] },
  { name: "NVIDIA NIM", type: "openai", baseUrl: "https://integrate.api.nvidia.com/v1", prefixes: ["nvapi-"] },
  { name: "Anthropic (Claude)", type: "anthropic", baseUrl: "https://api.anthropic.com/v1", prefixes: ["sk-ant-"] },
  { name: "OpenAI", type: "openai", baseUrl: "https://api.openai.com/v1", prefixes: ["sk-proj-", "sk-svcacct-", "sk-"] },
  { name: "DeepSeek", type: "openai", baseUrl: "https://api.deepseek.com/v1", prefixes: ["sk-"] }
];

async function checkProvider(provider, apiKey) {
  const signal = AbortSignal.timeout(6000);

  if (provider.type === "searchx") {
    const res = await fetch(`${provider.baseUrl}/suggest?q=ai`, {
      headers: { "Authorization": `Bearer ${apiKey}` },
      signal
    });
    if (res.ok) {
      return {
        detected: true,
        provider: provider.name,
        type: "searchx",
        baseUrl: provider.baseUrl,
        models: ["searchx-answer", "searchx-web-search"]
      };
    }
    return null;
  }

  if (provider.type === "anthropic") {
    const res = await fetch(`${provider.baseUrl}/models`, {
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      signal
    });
    if (res.ok) {
      const data = await res.json();
      const models = Array.isArray(data?.data) ? data.data.map(m => m.id).sort() : ["claude-sonnet-4-5"];
      return { detected: true, provider: provider.name, type: "anthropic", baseUrl: provider.baseUrl, models };
    }
    return null;
  }

  const res = await fetch(`${provider.baseUrl}/models`, {
    headers: { "Authorization": `Bearer ${apiKey}` },
    signal
  });
  if (res.ok) {
    const data = await res.json();
    const models = Array.isArray(data?.data) ? data.data.map(m => m.id).sort() : [];
    if (models.length > 0) {
      return { detected: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models };
    }
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { action, apiKey, customBaseUrl, providerType, baseUrl, model, messages } = req.body || {};
  if (!apiKey) return res.status(400).json({ error: "API key khali hai!" });

  try {
    if (action === "detect") {
      if (customBaseUrl) {
        const cleanUrl = customBaseUrl.replace(/\/+$/, "");
        const result = await checkProvider({ name: "Custom URL", type: "openai", baseUrl: cleanUrl }, apiKey);
        if (result) return res.status(200).json(result);
        return res.status(404).json({ error: "Is Custom URL par key work nahi ki." });
      }

      const matchedFirst = PROVIDERS.filter(p => p.prefixes.some(pre => apiKey.startsWith(pre)));
      const rest = PROVIDERS.filter(p => !matchedFirst.includes(p));
      const ordered = matchedFirst.length > 0 ? [...matchedFirst, ...rest.slice(0, 3)] : PROVIDERS;

      const checks = await Promise.allSettled(ordered.map(p => checkProvider(p, apiKey)));
      for (const c of checks) {
        if (c.status === "fulfilled" && c.value) {
          return res.status(200).json(c.value);
        }
      }

      return res.status(404).json({
        error: "Key kisi known provider se match nahi hui (ya key expire/invalid hai). Neeche Custom Base URL daal kar bhi try kar sakte hain."
      });
    }

    if (action === "chat") {
      if (providerType === "searchx") {
        const q = encodeURIComponent(messages?.[messages.length - 1]?.content || "");
        const endpoint = model === "searchx-web-search" ? "search" : "answer";
        const sxRes = await fetch(`${baseUrl}/${endpoint}?q=${q}`, {
          headers: { "Authorization": `Bearer ${apiKey}` }
        });
        const sxData = await sxRes.json();
        if (!sxRes.ok) return res.status(sxRes.status).json({ error: JSON.stringify(sxData) });

        if (endpoint === "answer") {
          const sources = (sxData.sources || []).slice(0, 5).map((s, i) => `${i + 1}. ${s.title || s.url} (${s.url})`).join("\n");
          return res.status(200).json({ reply: `${sxData.answer || JSON.stringify(sxData)}\n\nSources:\n${sources}` });
        } else {
          const results = (sxData.results || []).slice(0, 5).map((r, i) => `${i + 1}. ${r.title}\n${r.url}\n${r.snippet || ""}`).join("\n\n");
          return res.status(200).json({ reply: results || JSON.stringify(sxData) });
        }
      }

      if (providerType === "anthropic") {
        const antRes = await fetch(`${baseUrl}/messages`, {
          method: "POST",
          headers: {
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ model, max_tokens: 2048, messages })
        });
        const antData = await antRes.json();
        if (!antRes.ok) return res.status(antRes.status).json({ error: antData?.error?.message || JSON.stringify(antData) });
        return res.status(200).json({ reply: antData?.content?.[0]?.text || "No reply" });
      }

      const oaRes = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiKey}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ model, messages })
      });
      const oaData = await oaRes.json();
      if (!oaRes.ok) return res.status(oaRes.status).json({ error: oaData?.error?.message || JSON.stringify(oaData) });
      return res.status(200).json({ reply: oaData?.choices?.[0]?.message?.content || "No reply" });
    }

    return res.status(400).json({ error: "Invalid action" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
