import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '64kb' }));

const ALLOWED_LANGUAGES = ['English', 'Bangla', 'Rohingya'] as const;
type SupportedLanguage = (typeof ALLOWED_LANGUAGES)[number];

function isSupportedLanguage(value: unknown): value is SupportedLanguage {
  return typeof value === 'string' && ALLOWED_LANGUAGES.includes(value as SupportedLanguage);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

// Audio TTS requires v1beta (SDK 3.0+ defaults to v1).
const audioAi = process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

function extractApiError(err: unknown): { status: number; message: string } {
  const errorObj = err as { status?: number; message?: string; code?: string } | undefined;
  const rawMessage = errorObj?.message || 'Translation service encountered an error.';
  const status = typeof errorObj?.status === 'number' && errorObj.status >= 400 && errorObj.status < 600
    ? errorObj.status
    : 500;

  if (status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Please check the GEMINI_API_KEY in Settings > Secrets and try again.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Translation quota reached. Please wait a moment and try again.',
    };
  }
  return { status, message: rawMessage };
}

app.post('/api/translate', async (req: Request, res: Response) => {
  const { text, source, target } = req.body ?? {};

  if (typeof text !== 'string' || text.trim().length === 0) {
    res.status(400).json({ error: 'Please enter a word or sentence to translate.' });
    return;
  }
  if (text.trim().length > 1000) {
    res.status(400).json({ error: 'Input is too long. Please keep it under 1,000 characters.' });
    return;
  }
  if (!isSupportedLanguage(source) || !isSupportedLanguage(target)) {
    res.status(400).json({ error: 'Source and target languages must be English, Bangla, or Rohingya.' });
    return;
  }
  if (source === target) {
    res.status(400).json({ error: 'Please choose two different languages.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets to enable AI translation.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Translate the following text from ${source} to ${target}.\n\nText: ${text.trim()}`,
      system_instruction:
        'You are a careful trilingual lexicographer and translator for English, Bangla (বাংলা), and Rohingya (Hanifi Rohingya Unicode script U+10D00–U+10D3F). Always provide the most natural translation in the target language. Whenever Rohingya is the target, provide BOTH valid Hanifi Rohingya Unicode script and clear Latin phonetic transliteration (Rohingyalish). Also fill all three language equivalents (english, bangla, rohingyaHanifi, rohingyaPhonetic) accurately so the user can save the entry directly to a trilingual dictionary. Keep the usage note brief, practical, and honest about any uncertainty or dialect variation.',
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            translation: {
              type: 'string',
              description: 'Primary translation written in the target language script (Hanifi Rohingya Unicode when target is Rohingya).',
            },
            phonetic: {
              type: 'string',
              description: 'Latin phonetic pronunciation guide for the translation, especially helpful for Rohingya and Bangla.',
            },
            english: {
              type: 'string',
              description: 'English equivalent of the text.',
            },
            bangla: {
              type: 'string',
              description: 'Bangla (বাংলা) script equivalent of the text.',
            },
            rohingyaHanifi: {
              type: 'string',
              description: 'Hanifi Rohingya Unicode script equivalent of the text.',
            },
            rohingyaPhonetic: {
              type: 'string',
              description: 'Latin transliteration (Rohingyalish) of the Rohingya equivalent.',
            },
            partOfSpeech: {
              type: 'string',
              description: 'Short label like Noun, Verb, Phrase, Greeting, Adjective.',
            },
            note: {
              type: 'string',
              description: 'One short sentence explaining usage, tone, or any dialect nuance.',
            },
          },
          required: [
            'translation',
            'phonetic',
            'english',
            'bangla',
            'rohingyaHanifi',
            'rohingyaPhonetic',
            'partOfSpeech',
            'note',
          ],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'The translation service returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(raw);
    res.json(parsed);
  } catch (err) {
    console.error('Translate error:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/suggest-entry', async (req: Request, res: Response) => {
  const { english, bangla, rohingya, phonetic } = req.body ?? {};
  const en = typeof english === 'string' ? english.trim() : '';
  const bn = typeof bangla === 'string' ? bangla.trim() : '';
  const rh = typeof rohingya === 'string' ? rohingya.trim() : '';
  const ph = typeof phonetic === 'string' ? phonetic.trim() : '';

  if (!en && !bn && !rh && !ph) {
    res.status(400).json({ error: 'Enter a word in at least one language first.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets to use AI completion.',
    });
    return;
  }

  try {
    const knownParts = [
      en ? `English: ${en}` : null,
      bn ? `Bangla: ${bn}` : null,
      rh ? `Rohingya (Hanifi): ${rh}` : null,
      ph ? `Rohingya (phonetic): ${ph}` : null,
    ].filter(Boolean);

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Complete this trilingual dictionary entry based on what is already filled in:\n${knownParts.join('\n')}`,
      system_instruction:
        'You are a careful trilingual dictionary editor for English, Bangla (বাংলা), and Rohingya (Hanifi Rohingya script U+10D00–U+10D3F). Preserve the user-provided fields if accurate, fill any missing language fields, provide a short natural example sentence in English with its Bangla and Rohingya phonetic translation, and choose the single best category from: Everyday, Greetings, Family, Food, Learning, Health, Nature.',
      generation_config: {
        thinking_level: 'low',
      },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            english: { type: 'string' },
            bangla: { type: 'string' },
            rohingya: { type: 'string', description: 'Hanifi Rohingya Unicode script' },
            phonetic: { type: 'string', description: 'Latin phonetic pronunciation for Rohingya' },
            partOfSpeech: { type: 'string' },
            category: {
              type: 'string',
              enum: ['Everyday', 'Greetings', 'Family', 'Food', 'Learning', 'Health', 'Nature'],
            },
            exampleEn: { type: 'string' },
            exampleBn: { type: 'string' },
            exampleRh: { type: 'string', description: 'Simple example in Rohingya phonetic or Hanifi' },
          },
          required: ['english', 'bangla', 'rohingya', 'phonetic', 'partOfSpeech', 'category', 'exampleEn', 'exampleBn', 'exampleRh'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'The suggestion service returned an empty response.' });
      return;
    }

    res.json(JSON.parse(raw));
  } catch (err) {
    console.error('Suggest entry error:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/tts', async (req: Request, res: Response) => {
  const { text, language, phonetic } = req.body ?? {};

  if (typeof text !== 'string' || text.trim().length === 0) {
    res.status(400).json({ error: 'No text provided to pronounce.' });
    return;
  }
  if (text.trim().length > 400) {
    res.status(400).json({ error: 'Text is too long to synthesize. Keep it under 400 characters.' });
    return;
  }
  if (!isSupportedLanguage(language)) {
    res.status(400).json({ error: 'Language must be English, Bangla, or Rohingya.' });
    return;
  }

  const client = audioAi;
  if (!client) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets to enable audio pronunciation.',
    });
    return;
  }

  const trimmedText = text.trim();
  const trimmedPhonetic = typeof phonetic === 'string' ? phonetic.trim() : '';

  // For Rohingya, prefer the Latin phonetic guide when provided so pronunciation is clear and accurate.
  const spokenText = language === 'Rohingya' && trimmedPhonetic ? trimmedPhonetic : trimmedText;

  const speechStyle =
    language === 'English'
      ? 'Clear, friendly dictionary pronunciation at a natural learner pace.'
      : language === 'Bangla'
        ? 'Clear, natural standard Bangla dictionary pronunciation at a gentle learner pace.'
        : 'Clear, careful Rohingya pronunciation spoken slowly and warmly for language learners.';

  const speechLanguage =
    language === 'English' ? 'en-US' : language === 'Bangla' ? 'bn-BD' : 'bn-BD';

  try {
    const interaction = await client.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: spokenText,
          annotations: [
            {
              type: 'speech_metadata',
              style: speechStyle,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: speechLanguage,
            voice: 'Kore',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      res.status(502).json({ error: 'Audio service returned an empty response. Please try again.' });
      return;
    }

    res.json({
      audioBase64: audio.data,
      mimeType: audio.mime_type || 'audio/wav',
    });
  } catch (err) {
    console.error('TTS error:', err);
    const { status, message } = extractApiError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Rohingya AI Dictionary server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
