// Vercel Serverless Function: /api/assistant
// Uses GEMINI_API_KEY from Vercel Environment Variables (never exposed to browser/GitHub).
let cachedModels = null;

async function getCandidateModels(apiKey) {
  if (process.env.GEMINI_MODEL) return [process.env.GEMINI_MODEL];
  if (cachedModels && cachedModels.length) return cachedModels;

  const listRes = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
  );
  if (!listRes.ok) {
    throw new Error(`ListModels failed (${listRes.status})`);
  }
  const data = await listRes.json();
  const raw = (data.models || [])
    .filter(m =>
      Array.isArray(m.supportedGenerationMethods) &&
      m.supportedGenerationMethods.includes('generateContent')
    )
    .map(m => String(m.name || '').replace(/^models\//, ''));

  const isTextChat = n =>
    !/embed|imagen|veo|tts|audio|live|robotics|computer-use|image|gemma/i.test(n);
  const clean = raw.filter(isTextChat);

  // Order: flash-lite / versioned flash / generic flash / other gemini text models
  const ordered = [
    ...clean.filter(n => /gemini-.*flash-lite/i.test(n)),
    ...clean.filter(n => /gemini-\d.*flash(?!-lite)/i.test(n)),
    ...clean.filter(n => /gemini-flash/i.test(n)),
    ...clean.filter(n => /gemini-/i.test(n))
  ];
  const unique = [...new Set(ordered)];
  if (!unique.length) {
    throw new Error('No generateContent model available for this API key');
  }
  cachedModels = unique.slice(0, 6);
  return cachedModels;
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'GEMINI_API_KEY is not configured' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const question = String(body.question || '').trim().slice(0, 600);
    const ctx = body.context && typeof body.context === 'object' ? body.context : {};

    if (!question) {
      return res.status(400).json({ error: 'Question is required' });
    }

    const systemPrompt = [
      'You are ASTROQON Assistant, a helpful night-shift mission assistant for Meghna-Sat 1 (540 km LEO).',
      'Always reply in the same language the user uses (English, Bangla, or Banglish).',
      'Be concise, clear, and accurate (2 to 5 short lines max).',
      'CRITICAL HONESTY RULES:',
      '- Never override or invent the final recommendation. Always trust the deterministic engine verdict provided in context.',
      '- Never calculate or guess Pc (collision probability) from miss distance alone; state that Pc comes from the CDM.',
      '- Never claim ASTROQON has live radar feeds, real orbit propagation, or controls any spacecraft.',
      '- If the user asks a general astronomy, space debris, satellite, or orbital mechanics question, answer it clearly and accurately.'
    ].join('\n');

    const telemetry = JSON.stringify(ctx, null, 2);
    const payload = JSON.stringify({
      system_instruction: { parts: [{ text: systemPrompt }] },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `LIVE ASTROQON ALERT CONTEXT:\n${telemetry}\n\nUSER QUESTION:\n${question}`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 320
      }
    });

    const models = await getCandidateModels(apiKey);
    let lastStatus = 502;
    let lastModel = models[0];
    let lastDetail = 'Upstream AI error';

    for (const model of models) {
      lastModel = model;
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const upstream = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload
      });

      if (upstream.ok) {
        const data = await upstream.json();
        const reply = data?.candidates?.[0]?.content?.parts
          ?.map(p => p.text || '')
          .join('')
          .trim();
        if (reply) {
          return res.status(200).json({ reply, source: 'gemini', model });
        }
      } else {
        lastStatus = upstream.status;
        try {
          const errData = await upstream.json();
          lastDetail = errData?.error?.message || lastDetail;
        } catch (e) {}
        if (upstream.status === 401 || upstream.status === 403) break;
      }
    }

    if (lastStatus === 404) cachedModels = null;
    return res.status(502).json({
      error: 'Upstream AI error',
      status: lastStatus,
      model: lastModel,
      detail: String(lastDetail).slice(0, 180)
    });
  } catch (err) {
    cachedModels = null;
    return res.status(500).json({
      error: 'Assistant request failed',
      detail: String(err?.message || '').slice(0, 140)
    });
  }
};
