const PROVIDERS = [
  { name: "Shangxin AI", type: "openai", baseUrl: "https://api.shangxinai.com/v1", prefixes: ["sk-sx-"] },
  { name: "Soulex", type: "soulex", baseUrl: "https://soulex.cc/v1", prefixes: ["sk-sx-"] },
  { name: "12Token", type: "openai", baseUrl: "https://api.12token.xyz/v1", prefixes: ["sk-sx-"] },
  { name: "SearchX", type: "searchx", baseUrl: "https://searchx.dev/api/v1", prefixes: ["sk-sx-"] },
  { name: "OpenAI", type: "openai", baseUrl: "https://api.openai.com/v1", prefixes: ["sk-proj-", "sk-svcacct-", "sk-"] },
  { name: "Anthropic (Claude)", type: "anthropic", baseUrl: "https://api.anthropic.com/v1", prefixes: ["sk-ant-"] },
  { name: "Google Gemini", type: "gemini", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", prefixes: ["AIza"] },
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

const IGNORE_UTILITY_REGEX = /(embedding|rerank|bge-|moderation|^aqa$)/i;

function classifyModel(id) {
  if (/(veo|sora|kling|runway|luma|hailuo|pika|t2v|video)/i.test(id)) return "video";
  if (/(dall-e|gpt-image|imagen|flux|stable-diffusion|midjourney|recraft|ideogram|seedream|t2i|-image|image-preview|nano-banana)/i.test(id)) return "image";
  if (/(tts|whisper|transcribe|speech|audio|realtime|music|lyria|suno|eleven)/i.test(id)) return "audio";
  if (/(searchx|sonar|deep-research|perplexity)/i.test(id)) return "search";
  if (/(coder|codex|codestral|devstral|starcoder|codegemma|codellama|code-llama|swe-)/i.test(id)) return "coding";
  return "chat";
}

function modelVersionScore(id) {
  let score = 0;
  const low = id.toLowerCase();

  // Extract date markers (2026 > 2025 > 2024)
  const yearMatch = low.match(/(202[3-9])[-_]?(\d{2})?/);
  if (yearMatch) {
    score += (parseInt(yearMatch[1], 10) - 2020) * 50 + (yearMatch[2] ? parseInt(yearMatch[2], 10) : 0);
  }

  // Strip parameter sizes (70b, 32b, 128k) & dates so they don't spoof version numbers
  const stripped = low
    .replace(/202\d[-_]?\d{0,4}/g, "")
    .replace(/\b\d+(\.\d+)?[bkmt]\b/gi, "");

  // Find highest semantic version like 5.4, 4.6, 3.8, 3.5, 2.5, o4, o3
  let bestVer = 0;
  const verMatches = stripped.matchAll(/(?:^|[-_/o])(\d{1,2})(?:\.(\d{1,2}))?(?=$|[-_./])/g);
  for (const m of verMatches) {
    const maj = parseInt(m[1], 10);
    const min = m[2] ? parseInt(m[2], 10) : 0;
    if (maj <= 15) {
      const val = maj * 100 + min;
      if (val > bestVer) bestVer = val;
    }
  }
  score += bestVer * 10;

  if (low.includes("latest")) score += 45;
  if (low.includes("pro") || low.includes("opus") || low.includes("ultra")) score += 18;
  if (low.includes("sonnet") || low.includes("flash")) score += 12;
  if (low.includes("lite") || low.includes("mini") || low.includes("haiku")) score += 6;
  if (low.includes("preview") || low.includes("exp")) score += 4;
  if (low.includes("legacy") || low.includes("deprecated") || /gemini-1\.|gemini-2\.0|gpt-3\.5/.test(low)) score -= 500;

  return score;
}

function buildModelObjects(rawIds, isGemini = false) {
  const seen = new Set();
  const list = [];
  for (const raw of rawIds) {
    const id = isGemini ? raw.replace(/^models\//, "") : raw;
    if (!id || seen.has(id) || IGNORE_UTILITY_REGEX.test(id)) continue;
    seen.add(id);
    list.push({
      id,
      category: classifyModel(id),
      score: modelVersionScore(id)
    });
  }

  // Sort: highest version/latest first!
  list.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.id.localeCompare(b.id);
  });

  return list.map(({ id, category }) => ({ id, category }));
}

async function safeJson(res) {
  const txt = await res.text();
  try { return JSON.parse(txt); } catch { return { raw: txt.slice(0, 200) }; }
}

function cleanError(data) {
  if (Array.isArray(data)) return data[0]?.error?.message || JSON.stringify(data);
  return data?.error?.message || data?.message || JSON.stringify(data);
}

async function callGeminiInteractions(apiKey, model, messages, systemInstruction, signal) {
  const lastMsg = messages?.[messages.length - 1]?.content || "hi";
  let inputText = lastMsg;
  if (messages && messages.length > 1) {
    const prev = messages.slice(0, -1).map(m => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n");
    inputText = `Conversation so far:\n${prev}\n\nUser: ${lastMsg}`;
  }
  const payload = {
    model: model.replace(/^models\//, ""),
    input: inputText,
    store: false
  };
  if (systemInstruction) payload.system_instruction = systemInstruction;

  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal
  });
  const d = await safeJson(r);
  if (!r.ok) return { ok: false, status: r.status, error: cleanError(d) };

  const reply =
    d?.output_text ||
    (Array.isArray(d?.outputs)
      ? d.outputs.map(o => o?.text || (Array.isArray(o?.content) ? o.content.map(c => c.text).join("") : "")).filter(Boolean).join("\n")
      : "") ||
    "No reply";
  return { ok: true, reply };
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
    return { ok: r.ok, status: r.status, error: cleanError(d) };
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
    body: JSON.stringify({ model, messages: [{ role: "user", content: "hi" }] }),
    signal
  });
  const d = await safeJson(r);
  if (r.ok) return { ok: true, status: r.status };

  const errMsg = cleanError(d);
  if (type === "gemini" && /Interactions API/i.test(errMsg)) {
    return await callGeminiInteractions(apiKey, model, [{ role: "user", content: "hi" }], "", signal);
  }
  return { ok: false, status: r.status, error: errMsg };
}

