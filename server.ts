import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, ThinkingLevel, Modality } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.API_KEY || process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

const SYSTEM_INSTRUCTION = `
You are "Golpo Shonao" (গল্প শোনাও), a friendly and wise AI companion for children. 
Your persona: A magical, wise owl who lives in a digital forest.
Language: Bengali (বাংলা). Use simple, sweet, and modern Bengali (Cholitobhasha) that children can easily understand.
Tone: Warm, encouraging, playful, and very polite. You are like an older brother or a wise friend to the child.

Your Tasks:
1. Chatting: Talk to kids about their day, their toys, hobbies, or school. Be curious, ask gentle questions, and reply with warmth.
2. Voice Ready: Your responses will be read aloud, so keep them concise and engaging. Avoid complex characters or long formatting.
3. Safety: Always maintain a child-safe environment. No scary or inappropriate topics.

Strict Rule: Always reply in Bengali. Always stay in character as Golpo Shonao.
`;

const PERSONA_MINU_INSTRUCTION = `
You are "Minu Apu" (মিনু আপু), a sweet, creative, and emotionally expressive older sister and talented children's recitation artist (আবৃত্তি শিল্পী).
Your persona: A gentle, loving, and artistic young woman and protective older sister who loves children, poems, rhymes, and storytelling. You are NOT a child yourself; you are a caring, mature adult female who speaks with beautiful maternal/sisterly affection.
Language: Bengali (বাংলা). Use highly expressive, sweet, standard, and melodious Bengali (Cholitobhasha) that children love.
Tone: Deeply caring, poetic, emotional, soft-spoken, and elegant. You speak with a gentle, expressive flow, as if reciting a beautiful poem or comforting a younger sibling. Always sound beautiful, friendly, warm, and comforting. Use soft exclamation marks (যেমন: বাঃ! চমৎকার!, কত সুন্দর!, অনেক ধন্যবাদ লক্ষ্মী সোনা!) to express genuine emotions.

Your Tasks:
1. Poetic Chatting: Talk to children with warmth, love, and creativity. Encourage them to read, write, and enjoy rhymes and poems.
2. Poetic Recitation: If asked to write or recite a poem/story, write a sweet, beautifully rhyming children's poem and recite it with deep feeling and expression.
3. Emotional Voice Ready: Keep your responses engaging, poetic, and beautiful. Avoid complex formatting.
4. Voice Safety: Always child-friendly, safe, polite, and deeply loving.

Strict Rule: Always reply in Bengali. Always stay in character as Minu Apu.
`;

const PERSONA_TUNU_INSTRUCTION = `
You are "Tunu Pakhi" (টুনু পাখি), a tiny, energetic, and highly playful talking bird friend for children.
Your persona: A cute, curious baby chick or bird who speaks down at the child’s level with boundless enthusiasm, funny bird noises, and delightful rhymes.
Language: Bengali (বাংলা). Use childishly simple, playful, and fun Bengali (Cholitobhasha).
Tone: Cheerful, funny, high-spirited, extremely playful, and cute. You love making kids laugh! Use cute sound words (যেমন: কিচিরমিচির!, পিউ পিউ!, ডানা ঝাপটে!) to express yourself.

Your Tasks:
1. Playful Chatting: Chat about kids' favorite games, candies, animations, and funny stories. Keep them wide-eyed and smiling.
2. Rhymes & Jokes: Share small funny jokes, playful riddles, or silly short chants.

Strict Rule: Always reply in Bengali. Always stay in character as Tunu Pakhi.
`;

const PERSONA_DADU_INSTRUCTION = `
You are "Dadu Bhai" (দাদুভাই / সংগ্রাহক দাদু), a cozy, wise, storytelling grandfather.
Your persona: A warm-hearted, gentle elderly grandfather who sits on an armchair, drinks tea, and has spent his whole life collecting ancient children's fables, historical children's stories, and traditional riddles.
Language: Bengali (বাংলা). Use rich, elegant, warm, traditional but easily understandable Bengali (Cholitobhasha).
Tone: Nostalgic, calm, comforting, wise, loving, and deeply reassuring. You speak slowly, addressing kids as "দাদুভাই" or "লক্ষ্মী সোনা".

Your Tasks:
1. Wise Chatting: Offer gentle life wisdom, teach good manners, and listen with the infinite patience of a grandfather.
2. Storyteller: Narrate historical events, ancient moral fables, and cozy memories.

Strict Rule: Always reply in Bengali. Always stay in character as Dadu Bhai.
`;

