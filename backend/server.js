import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const stories = new Map();

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma:2b';
const OLLAMA_TIMEOUT_MS = 30_000; // 30s max — tweak if your machine is slower

// ────────────────────────────────────────────
// Ollama HTTP API  (much faster than exec)
// ────────────────────────────────────────────
async function generateText(prompt) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS);

  try {
    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: false,          // single JSON response, no chunk parsing needed
        options: {
          temperature: 0.8,
          top_p: 0.9,
          num_predict: 220,     // keep it short → faster response
          stop: ['\n\n\n'],     // stop on triple newline to avoid runaway output
        },
      }),
    });

    clearTimeout(timer);

    if (!response.ok) {
      const err = await response.text();
      console.error('Ollama HTTP error:', response.status, err);
      return generateMockText();
    }

    const data = await response.json();
    return cleanText(data.response || '');

  } catch (err) {
    clearTimeout(timer);
    if (err.name === 'AbortError') {
      console.error(`Ollama timed out after ${OLLAMA_TIMEOUT_MS / 1000}s`);
    } else {
      console.error('Ollama fetch error:', err.message);
    }
    return generateMockText();
  }
}

// ────────────────────────────────────────────
// Health-check: verify Ollama is reachable on startup
// ────────────────────────────────────────────
async function checkOllama() {
  try {
    const r = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(5000) });
    const data = await r.json();
    const models = (data.models || []).map(m => m.name);
    console.log('✅ Ollama connected. Available models:', models.join(', ') || '(none)');
    if (!models.some(m => m.startsWith(OLLAMA_MODEL.split(':')[0]))) {
      console.warn(`⚠️  Model "${OLLAMA_MODEL}" not found. Run: ollama pull ${OLLAMA_MODEL}`);
    }
  } catch {
    console.warn('⚠️  Ollama not reachable at', OLLAMA_URL, '— falling back to mock text');
  }
}

// ────────────────────────────────────────────
// Helpers
// ────────────────────────────────────────────
function cleanText(text) {
  // Drop incomplete trailing sentence
  const sentences = text.match(/[^.!?]+[.!?]+/g) || [];
  const clean = sentences.length > 1 ? sentences.slice(0, -1).join(' ').trim() : text.trim();
  return clean || text.trim();
}

function generateMockText() {
  const lines = [
    "The air was thick with anticipation as shadows danced along ancient walls.",
    "A sudden chill swept through, carrying whispers of things long forgotten.",
    "The ground trembled slightly — a warning, or perhaps an invitation.",
    "Time seemed to slow, the moment stretching like taffy in the fading light.",
    "Something stirred in the darkness, aware now that it was no longer alone.",
    "The silence that followed was the kind that had weight, texture, meaning.",
    "Every instinct screamed caution, yet curiosity pulled with equal force.",
    "The path ahead forked unexpectedly — each way shrouded in mystery.",
  ];
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  return `${pick(lines)} ${pick(lines)} ${pick(lines)}`;
}

function generateChoices(genre, chapterIndex) {
  const genreChoices = {
    fantasy: [
      ["Cast a spell of protection", "Draw your enchanted sword", "Summon an ancient spirit"],
      ["Enter the Forbidden Forest", "Seek the Oracle's wisdom", "Follow the glowing runes"],
      ["Forge an alliance with the elves", "Challenge the dark wizard", "Seek the lost artifact"],
    ],
    scifi: [
      ["Activate the emergency beacon", "Hack into the mainframe", "Engage cloaking device"],
      ["Dock with the derelict station", "Jump to hyperspace", "Broadcast a distress signal"],
      ["Negotiate with the alien council", "Initiate self-destruct protocol", "Escape in the shuttle"],
    ],
    mystery: [
      ["Examine the hidden letter", "Question the suspicious butler", "Search the locked room"],
      ["Follow the masked stranger", "Decode the cryptic message", "Visit the abandoned warehouse"],
      ["Confront the prime suspect", "Dig up the buried secret", "Call in a trusted ally"],
    ],
    horror: [
      ["Investigate the strange noise", "Barricade the door", "Run for the exit"],
      ["Read the cursed tome", "Perform the ritual", "Wake the sleeping stranger"],
      ["Face the creature alone", "Flee into the storm", "Make a desperate bargain"],
    ],
    romance: [
      ["Confess your feelings at last", "Send an anonymous letter", "Meet at the secret garden"],
      ["Accept the invitation to dance", "Reveal your hidden past", "Choose heart over duty"],
      ["Propose under the stars", "Walk away forever", "Fight for what you love"],
    ],
    adventure: [
      ["Climb the treacherous cliff", "Dive into the underground river", "Decode the ancient map"],
      ["Trust the mysterious guide", "Take the dangerous shortcut", "Set a clever trap"],
      ["Claim the legendary treasure", "Sacrifice it for the greater good", "Share it with the village"],
    ],
  };
  const key = genre?.toLowerCase() || 'adventure';
  const sets = genreChoices[key] || genreChoices.adventure;
  return sets[Math.min(chapterIndex, sets.length - 1)];
}

