import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = '/tmp/data';
const DB_FILE = path.join(DATA_DIR, 'db.json');

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
  // Real-time sync states for the applet
  onboarding: any;
  tutorConfig: any;
  modules: any[];
  progress: any;
}

// Interface to represent our database tables locally
export interface DbSchema {
  users: User[];
  curricula: {
    id: string;
    userId?: string;
    topic: string;
    level: string;
    goal: string;
    minutes_per_day: string;
    created_at: string;
  }[];
  modules: {
    id: string;
    curriculum_id: string;
    order_index: number;
    title: string;
    summary: string;
    est_minutes: number;
    skills_gained: string[];
    lessons_list: string[];
    detailed_what_to_learn: string;
  }[];
  learning_objectives: {
    id: string;
    module_id: string;
    text: string;
    measurable_criteria: string;
    assessment_type: string;
  }[];
}

const defaultSchema: DbSchema = {
  users: [],
  curricula: [],
  modules: [],
  learning_objectives: []
};

// Ensure database file and directory exist
function initDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultSchema, null, 2), 'utf8');
  }
}

// Read database
export function readDb(): DbSchema {
  initDb();
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      users: parsed.users || [],
      curricula: parsed.curricula || [],
      modules: parsed.modules || [],
      learning_objectives: parsed.learning_objectives || []
    };
  } catch (err) {
    console.error('Error reading database file, resetting to default:', err);
    return {
      users: [],
      curricula: [],
      modules: [],
      learning_objectives: []
    };
  }
}

// Write database atomically
export function writeDb(data: DbSchema) {
  initDb();
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

// Password cryptography functions
export function generateSalt(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function hashPassword(password: string, salt: string): string {
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

// User-based database operations
export function registerUser(username: string, passwordPlain: string): User | null {
  const db = readDb();
  const normalizedUsername = username.trim().toLowerCase();
  
  if (db.users.find(u => u.username.toLowerCase() === normalizedUsername)) {
    return null; // User already exists
  }

  const salt = generateSalt();
  const passwordHash = hashPassword(passwordPlain, salt);
  const userId = `usr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  const newUser: User = {
    id: userId,
    username: username.trim(),
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
    onboarding: {},
    tutorConfig: {
      personality: 'friendly',
      speed: 'balanced',
      voice: 'Warm — Female (US)',
      voiceFirstMode: true,
      dailyReminders: true,
      dailyReminderTime: '7:30 PM',
      theme: 'light',
    },
    modules: [],
    progress: {
      masteryScore: 0,
      retentionScore: 0,
      consistencyScore: 0,
      streakDays: 0,
      totalHours: 0,
      lessonsCompleted: 0,
      skills: [],
      heatmap: Array.from({ length: 28 }).map(() => 0),
    }
  };

  db.users.push(newUser);
  writeDb(db);
  return newUser;
}

export function authenticateUser(username: string, passwordPlain: string): User | null {
  const db = readDb();
  const normalizedUsername = username.trim().toLowerCase();
  const user = db.users.find(u => u.username.toLowerCase() === normalizedUsername);
  
  if (!user) return null;

  const checkHash = hashPassword(passwordPlain, user.salt);
  if (checkHash === user.passwordHash) {
    return user;
  }
  return null;
}

export function updateUserSyncData(userId: string, updates: {
  onboarding?: any;
  tutorConfig?: any;
  modules?: any[];
  progress?: any;
}) {
  const db = readDb();
  const index = db.users.findIndex(u => u.id === userId);
  if (index === -1) return null;

  const user = db.users[index];
  if (updates.onboarding !== undefined) user.onboarding = updates.onboarding;
  if (updates.tutorConfig !== undefined) user.tutorConfig = updates.tutorConfig;
  if (updates.modules !== undefined) user.modules = updates.modules;
  if (updates.progress !== undefined) user.progress = updates.progress;

  db.users[index] = user;
  writeDb(db);
  return user;
}

// Relational operations (linked to User if available)
export function saveCurriculum(topic: string, level: string, goal: string, dailyTime: string, userId?: string) {
  const db = readDb();
  const curriculumId = `curr_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  
  const newCurriculum = {
    id: curriculumId,
    userId,
    topic,
    level,
    goal,
    minutes_per_day: dailyTime,
    created_at: new Date().toISOString()
  };

  db.curricula.push(newCurriculum);
  writeDb(db);
  return newCurriculum;
}

export function saveModule(curriculumId: string, mod: {
  module_id: string;
  title: string;
  summary: string;
  order: number;
  est_minutes: number;
  skills_gained: string[];
  lessons_list?: string[];
  detailed_what_to_learn?: string;
}) {
  const db = readDb();
  const id = `mod_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  const newModule = {
    id,
    curriculum_id: curriculumId,
    order_index: mod.order,
    title: mod.title,
    summary: mod.summary,
    est_minutes: mod.est_minutes,
    skills_gained: mod.skills_gained,
    lessons_list: mod.lessons_list || [],
    detailed_what_to_learn: mod.detailed_what_to_learn || mod.summary
  };

  db.modules.push(newModule);
  writeDb(db);
  return newModule;
}

export function saveLearningObjective(moduleId: string, obj: {
  text: string;
  measurable_criteria: string;
  assessment_type: string;
}) {
  const db = readDb();
  const id = `obj_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

  const newObjective = {
    id,
    module_id: moduleId,
    text: obj.text,
    measurable_criteria: obj.measurable_criteria,
    assessment_type: obj.assessment_type
  };

  db.learning_objectives.push(newObjective);
  writeDb(db);
  return newObjective;
}

export function getFullCurriculum(curriculumId: string) {
  const db = readDb();
  const curriculum = db.curricula.find(c => c.id === curriculumId);
  if (!curriculum) return null;

  const modules = db.modules
    .filter(m => m.curriculum_id === curriculumId)
    .sort((a, b) => a.order_index - b.order_index);

  const modulesWithObjectives = modules.map(m => {
    const objectives = db.learning_objectives.filter(o => o.module_id === m.id);
    return {
      ...m,
      objectives
    };
  });

  return {
    ...curriculum,
    modules: modulesWithObjectives
  };
}
