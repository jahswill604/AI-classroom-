export type OnboardingTopic = 'Programming' | 'Mathematics' | 'Design' | 'Business' | 'Marketing' | 'Languages';
export type OnboardingLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type OnboardingGoal = 'Career' | 'School' | 'Curiosity' | 'Certification' | 'Business';

export interface OnboardingData {
  userName: string;
  topic: OnboardingTopic | null;
  level: OnboardingLevel | null;
  dailyTime: string; // e.g. "15 min"
  goal: OnboardingGoal | null;
}

export type ModuleState = 'done' | 'current' | 'locked';

export interface LessonModule {
  id: number | string;
  title: string;
  description: string;
  state: ModuleState;
  duration: string; // e.g. "Completed · 12 min" or "Current · ~10 min left" or "Locked · Unlocks after Attributes"
  skillsGained: string[];
  lessonsList: string[];
  detailedWhatToLearn: string;

  // Output Contract Fields
  curriculum_id?: string;
  order?: number;
  summary?: string;
  status?: ModuleState;
  est_minutes?: number;
  skills_gained?: string[];
}

export interface CourseCurriculum {
  curriculum_id: string;
  title: string;
  modules: LessonModule[];
}

export type TutorPersonality = 'formal' | 'friendly' | 'playful' | 'calm';
export type TutorSpeed = 'slower' | 'balanced' | 'faster';

export interface TutorConfig {
  personality: TutorPersonality;
  speed: TutorSpeed;
  voice: string; // e.g. "Warm — Female (US)"
  voiceFirstMode: boolean;
  dailyReminders: boolean;
  dailyReminderTime: string;
  theme: 'light' | 'dark';
}

export interface QuizQuestion {
  id: string;
  question: string;
  codeBlock?: string;
  options: string[];
  correctAnswerIndex: number;
  explanation: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'nova';
  text: string;
  timestamp: string;
  analogyIndex?: number;
  analogyTotal?: number;
}

export interface LessonBeat {
  id: number;
  timeMs: number; // cumulative or relative? Let's make it timestamp in the track (milliseconds)
  topic: string;
  caption: string;
  revealLines: string[]; // which lines of code/elements are revealed
  highlightElement?: string; // e.g. 'title', 'nav', 'content'
  quiz?: QuizQuestion; // optional quiz that pauses the lesson
}

export interface ProgressState {
  masteryScore: number;
  retentionScore: number;
  consistencyScore: number;
  streakDays: number;
  totalHours: number;
  lessonsCompleted: number;
  skills: { name: string; score: number; suggestions?: string }[];
  heatmap: number[]; // 28 values representing activity intensity (0-4)
}
