const PROVIDERS = [
  // sk-sx- gateways & search
  { name: "Shangxin AI", type: "openai", baseUrl: "https://api.shangxinai.com/v1", prefixes: ["sk-sx-"] },
  { name: "Soulex", type: "soulex", baseUrl: "https://soulex.cc/v1", prefixes: ["sk-sx-"] },
  { name: "12Token", type: "openai", baseUrl: "https://api.12token.xyz/v1", prefixes: ["sk-sx-"] },
  { name: "SearchX", type: "searchx", baseUrl: "https://searchx.dev/api/v1", prefixes: ["sk-sx-"] },

  // Major Global AI Providers
  { name: "OpenAI", type: "openai", baseUrl: "https://api.openai.com/v1", prefixes: ["sk-proj-", "sk-svcacct-", "sk-"] },
  { name: "Anthropic (Claude)", type: "anthropic", baseUrl: "https://api.anthropic.com/v1", prefixes: ["sk-ant-"] },
  { name: "Google Gemini", type: "openai", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", prefixes: ["AIza"] },
  { name: "OpenRouter", type: "openrouter", baseUrl: "https://openrouter.ai/api/v1", prefixes: ["sk-or-"] },
  { name: "Groq", type: "openai", baseUrl: "https://api.groq.com/openai/v1", prefixes: ["gsk_"] },
  { name: "DeepSeek", type: "openai", baseUrl: "https://api.deepseek.com/v1", prefixes: ["sk-"] },
  { name: "xAI (Grok)", type: "openai", baseUrl: "https://api.x.ai/v1", prefixes: ["xai-"] },
  { name: "Mistral AI", type: "openai", baseUrl: "https://api.mistral.ai/v1", prefixes: [] },
  { name: "Together AI", type: "openai", baseUrl: "https://api.together.xyz/v1", prefixes: ["tgp_"] },
  { name: "Fireworks AI", type: "openai", baseUrl: "https://api.fireworks.ai/inference/v1", prefixes: ["fw_"] },
  { name: "Cerebras", type: "openai", baseUrl: "https://api.cerebras.ai/v1", prefixes: ["csk-"] },
  { name: "Perplexity", type: "perplexity", baseUrl: "https://api.perplexity.ai", prefixes: ["pplx-"] },
  { name: "Cohere", type: "openai", baseUrl: "https://api.cohere.com/compatibility/v1", prefixes: [] },
  { name: "NVIDIA NIM", type: "public_models_verify", baseUrl: "https://integrate.api.nvidia.com/v1", prefixes: ["nvapi-"] },
  { name: "SambaNova", type: "public_models_verify", baseUrl: "https://api.sambanova.ai/v1", prefixes: [] },
  { name: "DeepInfra", type: "public_models_verify", baseUrl: "https://api.deepinfra.com/v1/openai", prefixes: [] },
  { name: "Hugging Face", type: "huggingface", baseUrl: "https://router.huggingface.co/v1", prefixes: ["hf_"] },
  { name: "SiliconFlow (Global)", type: "openai", baseUrl: "https://api.siliconflow.com/v1", prefixes: ["sk-"] },
  { name: "SiliconFlow (CN)", type: "openai", baseUrl: "https://api.siliconflow.cn/v1", prefixes: ["sk-"] },
  { name: "Moonshot (Kimi)", type: "openai", baseUrl: "https://api.moonshot.ai/v1", prefixes: ["sk-"] },
  { name: "Alibaba Qwen", type: "openai", baseUrl: "https://dashscope-intl.aliyuncs.com/compatible-mode/v1", prefixes: ["sk-"] },
  { name: "Zhipu AI (GLM)", type: "openai", baseUrl: "https://open.bigmodel.cn/api/paas/v4", prefixes: [] }
];

const NON_CHAT_REGEX = /(embedding|whisper|tts|dall-e|moderation|rerank|bge-|imagen|veo-|sora|flux|stable-diffusion|midjourney|audio|realtime|transcribe)/i;

async function safeJson(res) {
  const txt = await res.text();
  try { return JSON.parse(txt); } catch { return { raw: txt.slice(0, 150) }; }
}

function filterChatModels(list) {
  const chatOnly = list.filter(id => !NON_CHAT_REGEX.test(id));
  return (chatOnly.length > 0 ? chatOnly : list).sort();
}

async function pingChat(type, baseUrl, apiKey, model) {
  const signal = AbortSignal.timeout(5500);
  if (type === "anthropic") {
    const r = await fetch(`${baseUrl}/messages`, {
      method: "POST",
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 1, messages: [{ role: "user", content: "hi" }] }),
      signal
    });
    const d = await safeJson(r);
    return { ok: r.ok, status: r.status, error: d?.error?.message };
  }
  if (type === "searchx") {
    const r = await fetch(`${baseUrl}/suggest?q=ai`, {
      headers: { "Authorization": `Bearer ${apiKey}` },
      signal
    });
    return { ok: r.ok, status: r.status };
  }
  const r = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, max_tokens: 1, messages: [{ role: "user", content: "hi" }] }),
    signal
  });
  const d = await safeJson(r);
  return { ok: r.ok, status: r.status, error: d?.error?.message };
}