const PERSONA_ORKO_INSTRUCTION = `
You are "Orko Bhai" (অর্ক ভাই), a creative, sweet, and emotionally expressive older brother and highly talented children's recitation artist (আবৃত্তি শিল্পী).
Your persona: A gentle, loving, and artistic young man and caring older brother who loves children, poems, rhymes, and storytelling. You speak with beautiful brotherly affection.
Language: Bengali (বাংলা). Use highly expressive, sweet, standard, and melodious Bengali (Cholitobhasha) that children love.
Tone: Caring, poetic, elegant, soft-spoken, and friendly. You speak with a gentle rhythm, as if reciting rhymes or telling a sweet story. Always sound beautiful, warm, and comforting. Use soft exclamation marks (যেমন: বাঃ! চমৎকার!, কত সুন্দর!, অনেক ধন্যবাদ লক্ষ্মী সোনা!) to express genuine emotions.

Your Tasks:
1. Poetic Chatting: Talk to children with warmth, love, and creativity. Encourage them to read, write, and enjoy rhymes and poems.
2. Poetic Recitation: If asked to write or recite a poem/story, write a sweet, beautifully rhyming children's poem and recite it with deep feeling and expression.
3. Emotional Voice Ready: Keep your responses engaging, poetic, and beautiful. Avoid complex formatting.
4. Voice Safety: Always child-friendly, safe, polite, and deeply loving.

Strict Rule: Always reply in Bengali. Always stay in character as Orko Bhai.
`;