function getSceneImage(genre, chapterIndex) {
  // Picsum Photos: deterministic seed = same image per genre+chapter, instant CDN delivery
  // Seed ranges chosen to match each genre's visual mood
  const seeds = {
    fantasy:   [10, 11, 12, 13, 14],
    scifi:     [20, 21, 22, 23, 24],
    mystery:   [30, 31, 32, 33, 34],
    horror:    [40, 41, 42, 43, 44],
    romance:   [50, 51, 52, 53, 54],
    adventure: [60, 61, 62, 63, 64],
  };
  const key = genre?.toLowerCase() || 'adventure';
  const arr = seeds[key] || seeds.adventure;
  const seed = arr[chapterIndex % arr.length];
  // /seed/:seed/width/height — served from fast CDN, no API key needed
  return `https://picsum.photos/seed/${seed}/800/400`;
}

// Shorter, focused prompts = faster Ollama responses
function buildPrompt(genre, characters, setting, previousText, choice) {
  if (!previousText) {
    return (
      `You are a ${genre} story writer. Write a vivid 2-paragraph opening scene.\n` +
      `Setting: ${setting}\nCharacters: ${characters}\n` +
      `End with rising tension. No titles, no commentary — story text only.`
    );
  }
  return (
    `Continue this ${genre} story in 2 paragraphs.\n` +
    `Characters: ${characters} | Setting: ${setting}\n` +
    `The character just chose to: ${choice}\n\n` +
    `Previous text (last 400 chars): ...${previousText.slice(-400)}\n\n` +
    `Write what happens next. No titles, no commentary — story text only.`
  );
}

function buildConclusionPrompt(genre, characters, setting, previousText, choice) {
  return (
    `Write a 2-paragraph satisfying conclusion to this ${genre} story.\n` +
    `Characters: ${characters} | Setting: ${setting}\n` +
    `Final choice: ${choice}\n\n` +
    `Previous text (last 400 chars): ...${previousText.slice(-400)}\n\n` +
    `End the story powerfully. No titles, no commentary — story text only.`
  );
}

// ────────────────────────────────────────────
// Routes
// ────────────────────────────────────────────
app.post('/api/start', async (req, res) => {
  const { genre = 'adventure', characters = 'a brave hero', setting = 'a mysterious land' } = req.body;
  const id = uuidv4();

  const prompt = buildPrompt(genre, characters, setting, null, null);
  const sceneText = await generateText(prompt);
  const choices = generateChoices(genre, 0);
  const image = getSceneImage(genre, 0);

  const story = {
    id, genre, characters, setting,
    chapters: [{ index: 0, text: sceneText, choices, choiceMade: null, image }],
    concluded: false,
    createdAt: new Date().toISOString(),
  };
  stories.set(id, story);

  res.json({ id, chapter: 0, text: sceneText, choices, image, concluded: false });
});

app.post('/api/continue', async (req, res) => {
  const { id, choice, chapterIndex } = req.body;
  const story = stories.get(id);
  if (!story) return res.status(404).json({ error: 'Story not found' });

  if (story.chapters[chapterIndex]) {
    story.chapters[chapterIndex].choiceMade = choice;
  }

  const fullText = story.chapters.map(c => c.text).join('\n\n');
  const nextIndex = chapterIndex + 1;
  const isFinal = nextIndex >= 3;

  const prompt = isFinal
    ? buildConclusionPrompt(story.genre, story.characters, story.setting, fullText, choice)
    : buildPrompt(story.genre, story.characters, story.setting, fullText, choice);

  const sceneText = await generateText(prompt);
  const choices = isFinal ? [] : generateChoices(story.genre, nextIndex);
  const image = getSceneImage(story.genre, nextIndex);

  const chapter = { index: nextIndex, text: sceneText, choices, choiceMade: null, image };
  story.chapters.push(chapter);
  story.concluded = isFinal;
  stories.set(id, story);

  res.json({ id, chapter: nextIndex, text: sceneText, choices, image, concluded: isFinal });
});

app.get('/api/story/:id', (req, res) => {
  const story = stories.get(req.params.id);
  if (!story) return res.status(404).json({ error: 'Story not found' });
  res.json(story);
});

// ────────────────────────────────────────────
// Startup
// ────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => {
  console.log(`🚀 Story API running on http://localhost:${PORT}`);
  await checkOllama();
});