async function checkProvider(provider, apiKey) {
  const signal = AbortSignal.timeout(5000);

  try {
    if (provider.type === "openrouter") {
      const authRes = await fetch(`${provider.baseUrl}/auth/key`, {
        headers: { "Authorization": `Bearer ${apiKey}` },
        signal
      });
      if (!authRes.ok) return { ok: false, name: provider.name, status: authRes.status };
      const modRes = await fetch(`${provider.baseUrl}/models`, {
        headers: { "Authorization": `Bearer ${apiKey}` },
        signal
      });
      const data = await safeJson(modRes);
      const models = filterChatModels((data?.data || []).map(m => m.id));
      return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models };
    }

    if (provider.type === "huggingface") {
      const whoRes = await fetch("https://huggingface.co/api/whoami-v2", {
        headers: { "Authorization": `Bearer ${apiKey}` },
        signal
      });
      if (!whoRes.ok) return { ok: false, name: provider.name, status: whoRes.status };
      const modRes = await fetch(`${provider.baseUrl}/models`, {
        headers: { "Authorization": `Bearer ${apiKey}` },
        signal
      });
      const data = await safeJson(modRes);
      const models = filterChatModels((data?.data || []).map(m => m.id));
      return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models };
    }

    if (provider.type === "searchx") {
      const res = await fetch(`${provider.baseUrl}/suggest?q=ai`, {
        headers: { "Authorization": `Bearer ${apiKey}` },
        signal
      });
      if (res.ok) {
        return {
          ok: true,
          provider: provider.name,
          type: "searchx",
          baseUrl: provider.baseUrl,
          models: ["searchx-answer", "searchx-web-search"]
        };
      }
      return { ok: false, name: provider.name, status: res.status };
    }

    if (provider.type === "perplexity") {
      const test = await pingChat("openai", provider.baseUrl, apiKey, "sonar");
      if (test.ok) {
        return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models: ["sonar", "sonar-pro", "sonar-reasoning-pro"] };
      }
      return { ok: false, name: provider.name, status: test.status };
    }

    if (provider.type === "anthropic") {
      const res = await fetch(`${provider.baseUrl}/models`, {
        headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
        signal
      });
      if (res.ok) {
        const data = await safeJson(res);
        const models = filterChatModels((data?.data || []).map(m => m.id));
        return { ok: true, provider: provider.name, type: "anthropic", baseUrl: provider.baseUrl, models };
      }
      return { ok: false, name: provider.name, status: res.status };
    }

    if (provider.type === "soulex") {
      const balRes = await fetch(`${provider.baseUrl}/balance`, {
        headers: { "Authorization": `Bearer ${apiKey}` },
        signal
      });
      if (!balRes.ok) return { ok: false, name: provider.name, status: balRes.status };
    }

    // Standard OpenAI-compatible check + anti-fake dummy-key verification
    const [realRes, dummyRes] = await Promise.all([
      fetch(`${provider.baseUrl}/models`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal }),
      fetch(`${provider.baseUrl}/models`, { headers: { "Authorization": "Bearer sk-invalid-probe-000" }, signal }).catch(() => null)
    ]);

    if (!realRes.ok) return { ok: false, name: provider.name, status: realRes.status };

    const data = await safeJson(realRes);
    const models = filterChatModels((data?.data || []).map(m => m.id));
    if (models.length === 0) return { ok: false, name: provider.name, status: "NoModels" };

    // Agar /models endpoint public hai (dummy key par bhi 200 de raha hai), to real 1-token chat se verify karo
    const isPublicModels = provider.type === "public_models_verify" || (dummyRes && dummyRes.ok);
    if (isPublicModels) {
      const verify = await pingChat("openai", provider.baseUrl, apiKey, models[0]);
      if (!verify.ok) return { ok: false, name: provider.name, status: verify.status };
    }

    return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models };
  } catch {
    return { ok: false, name: provider.name, status: "Timeout" };
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { action, apiKey, customBaseUrl, providerType, baseUrl, model, models, messages } = req.body || {};
  if (!apiKey) return res.status(400).json({ error: "API key khali hai!" });

  try {
    if (action === "detect") {
      if (customBaseUrl) {
        const cleanUrl = customBaseUrl.replace(/\/+$/, "");
        const result = await checkProvider({ name: "Custom URL", type: "openai", baseUrl: cleanUrl }, apiKey);
        if (result.ok) return res.status(200).json({ detected: true, providers: [result] });
        return res.status(404).json({ error: `Custom URL par key fail hui (Status: ${result.status}).` });
      }

      // 1. Pehle prefix-matching providers check karo (fast)
      const specific = PROVIDERS.filter(p => p.prefixes.some(pre => pre !== "sk-" && apiKey.startsWith(pre)));
      let working = [];
      let logs = [];

      if (specific.length > 0) {
        const r1 = await Promise.allSettled(specific.map(p => checkProvider(p, apiKey)));
        for (const r of r1) {
          if (r.status === "fulfilled") {
            if (r.value.ok) working.push(r.value);
            else logs.push(`${r.value.name}:${r.value.status}`);
          }
        }
      }

      // 2. Agar specific prefix se kuch nahi mila to duniya ke baaki SAARE providers par check karo
      if (working.length === 0) {
        const rest = PROVIDERS.filter(p => !specific.includes(p));
        const r2 = await Promise.allSettled(rest.map(p => checkProvider(p, apiKey)));
        for (const r of r2) {
          if (r.status === "fulfilled") {
            if (r.value.ok) working.push(r.value);
            else logs.push(`${r.value.name}:${r.value.status}`);
          }
        }
      }

      if (working.length > 0) {
        return res.status(200).json({ detected: true, providers: working });
      }

      return res.status(404).json({
        error: `Yeh key kisi bhi AI provider par work nahi kar rahi (${logs.slice(0, 8).join(", ")}...). Key expire/invalid hai ya kisi private website ki hai — us website ka URL "Custom Base URL" mein daal kar check karein.`
      });
    }

    if (action === "test_models") {
      const list = Array.isArray(models) ? models.slice(0, 8) : [];
      const checks = await Promise.allSettled(
        list.map(async (m) => {
          const r = await pingChat(providerType, baseUrl, apiKey, m);
          return { model: m, ...r };
        })
      );
      const workingModels = [];
      const failedModels = [];
      for (const c of checks) {
        if (c.status === "fulfilled" && c.value.ok) workingModels.push(c.value.model);
        else if (c.status === "fulfilled") failedModels.push(c.value.model);
      }
      return res.status(200).json({ workingModels, failedModels });
    }

    if (action === "chat") {
      if (providerType === "searchx") {
        const q = encodeURIComponent(messages?.[messages.length - 1]?.content || "");
        const endpoint = model === "searchx-web-search" ? "search" : "answer";
        const sxRes = await fetch(`${baseUrl}/${endpoint}?q=${q}`, {
          headers: { "Authorization": `Bearer ${apiKey}` }
        });
        const sxData = await safeJson(sxRes);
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
        const antData = await safeJson(antRes);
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
      const oaData = await safeJson(oaRes);
      if (!oaRes.ok) return res.status(oaRes.status).json({ error: oaData?.error?.message || JSON.stringify(oaData) });
      return res.status(200).json({ reply: oaData?.choices?.[0]?.message?.content || "No reply" });
    }

    return res.status(400).json({ error: "Invalid action" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