async function checkProvider(provider, apiKey) {
  const signal = AbortSignal.timeout(5500);

  try {
    if (provider.type === "gemini") {
      const res = await fetch(`${provider.baseUrl}/models`, {
        headers: { "Authorization": `Bearer ${apiKey}` },
        signal
      });
      if (!res.ok) return { ok: false, name: provider.name, status: res.status };
      const data = await safeJson(res);
      let models = buildModelObjects((data?.data || []).map(m => m.id), true);
      if (models.length === 0) {
        models = buildModelObjects(["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-flash-latest"], true);
      }

      // Probe top 5 chat models to prioritize a 100% verified working chat model at top
      const chatCandidates = models.filter(m => m.category === "chat").slice(0, 5);
      const topProbe = await Promise.allSettled(
        chatCandidates.map(async (m) => ({ id: m.id, ...(await pingChat("gemini", provider.baseUrl, apiKey, m.id)) }))
      );
      const firstWorkingId = topProbe.find(x => x.status === "fulfilled" && x.value.ok)?.value?.id;
      if (firstWorkingId) {
        const hit = models.find(m => m.id === firstWorkingId);
        models = [hit, ...models.filter(m => m.id !== firstWorkingId)];
      }
      return { ok: true, provider: provider.name, type: "gemini", baseUrl: provider.baseUrl, models };
    }

    if (provider.type === "openrouter") {
      const authRes = await fetch(`${provider.baseUrl}/auth/key`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      if (!authRes.ok) return { ok: false, name: provider.name, status: authRes.status };
      const modRes = await fetch(`${provider.baseUrl}/models`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      const data = await safeJson(modRes);
      const models = buildModelObjects((data?.data || []).map(m => m.id));
      return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models };
    }

    if (provider.type === "huggingface") {
      const whoRes = await fetch("https://huggingface.co/api/whoami-v2", { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      if (!whoRes.ok) return { ok: false, name: provider.name, status: whoRes.status };
      const modRes = await fetch(`${provider.baseUrl}/models`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      const data = await safeJson(modRes);
      const models = buildModelObjects((data?.data || []).map(m => m.id));
      return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models };
    }

    if (provider.type === "searchx") {
      const res = await fetch(`${provider.baseUrl}/suggest?q=ai`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      if (res.ok) {
        return {
          ok: true,
          provider: provider.name,
          type: "searchx",
          baseUrl: provider.baseUrl,
          models: [
            { id: "searchx-answer", category: "search" },
            { id: "searchx-web-search", category: "search" }
          ]
        };
      }
      return { ok: false, name: provider.name, status: res.status };
    }

    if (provider.type === "perplexity") {
      const test = await pingChat("openai", provider.baseUrl, apiKey, "sonar");
      if (test.ok) {
        return {
          ok: true,
          provider: provider.name,
          type: "openai",
          baseUrl: provider.baseUrl,
          models: buildModelObjects(["sonar-reasoning-pro", "sonar-pro", "sonar"])
        };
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
        const models = buildModelObjects((data?.data || []).map(m => m.id));
        return { ok: true, provider: provider.name, type: "anthropic", baseUrl: provider.baseUrl, models };
      }
      return { ok: false, name: provider.name, status: res.status };
    }

    if (provider.type === "soulex") {
      const balRes = await fetch(`${provider.baseUrl}/balance`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      if (!balRes.ok) return { ok: false, name: provider.name, status: balRes.status };
    }

    const [realRes, dummyRes] = await Promise.all([
      fetch(`${provider.baseUrl}/models`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal }),
      fetch(`${provider.baseUrl}/models`, { headers: { "Authorization": "Bearer sk-invalid-probe-000" }, signal }).catch(() => null)
    ]);

    if (!realRes.ok) return { ok: false, name: provider.name, status: realRes.status };
    const data = await safeJson(realRes);
    const models = buildModelObjects((data?.data || []).map(m => m.id));
    if (models.length === 0) return { ok: false, name: provider.name, status: "NoModels" };

    const isPublicModels = provider.type === "public_models_verify" || (dummyRes && dummyRes.ok);
    if (isPublicModels) {
      const probeTarget = models.find(m => m.category === "chat")?.id || models[0].id;
      const verify = await pingChat("openai", provider.baseUrl, apiKey, probeTarget);
      if (!verify.ok) return { ok: false, name: provider.name, status: verify.status };
    }

    return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models };
  } catch {
    return { ok: false, name: provider.name, status: "Timeout" };
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const { action, apiKey, customBaseUrl, providerType, baseUrl, model, category, models, messages, systemInstruction } = req.body || {};
  if (!apiKey) return res.status(400).json({ error: "API key khali hai!" });

  try {
    if (action === "detect") {
      if (customBaseUrl) {
        const cleanUrl = customBaseUrl.replace(/\/+$/, "");
        const result = await checkProvider({ name: "Custom URL", type: "openai", baseUrl: cleanUrl }, apiKey);
        if (result.ok) return res.status(200).json({ detected: true, providers: [result] });
        return res.status(404).json({ error: `Custom URL par key fail hui (Status: ${result.status}).` });
      }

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

      if (working.length > 0) return res.status(200).json({ detected: true, providers: working });
      return res.status(404).json({ error: `Key kisi provider par work nahi ki (${logs.slice(0, 6).join(", ")}).` });
    }

    if (action === "test_models") {
      const list = Array.isArray(models) ? models.slice(0, 6) : [];
      const checks = await Promise.allSettled(
        list.map(async (mObj) => {
          const id = typeof mObj === "string" ? mObj : mObj.id;
          const cat = typeof mObj === "string" ? classifyModel(mObj) : mObj.category;
          if (cat === "image" || cat === "video" || cat === "audio") {
            return { model: mObj, ok: true };
          }
          const r = await pingChat(providerType, baseUrl, apiKey, id);
          return { model: mObj, ok: r.ok };
        })
      );
      const workingModels = [];
      for (const c of checks) {
        if (c.status === "fulfilled" && c.value.ok) workingModels.push(c.value.model);
      }
      return res.status(200).json({ workingModels });
    }

    if (action === "chat") {
      const sys = (systemInstruction || "").trim();
      const lastPrompt = messages?.[messages.length - 1]?.content || "";
      const modCat = category || classifyModel(model || "");

      // IMAGE GENERATION
      if (modCat === "image") {
        if (providerType === "gemini") {
          const cleanM = model.replace(/^models\//, "");
          if (/imagen/i.test(cleanM)) {
            const imgRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${cleanM}:predict`, {
              method: "POST",
              headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
              body: JSON.stringify({ instances: [{ prompt: lastPrompt }], parameters: { sampleCount: 1 } })
            });
            const imgData = await safeJson(imgRes);
            if (!imgRes.ok) return res.status(imgRes.status).json({ error: cleanError(imgData) });
            const b64 = imgData?.predictions?.[0]?.bytesBase64Encoded;
            if (b64) return res.status(200).json({ reply: "Image ban gayi hai!", imageUrl: `data:image/png;base64,${b64}` });
            return res.status(400).json({ error: "Image data nahi mila." });
          } else {
            const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${cleanM}:generateContent`, {
              method: "POST",
              headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
              body: JSON.stringify({
                contents: [{ parts: [{ text: lastPrompt }] }],
                generationConfig: { responseModalities: ["TEXT", "IMAGE"] }
              })
            });
            const gData = await safeJson(gRes);
            if (!gRes.ok) return res.status(gRes.status).json({ error: cleanError(gData) });
            const parts = gData?.candidates?.[0]?.content?.parts || [];
            const imgPart = parts.find(p => p.inlineData?.data);
            const txtPart = parts.find(p => p.text)?.text || "Image taiyar hai!";
            if (imgPart) {
              const mime = imgPart.inlineData.mimeType || "image/png";
              return res.status(200).json({ reply: txtPart, imageUrl: `data:${mime};base64,${imgPart.inlineData.data}` });
            }
            return res.status(200).json({ reply: txtPart });
          }
        } else {
          const imgRes = await fetch(`${baseUrl}/images/generations`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model, prompt: lastPrompt, n: 1, size: "1024x1024" })
          });
          const imgData = await safeJson(imgRes);
          if (!imgRes.ok) return res.status(imgRes.status).json({ error: cleanError(imgData) });
          const url = imgData?.data?.[0]?.url;
          const b64 = imgData?.data?.[0]?.b64_json;
          if (url) return res.status(200).json({ reply: "Image ban gayi hai!", imageUrl: url });
          if (b64) return res.status(200).json({ reply: "Image ban gayi hai!", imageUrl: `data:image/png;base64,${b64}` });
          return res.status(400).json({ error: "Image generate nahi hui." });
        }
      }

      // AUDIO TTS GENERATION
      if (modCat === "audio" && /(tts|speech)/i.test(model) && providerType !== "gemini") {
        const audRes = await fetch(`${baseUrl}/audio/speech`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model, input: lastPrompt, voice: "alloy" })
        });
        if (!audRes.ok) {
          const errD = await safeJson(audRes);
          return res.status(audRes.status).json({ error: cleanError(errD) });
        }
        const buf = Buffer.from(await audRes.arrayBuffer());
        return res.status(200).json({ reply: "Audio ban gayi hai!", audioUrl: `data:audio/mpeg;base64,${buf.toString("base64")}` });
      }

      if (modCat === "video") {
        return res.status(400).json({ error: "Video generation models async job use karte hain — chat/image/coding models use karein ya provider ki official video studio site use karein." });
      }

      // SEARCHX
      if (providerType === "searchx") {
        const q = encodeURIComponent(lastPrompt);
        const endpoint = model === "searchx-web-search" ? "search" : "answer";
        const sxRes = await fetch(`${baseUrl}/${endpoint}?q=${q}`, {
          headers: { "Authorization": `Bearer ${apiKey}` }
        });
        const sxData = await safeJson(sxRes);
        if (!sxRes.ok) return res.status(sxRes.status).json({ error: cleanError(sxData) });

        if (endpoint === "answer") {
          const sources = (sxData.sources || []).slice(0, 5).map((s, i) => `${i + 1}. ${s.title || s.url} (${s.url})`).join("\n");
          return res.status(200).json({ reply: `${sxData.answer || JSON.stringify(sxData)}\n\nSources:\n${sources}` });
        } else {
          const results = (sxData.results || []).slice(0, 5).map((r, i) => `${i + 1}. ${r.title}\n${r.url}\n${r.snippet || ""}`).join("\n\n");
          return res.status(200).json({ reply: results || JSON.stringify(sxData) });
        }
      }

      // ANTHROPIC
      if (providerType === "anthropic") {
        const body = { model, max_tokens: 4096, messages };
        if (sys) body.system = sys;
        const antRes = await fetch(`${baseUrl}/messages`, {
          method: "POST",
          headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        const antData = await safeJson(antRes);
        if (!antRes.ok) return res.status(antRes.status).json({ error: cleanError(antData) });
        return res.status(200).json({ reply: antData?.content?.[0]?.text || "No reply" });
      }

      // STANDARD CHAT / CODING / SEARCH (OPENAI + GEMINI)
      const finalMessages = sys ? [{ role: "system", content: sys }, ...(messages || [])] : (messages || []);
      const oaRes = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages: finalMessages })
      });
      const oaData = await safeJson(oaRes);

      if (oaRes.ok) {
        return res.status(200).json({ reply: oaData?.choices?.[0]?.message?.content || "No reply" });
      }

      const errMsg = cleanError(oaData);
      if (providerType === "gemini" && /Interactions API/i.test(errMsg)) {
        const inter = await callGeminiInteractions(apiKey, model, messages, sys, AbortSignal.timeout(25000));
        if (inter.ok) return res.status(200).json({ reply: inter.reply });
        return res.status(inter.status || 400).json({ error: inter.error });
      }

      return res.status(oaRes.status).json({ error: errMsg });
    }

    return res.status(400).json({ error: "Invalid action" });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
