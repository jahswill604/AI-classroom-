import fs from 'fs';
import path from 'path';

const DATA_DIR = '/tmp/data';
const CACHE_FILE = path.join(DATA_DIR, 'research_cache.json');

export interface TopicBrief {
  summary: string;
  scope: string;
  audience: string;
  prerequisites: string[];
  key_themes: string[];
}

export interface ResearchCache {
  // Key format: "topic_level" e.g., "Programming_Beginner"
  [key: string]: TopicBrief;
}

function initCache() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(CACHE_FILE)) {
    fs.writeFileSync(CACHE_FILE, JSON.stringify({}, null, 2), 'utf8');
  }
}

export function getCachedBrief(topic: string, level: string): TopicBrief | null {
  initCache();
  try {
    const raw = fs.readFileSync(CACHE_FILE, 'utf8');
    const cache: ResearchCache = JSON.parse(raw);
    const key = `${topic}_${level}`.toLowerCase().replace(/\s+/g, '_');
    return cache[key] || null;
  } catch (err) {
    console.error('Error reading research cache:', err);
    return null;
  }
}

export function setCachedBrief(topic: string, level: string, brief: TopicBrief) {
  initCache();
  try {
    const raw = fs.readFileSync(CACHE_FILE, 'utf8');
    const cache: ResearchCache = JSON.parse(raw);
    const key = `${topic}_${level}`.toLowerCase().replace(/\s+/g, '_');
    cache[key] = brief;
    fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), 'utf8');
  } catch (err) {
    console.error('Error saving to research cache:', err);
  }
}
