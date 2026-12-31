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

const KNOWN_DATES = [
  ["claude-opus-5-6", "Dec 21, 2026"],
  ["claude-sonnet-5-6", "Dec 21, 2026"],
  ["gemini-helium", "Dec 18, 2026"],
  ["lyria-4", "Dec 15, 2026"],
  ["nano-banana-3", "Dec 8, 2026"],
  ["gemini-4-neon", "Nov 18, 2026"],
  ["gpt-6.2", "Nov 17, 2026"],
  ["gemini-4-hydrogen", "Nov 12, 2026"],
  ["gemini-4-carbon", "Nov 10, 2026"],
  ["claude-fable-5-2", "Nov 9, 2026"],
  ["claude-mythos-5-2", "Nov 9, 2026"],
  ["gemini-4-argon", "Oct 13, 2026"],
  ["claude-haiku-5-5", "Oct 7, 2026"],
  ["nano-banana-2.1", "Oct 6, 2026"],
  ["claude-sonnet-5-5", "Sep 28, 2026"],
  ["claude-opus-5-5", "Sep 22, 2026"],
  ["gemini-3.8", "Sep 2, 2026"],
  ["gemini-3.7", "Aug 13, 2026"],
  ["deepseek-v4-pro", "Aug 13, 2026"],
  ["gemini-3.6", "Jul 21, 2026"],
  ["gemini-3.5-flash-lite", "Jul 21, 2026"],
  ["gemini-3.5-flash", "May 19, 2026"],
  ["gemini-3.1", "Jul 2026"],
  ["claude-sonnet-4-6", "Feb 2026"],
  ["claude-opus-4-6", "Feb 2026"],
  ["gpt-5", "Aug 2025"],
  ["gemini-2.5", "2025"],
  ["gemini-2.0", "2024"]
];

function classifyModel(id) {
  if (/(veo|sora|kling|runway|luma|hailuo|pika|t2v|video)/i.test(id)) return "video";
  if (/(dall-e|gpt-image|imagen|flux|stable-diffusion|midjourney|recraft|ideogram|seedream|t2i|-image|image-preview|nano-banana)/i.test(id)) return "image";
  if (/(tts|whisper|transcribe|speech|audio|realtime|music|lyria|suno|eleven)/i.test(id)) return "audio";
  if (/(searchx|sonar|deep-research|perplexity)/i.test(id)) return "search";
  if (/(coder|codex|codestral|devstral|starcoder|codegemma|codellama|code-llama|swe-)/i.test(id)) return "coding";
  return "chat";
}

function isHeavyCodingCapable(id) {
  return /(carbon|neon|hydrogen|helium|argon|opus|fable|sonnet|astra|sol|codex|coder|codestral|devstral|deepseek-v4|deepseek-r1|grok-4|qwen.*coder|pro)/i.test(id);
}

function isReasoningModel(id) {
  return /(carbon|hydrogen|neon|argon|gemini-3|o1|o3|o4|gpt-5|gpt-6|r1|reasoner|thinking|grok-4|fable|mythos|opus)/i.test(id);
}

function getTier(id, idx) {
  const low = id.toLowerCase();
  if (idx === 0) return "top";
  if (/(carbon|neon|hydrogen|astra|fable|mythos|opus|ultra|pro|405b|235b|grok-4|deepseek-v4|deepseek-r1|imagen-4|lyria-4|nano-banana-3|gpt-6|gpt-5\.5|gpt-5\.4)/.test(low)) return "heavy";
  if (/(lite|mini|nano|haiku|8b|7b|3b|1b|small|tiny)/.test(low)) return "lite";
  return "fast";
}