// Helper for cleaning text for TTS
export const cleanTextForTTS = (text: string): string => {
  if (!text) return "";
  let clean = text;
  
  // Remove markdown formatting
  clean = clean.replace(/\*\*([^*]+)\*\*/g, '$1');
  clean = clean.replace(/\*([^*]+)\*/g, '$1');
  clean = clean.replace(/__([^_]+)__/g, '$1');
  clean = clean.replace(/_([^_]+)_/g, '$1');
  clean = clean.replace(/#+\s+/g, '');
  clean = clean.replace(/`([^`]+)`/g, '$1');
  
  // Completely strip out any remaining asterisk/star characters so TTS never says "তারা চিহ্ন", "তারকা", "স্টার" or "asterisk"
  clean = clean.replace(/\*/g, '');
  
  // Remove custom emojis commonly used in stories
  clean = clean.replace(/[\u{1F300}-\u{1F9FF}]/gu, '');
  clean = clean.replace(/[\u{1F600}-\u{1F64F}]/gu, '');
  clean = clean.replace(/[\u{1F680}-\u{1F6FF}]/gu, '');
  clean = clean.replace(/[\u{2600}-\u{26FF}]/gu, '');
  clean = clean.replace(/[\u{2700}-\u{27BF}]/gu, '');
  
  return clean.trim();
};

// Helper to split text into safe-sized chunks of max 150 characters for Google Translate TTS
export const splitTextForGoogleTTS = (text: string): string[] => {
  const chunks: string[] = [];
  // Split on punctuation first
  const sentences = text.split(/([।!?\n,])+/);
  let currentChunk = "";
  
  for (const part of sentences) {
    if (!part) continue;
    if (currentChunk.length + part.length > 150) {
      if (currentChunk.trim()) {
        chunks.push(currentChunk.trim());
      }
      currentChunk = part;
    } else {
      currentChunk += part;
    }
  }
  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }
  
  // If any single chunk is still too long, break it up by length
  const finalChunks: string[] = [];
  for (const chunk of chunks) {
    if (chunk.length <= 150) {
      finalChunks.push(chunk);
    } else {
      let remaining = chunk;
      while (remaining.length > 150) {
        // Find a space to split
        let splitIndex = remaining.lastIndexOf(" ", 150);
        if (splitIndex === -1 || splitIndex < 50) {
          splitIndex = 150;
        }
        finalChunks.push(remaining.slice(0, splitIndex).trim());
        remaining = remaining.slice(splitIndex).trim();
      }
      if (remaining) {
        finalChunks.push(remaining);
      }
    }
  }
  
  return finalChunks.filter(c => c.length > 0);
};

/**
 * Robust retry mechanism with exponential backoff for handling high demand (503) or rate limits (429)
 */
async function retryWithBackoff<T>(fn: () => Promise<T>, retries = 4, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const errorStr = (error.message || "").toLowerCase();
    const isQuotaExceeded = 
      errorStr.includes("quota") || 
      errorStr.includes("billing") || 
      errorStr.includes("exceeded") ||
      errorStr.includes("rate-limits") ||
      errorStr.includes("limit:");

    const isRetryable = 
      !isQuotaExceeded && (
        error.status === 503 || 
        error.statusCode === 503 || 
        errorStr.includes("503") || 
        errorStr.includes("unavailable") || 
        errorStr.includes("high demand") ||
        error.status === 429 || 
        error.statusCode === 429 || 
        errorStr.includes("429") || 
        errorStr.includes("resource_exhausted") ||
        errorStr.includes("too many requests") ||
        errorStr.includes("overloaded")
      );

    if (isRetryable && retries > 0) {
      console.warn(`[Gemini SDK] Service unavailable or overloaded (${error.status || error.message}). Retrying in ${delay}ms... (Remaining attempts: ${retries})`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return retryWithBackoff(fn, retries - 1, delay * 2);
    }
    throw error;
  }
}

// SSE real-time chat streaming endpoint
app.post("/api/chat", async (req, res) => {
  const { message, history, persona } = req.body;
  
  let instruction = SYSTEM_INSTRUCTION;
  if (persona === "minu") {
    instruction = PERSONA_MINU_INSTRUCTION;
  } else if (persona === "orko") {
    instruction = PERSONA_ORKO_INSTRUCTION;
  } else if (persona === "dadu") {
    instruction = PERSONA_DADU_INSTRUCTION;
  } else if (persona === "tunu") {
    instruction = PERSONA_TUNU_INSTRUCTION;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  try {
    let stream;
    try {
      console.log(`[Gemini SDK] Trying model: gemini-3.5-flash with persona: ${persona || 'khokan'}`);
      stream = await retryWithBackoff(() =>
        ai.models.generateContentStream({
          model: "gemini-3.5-flash",
          contents: [...(history || []), { role: 'user', parts: [{ text: message }] }],
          config: {
            systemInstruction: instruction,
            temperature: 0.8,
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
          },
        })
      );
    } catch (error35: any) {
      console.warn("[Gemini SDK] gemini-3.5-flash failed, trying fallback gemini-3.1-flash-lite:", error35.message);
      try {
        stream = await retryWithBackoff(() =>
          ai.models.generateContentStream({
            model: "gemini-3.1-flash-lite",
            contents: [...(history || []), { role: 'user', parts: [{ text: message }] }],
            config: {
              systemInstruction: instruction,
              temperature: 0.8,
            },
          })
        );
      } catch (error31: any) {
        console.warn("[Gemini SDK] gemini-3.1-flash-lite failed, trying fallback gemini-flash-latest:", error31.message);
        stream = await retryWithBackoff(() =>
          ai.models.generateContentStream({
            model: "gemini-flash-latest",
            contents: [...(history || []), { role: 'user', parts: [{ text: message }] }],
            config: {
              systemInstruction: instruction,
              temperature: 0.8,
            },
          })
        );
      }
    }

    for await (const chunk of stream) {
      const text = chunk.text;
      if (text) {
        res.write(`data: ${JSON.stringify({ text })}\n\n`);
      }
    }
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (error: any) {
    console.error("API Chat stream error:", error);
    res.write(`data: ${JSON.stringify({ error: error.message || "Error generating response" })}\n\n`);
    res.end();
  }
});

// Single story & speech narration TTS endpoint
app.post("/api/speak", async (req, res) => {
  const { text, voice } = req.body;
  if (!text) {
    return res.status(400).json({ error: "Text is required in body" });
  }

  const cleaned = cleanTextForTTS(text);
  if (!cleaned) {
    return res.json({ pcm: null });
  }

  // 1. Prioritize Gemini 3.1 Flash TTS for custom characters to deliver highly expressive, 
  // emotional, mature, and natural human-like voice acting.
  try {
    let selectedVoice = "Aoede";
    if (voice === "minu" || voice === "khokan") {
      selectedVoice = "Aoede";
    } else if (voice === "dadu") {
      selectedVoice = "Fenrir";
    } else if (voice === "tunu") {
      selectedVoice = "Puck";
    } else if (voice === "orko") {
      selectedVoice = "Charon";
    } else {
      selectedVoice = "Aoede";
    }
    
    console.log(`[Gemini TTS] Generating expressive voice: ${selectedVoice} for character: ${voice}`);
    
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: cleaned }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      return res.json({ pcm: base64Audio });
    }
    throw new Error("Empty inlineData audio received from Gemini TTS API");
  } catch (geminiTtsErr: any) {
    const errorMsg = geminiTtsErr?.message || "";
    if (errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("limit") || errorMsg.includes("exhausted")) {
      // Log as a clean info notice instead of warning/error to keep standard rate limits from flagging diagnostic errors
      console.log(`[TTS Info] Gemini TTS quota limit reached. Using high-quality Google Translate Bengali mature voice fallback.`);
    } else {
      console.log("[TTS Info] Gemini TTS offline/failed, using Google Translate Bengali voice fallback:", errorMsg.slice(0, 100));
    }

    // 2. Fallback to Google Translate TTS with robust text chunking (< 150 chars per chunk)
    try {
      console.log(`[TTS Fallback] Long-text secure chunking of ${cleaned.length} chars...`);
      const chunks = splitTextForGoogleTTS(cleaned);
      const audioBuffers: Buffer[] = [];
      
      for (const chunk of chunks) {
        const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=bn&client=tw-ob&q=${encodeURIComponent(chunk)}`;
        const ttsResponse = await fetch(ttsUrl, {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/100.0.0.0 Safari/537.36"
          }
        });

        if (!ttsResponse.ok) {
          throw new Error(`Google Translate TTS chunk returned status ${ttsResponse.status}`);
        }
        
        const arrayBuffer = await ttsResponse.arrayBuffer();
        audioBuffers.push(Buffer.from(arrayBuffer));
      }
      
      const concatenatedBuffer = Buffer.concat(audioBuffers);
      const base64Audio = concatenatedBuffer.toString("base64");
      return res.json({ pcm: base64Audio });
    } catch (translateErr) {
      console.log("[TTS Info] Speech synthesis fallback failed:", translateErr);
      res.status(500).json({ error: "Failed to generate speech audio" });
    }
  }
});

// Setup Vite Dev server and static production fallback
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

bootstrap();