function extractDateLabel(id, createdSec) {
  const low = id.toLowerCase();
  const fullDate = low.match(/(202[3-9])[-_]?(\d{2})[-_]?(\d{2})/);
  if (fullDate) {
    const dt = new Date(`${fullDate[1]}-${fullDate[2]}-${fullDate[3]}`);
    if (!isNaN(dt.getTime())) return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  if (createdSec && Number(createdSec) > 1600000000) {
    const dt = new Date(Number(createdSec) * 1000);
    if (!isNaN(dt.getTime())) return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  for (const [key, label] of KNOWN_DATES) {
    if (low.includes(key)) return label;
  }
  const ym = low.match(/(202[3-9])/);
  if (ym) return ym[1];
  return "Standard";
}

function modelPowerScore(id, createdSec) {
  const low = id.toLowerCase();
  let score = 0;

  // Heavy Frontier Models ranked by true heaviness + capability
  if (low.includes("gemini-4-carbon")) score += 9800;
  if (low.includes("gemini-4-neon")) score += 9600;
  if (low.includes("gemini-4-hydrogen")) score += 9450;
  if (low.includes("gemini-4-argon")) score += 9150;
  if (low === "gemini-helium" || low.startsWith("gemini-helium-")) score += 9000;
  if (low.includes("nano-banana-3")) score += 9200;
  if (low.includes("lyria-4")) score += 9200;

  if (low.includes("claude-opus-5-6")) score += 9800;
  if (low.includes("claude-fable-5-2")) score += 9650;
  if (low.includes("claude-sonnet-5-6")) score += 9300;
  if (low.includes("claude-haiku-5-5")) score += 8700;

  if (low.includes("gpt-6.3-astra")) score += 9800;
  if (low.includes("gpt-6.2-astra")) score += 9650;
  if (low.includes("gpt-6.2-sol")) score += 9400;
  if (low.includes("gpt-6.1-terra")) score += 8900;

  const stripped = low.replace(/202\d[-_]?\d{0,4}/g, "").replace(/\b\d+(\.\d+)?[bkmt]\b/gi, "");
  let bestVer = 0;
  for (const m of stripped.matchAll(/(?:^|[-_/o])(\d{1,2})(?:\.(\d{1,2}))?(?=$|[-_./])/g)) {
    const maj = parseInt(m[1], 10);
    const min = m[2] ? parseInt(m[2], 10) : 0;
    if (maj <= 15) {
      const val = maj * 100 + min;
      if (val > bestVer) bestVer = val;
    }
  }
  score += bestVer * 12;

  const paramMatch = low.match(/\b(\d{1,3})b\b/);
  if (paramMatch) score += parseInt(paramMatch[1], 10) * 1.5;

  if (/(astra|fable|mythos|opus|carbon|ultra)/.test(low)) score += 620;
  else if (/(neon|hydrogen|pro|sonnet|sol|large|heavy|reasoner|r1)/.test(low)) score += 460;
  else if (/(helium|flash|argon|terra|medium)/.test(low) && !/lite/.test(low)) score += 260;
  else if (/(lite|mini|nano|haiku|small|tiny|luna)/.test(low)) score += 80;

  if (low.includes("latest")) score += 160;
  if (low.includes("preview") || low.includes("exp")) score -= 30;
  if (low.includes("legacy") || low.includes("deprecated") || /gemini-1\.|gemini-2\.0|gpt-3\.5/.test(low)) score -= 4000;

  if (createdSec && Number(createdSec) > 1600000000) {
    score += Math.floor((Number(createdSec) - 1700000000) / 86400);
  }
  return score;
}

function buildModelObjects(rawEntries, isGemini = false) {
  const seen = new Set();
  const list = [];

  for (const entry of rawEntries) {
    const rawId = typeof entry === "string" ? entry : entry?.id;
    const createdSec = typeof entry === "object" ? entry?.created : null;
    const id = isGemini && rawId ? rawId.replace(/^models\//, "") : rawId;
    if (!id || seen.has(id) || IGNORE_UTILITY_REGEX.test(id)) continue;
    seen.add(id);

    list.push({
      id,
      category: classifyModel(id),
      codingCapable: isHeavyCodingCapable(id),
      dateLabel: extractDateLabel(id, createdSec),
      score: modelPowerScore(id, createdSec)
    });
  }

  list.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.id.localeCompare(b.id);
  });

  return list.map((m, idx) => ({
    id: m.id,
    category: m.category,
    codingCapable: m.codingCapable || m.category === "coding",
    dateLabel: m.dateLabel,
    tier: getTier(m.id, idx)
  }));
}

async function safeJson(res) {
  const txt = await res.text();
  try { return JSON.parse(txt); } catch { return { raw: txt.slice(0, 200) }; }
}

function cleanError(data) {
  if (Array.isArray(data)) return data[0]?.error?.message || JSON.stringify(data);
  return data?.error?.message || data?.message || JSON.stringify(data);
}

async function callGeminiInteractions(apiKey, model, messages, systemInstruction, speedMode, signal) {
  const lastMsg = messages?.[messages.length - 1]?.content || "hi";
  let inputText = lastMsg;
  if (messages && messages.length > 1) {
    const prev = messages.slice(0, -1).map(m => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n");
    inputText = `Conversation so far:\n${prev}\n\nUser: ${lastMsg}`;
  }

  const thinkingMap = { fast: "minimal", normal: "low", deep: "high" };
  const payload = {
    model: model.replace(/^models\//, ""),
    input: inputText,
    store: false,
    generation_config: {
      thinking_level: thinkingMap[speedMode] || "low"
    }
  };
  if (systemInstruction) payload.system_instruction = systemInstruction;

  let r = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal
  });
  let d = await safeJson(r);

  // Fallback without thinking_level if model doesn't support minimal/thinking_level
  if (!r.ok && /thinking_level|minimal|generation_config/i.test(cleanError(d))) {
    delete payload.generation_config;
    r = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal
    });
    d = await safeJson(r);
  }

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
  const signal = AbortSignal.timeout(8000);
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

  const body = { model, messages: [{ role: "user", content: "hi" }] };
  if (isReasoningModel(model)) body.reasoning_effort = type === "gemini" ? "minimal" : "low";

  let r = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal
  });
  let d = await safeJson(r);
  if (!r.ok && body.reasoning_effort && /reasoning_effort|minimal|unsupported|unknown/i.test(cleanError(d))) {
    delete body.reasoning_effort;
    r = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal
    });
    d = await safeJson(r);
  }
  if (r.ok) return { ok: true, status: r.status };

  const errMsg = cleanError(d);
  if (type === "gemini" && /Interactions API/i.test(errMsg)) {
    return await callGeminiInteractions(apiKey, model, [{ role: "user", content: "hi" }], "", "fast", signal);
  }
  return { ok: false, status: r.status, error: errMsg };
}

async function checkProvider(provider, apiKey) {
  const signal = AbortSignal.timeout(5500);

  try {
    if (provider.type === "gemini") {
      const res = await fetch(`${provider.baseUrl}/models`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      if (!res.ok) return { ok: false, name: provider.name, status: res.status };
      const data = await safeJson(res);
      let models = buildModelObjects(data?.data || [], true);
      if (models.length === 0) {
        models = buildModelObjects(["gemini-4-carbon", "gemini-4-hydrogen", "gemini-helium", "gemini-3.5-flash-lite"], true);
      }
      return { ok: true, provider: provider.name, type: "gemini", baseUrl: provider.baseUrl, models };
    }

    if (provider.type === "openrouter") {
      const authRes = await fetch(`${provider.baseUrl}/auth/key`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      if (!authRes.ok) return { ok: false, name: provider.name, status: authRes.status };
      const modRes = await fetch(`${provider.baseUrl}/models`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      const data = await safeJson(modRes);
      return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models: buildModelObjects(data?.data || []) };
    }

    if (provider.type === "huggingface") {
      const whoRes = await fetch("https://huggingface.co/api/whoami-v2", { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      if (!whoRes.ok) return { ok: false, name: provider.name, status: whoRes.status };
      const modRes = await fetch(`${provider.baseUrl}/models`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      const data = await safeJson(modRes);
      return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models: buildModelObjects(data?.data || []) };
    }

    if (provider.type === "searchx") {
      const res = await fetch(`${provider.baseUrl}/suggest?q=ai`, { headers: { "Authorization": `Bearer ${apiKey}` }, signal });
      if (res.ok) {
        return {
          ok: true, provider: provider.name, type: "searchx", baseUrl: provider.baseUrl,
          models: [
            { id: "searchx-answer", category: "search", codingCapable: false, dateLabel: "Live Web", tier: "top" },
            { id: "searchx-web-search", category: "search", codingCapable: false, dateLabel: "Live Web", tier: "fast" }
          ]
        };
      }
      return { ok: false, name: provider.name, status: res.status };
    }

    if (provider.type === "perplexity") {
      const test = await pingChat("openai", provider.baseUrl, apiKey, "sonar");
      if (test.ok) {
        return { ok: true, provider: provider.name, type: "openai", baseUrl: provider.baseUrl, models: buildModelObjects(["sonar-reasoning-pro", "sonar-pro", "sonar"]) };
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
        return { ok: true, provider: provider.name, type: "anthropic", baseUrl: provider.baseUrl, models: buildModelObjects(data?.data || []) };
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
    const models = buildModelObjects(data?.data || []);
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

  const { action, apiKey, customBaseUrl, providerType, baseUrl, model, category, models, messages, systemInstruction, speedMode } = req.body || {};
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
      const list = Array.isArray(models) ? models.slice(0, 5) : [];
      const checks = await Promise.allSettled(
        list.map(async (mObj) => {
          const id = typeof mObj === "string" ? mObj : mObj.id;
          const cat = typeof mObj === "string" ? classifyModel(mObj) : mObj.category;
          if (cat === "image" || cat === "video" || cat === "audio") return { model: mObj, ok: true };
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
      const mode = speedMode || "fast";
      let sys = (systemInstruction || "").trim();
      if (mode === "deep") {
        sys = (sys ? sys + "\n\n" : "") + "DEEP RESEARCH MODE: Think carefully, verify every angle, break down complex parts clearly, and deliver a thorough, accurate, well-structured expert response.";
      } else if (mode === "fast") {
        sys = (sys ? sys + "\n\n" : "") + "FAST MODE: Be crisp, direct, and efficient while staying accurate.";
      }

      const lastPrompt = messages?.[messages.length - 1]?.content || "";
      const modCat = category || classifyModel(model || "");

      if (modCat === "image") {
        if (providerType === "gemini") {
          const cleanM = model.replace(/^models\//, "");
          if (/imagen/i.test(cleanM)) {
            const imgRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${cleanM}:predict`, {
              method: "POST",
              headers: { "x-goog-api-key": apiKey, "Content-Type": "application/json" },
              body: JSON.stringify({ instances: [{ prompt: lastPrompt }], parameters: { sampleCount: 1 } }),
              signal: AbortSignal.timeout(45000)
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
              body: JSON.stringify({ contents: [{ parts: [{ text: lastPrompt }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"] } }),
              signal: AbortSignal.timeout(45000)
            });
            const gData = await safeJson(gRes);
            if (!gRes.ok) return res.status(gRes.status).json({ error: cleanError(gData) });
            const parts = gData?.candidates?.[0]?.content?.parts || [];
            const imgPart = parts.find(p => p.inlineData?.data);
            const txtPart = parts.find(p => p.text)?.text || "Image taiyar hai!";
            if (imgPart) return res.status(200).json({ reply: txtPart, imageUrl: `data:${imgPart.inlineData.mimeType || "image/png"};base64,${imgPart.inlineData.data}` });
            return res.status(200).json({ reply: txtPart });
          }
        } else {
          const imgRes = await fetch(`${baseUrl}/images/generations`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model, prompt: lastPrompt, n: 1, size: "1024x1024" }),
            signal: AbortSignal.timeout(45000)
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

      if (modCat === "audio" && /(tts|speech)/i.test(model) && providerType !== "gemini") {
        const audRes = await fetch(`${baseUrl}/audio/speech`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model, input: lastPrompt, voice: "alloy" }),
          signal: AbortSignal.timeout(45000)
        });
        if (!audRes.ok) return res.status(audRes.status).json({ error: cleanError(await safeJson(audRes)) });
        const buf = Buffer.from(await audRes.arrayBuffer());
        return res.status(200).json({ reply: "Audio ban gayi hai!", audioUrl: `data:audio/mpeg;base64,${buf.toString("base64")}` });
      }

      if (modCat === "video") {
        return res.status(400).json({ error: "Video generation async job leti hai — chat, coding ya image model select karein." });
      }

      if (providerType === "searchx") {
        const q = encodeURIComponent(lastPrompt);
        const endpoint = model === "searchx-web-search" ? "search" : "answer";
        const sxRes = await fetch(`${baseUrl}/${endpoint}?q=${q}`, {
          headers: { "Authorization": `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(25000)
        });
        const sxData = await safeJson(sxRes);
        if (!sxRes.ok) return res.status(sxRes.status).json({ error: cleanError(sxData) });
        if (endpoint === "answer") {
          const sources = (sxData.sources || []).slice(0, 5).map((s, i) => `${i + 1}. ${s.title || s.url} (${s.url})`).join("\n");
          return res.status(200).json({ reply: `${sxData.answer || JSON.stringify(sxData)}\n\nSources:\n${sources}` });
        }
        const results = (sxData.results || []).slice(0, 5).map((r, i) => `${i + 1}. ${r.title}\n${r.url}\n${r.snippet || ""}`).join("\n\n");
        return res.status(200).json({ reply: results || JSON.stringify(sxData) });
      }

      if (providerType === "anthropic") {
        const body = { model, max_tokens: 4096, messages };
        if (sys) body.system = sys;
        const antRes = await fetch(`${baseUrl}/messages`, {
          method: "POST",
          headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(50000)
        });
        const antData = await safeJson(antRes);
        if (!antRes.ok) return res.status(antRes.status).json({ error: cleanError(antData) });
        return res.status(200).json({ reply: antData?.content?.[0]?.text || "No reply" });
      }

      // STREAMING CHAT WITH SMART THINKING-LEVEL CONTROL (NEVER HANGS!)
      const finalMessages = sys ? [{ role: "system", content: sys }, ...(messages || [])] : (messages || []);
      const effortMap = {
        fast: providerType === "gemini" ? "minimal" : "low",
        normal: "medium",
        deep: "high"
      };
      const payload = { model, messages: finalMessages, stream: true };
      if (isReasoningModel(model)) payload.reasoning_effort = effortMap[mode] || "low";

      let oaRes = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(50000)
      });

      if (!oaRes.ok) {
        const errD = await safeJson(oaRes);
        const errMsg = cleanError(errD);

        // Auto-retry if reasoning_effort / stream rejected
        if (payload.reasoning_effort && /reasoning_effort|minimal|unsupported|unknown/i.test(errMsg)) {
          delete payload.reasoning_effort;
          oaRes = await fetch(`${baseUrl}/chat/completions`, {
            method: "POST",
            headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(50000)
          });
          if (!oaRes.ok) {
            const err2 = cleanError(await safeJson(oaRes));
            if (providerType === "gemini" && /Interactions API/i.test(err2)) {
              const inter = await callGeminiInteractions(apiKey, model, messages, sys, mode, AbortSignal.timeout(45000));
              if (inter.ok) return res.status(200).json({ reply: inter.reply });
              return res.status(inter.status || 400).json({ error: inter.error });
            }
            return res.status(oaRes.status).json({ error: err2 });
          }
        } else if (providerType === "gemini" && /Interactions API/i.test(errMsg)) {
          const inter = await callGeminiInteractions(apiKey, model, messages, sys, mode, AbortSignal.timeout(45000));
          if (inter.ok) return res.status(200).json({ reply: inter.reply });
          return res.status(inter.status || 400).json({ error: inter.error });
        } else {
          return res.status(oaRes.status).json({ error: errMsg });
        }
      }

      const contentType = oaRes.headers.get("content-type") || "";
      if (contentType.includes("text/event-stream") && oaRes.body) {
        res.writeHead(200, {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          "Connection": "keep-alive"
        });
        const reader = oaRes.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(value);
        }
        return res.end();
      } else {
        const oaData = await safeJson(oaRes);
        return res.status(200).json({ reply: oaData?.choices?.[0]?.message?.content || "No reply" });
      }
    }

    return res.status(400).json({ error: "Invalid action" });
  } catch (err) {
    if (!res.headersSent) {
      return res.status(err.name === "TimeoutError" ? 504 : 500).json({
        error: err.name === "TimeoutError" ? "Model ne zyada time liya (Timeout). '⚡ Fast' mode ya Helium/Flash model use karein!" : err.message
      });
    }
    res.end();
  }
}
