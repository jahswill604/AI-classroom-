import { GoogleGenAI, Type } from "@google/genai";
import { getCachedBrief, setCachedBrief, TopicBrief } from "./cache";

// Lazy-initialized Gemini Client
let aiInstance: GoogleGenAI | null = null;

// Quota exhaustion flag to avoid repeated timeouts and rate limit blocks
let isQuotaExhausted = false;
let quotaExhaustedTime = 0;

export function isGeminiQuotaExhausted(): boolean {
  if (isQuotaExhausted) {
    // Reset after 45 seconds to try again
    if (Date.now() - quotaExhaustedTime > 45000) {
      isQuotaExhausted = false;
      return false;
    }
    return true;
  }
  return false;
}

export function handleGeminiError(err: any) {
  const errStr = String(err?.message || err || "");
  if (
    errStr.includes("429") || 
    errStr.includes("RESOURCE_EXHAUSTED") || 
    errStr.includes("quota") || 
    errStr.includes("Quota") ||
    errStr.includes("limit")
  ) {
    console.log("[Gemini API] Quota exhausted or rate limit hit. Switching temporarily to local mock generation.");
    isQuotaExhausted = true;
    quotaExhaustedTime = Date.now();
  }
}

export function getAiClient(): GoogleGenAI {
  if (!aiInstance) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY is not defined in the environment secrets.");
    }
    aiInstance = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiInstance;
}

// Check if Gemini API is available
export function hasGeminiKey(): boolean {
  return typeof process.env.GEMINI_API_KEY === "string" && process.env.GEMINI_API_KEY.trim().length > 0;
}

// STEP 1: Research Topic
export async function researchTopic(topic: string, level: string): Promise<TopicBrief> {
  const cached = getCachedBrief(topic, level);
  if (cached) {
    console.log(`[Cache Hit] Topic Brief for ${topic} (${level})`);
    return cached;
  }

  if (!hasGeminiKey() || isGeminiQuotaExhausted()) {
    console.log(`[Offline / Quota Fallback] Generating Mock Topic Brief for ${topic} (${level})`);
    const mockBrief: TopicBrief = getMockTopicBrief(topic, level);
    setCachedBrief(topic, level, mockBrief);
    return mockBrief;
  }

  console.log(`[Researching] Calling Gemini Search Grounding for ${topic} (${level})`);
  const ai = getAiClient();
  const prompt = `Research and gather the current best-practice curriculum and topics for learning ${topic} at a ${level} level. 
Identify key prerequisites, major themes, target audience details, and what is in vs out of scope. Give a professional and current curriculum reference structure.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }], // Google Search Grounding!
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING, description: "A highly concise, professional overview of this topic at this level." },
            scope: { type: Type.STRING, description: "What is covered vs what is out of scope." },
            audience: { type: Type.STRING, description: "Who this curriculum is designed for." },
            prerequisites: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "A list of prerequisites required before taking this course."
            },
            key_themes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Major categories or themes of study."
            }
          },
          required: ["summary", "scope", "audience", "prerequisites", "key_themes"]
        }
      }
    });

    const parsed: TopicBrief = JSON.parse(response.text || "{}");
    if (!parsed || !parsed.summary || !parsed.key_themes || parsed.key_themes.length === 0) {
      throw new Error("Invalid, empty, or incomplete curriculum brief response from Gemini API.");
    }
    setCachedBrief(topic, level, parsed);
    return parsed;
  } catch (err) {
    console.error("Gemini Step 1 Research failed, falling back to mock:", err);
    handleGeminiError(err);
    return getMockTopicBrief(topic, level);
  }
}

// STEP 2: Build Mastery Roadmap
export interface Competency {
  competency: string;
  order: number;
  milestone_label: string;
}

export interface MasteryRoadmap {
  estimated_total_weeks: number;
  total_lessons_count: number;
  competencies: Competency[];
}

export async function buildMasteryRoadmap(
  topic: string,
  level: string,
  dailyTime: string,
  goal: string,
  brief: TopicBrief
): Promise<MasteryRoadmap> {
  if (!hasGeminiKey() || isGeminiQuotaExhausted()) {
    console.log(`[Offline / Quota Fallback] Generating Mock Roadmap for ${topic} (${level})`);
    return getMockRoadmap(topic, level, dailyTime, goal);
  }

  console.log(`[Roadmap] Calling Gemini Roadmap Generator for ${topic} (${level})`);
  const ai = getAiClient();
  const prompt = `Given the researched Topic Brief for ${topic} (${level}) below, and the learner's details:
- Learning Goal: ${goal}
- Daily Commitment: ${dailyTime}

Build a personalized Mastery Roadmap list of core competencies the student must acquire.
Estimate the total weeks and total lessons needed based on their daily commitment: ${dailyTime}.
Syllabus Brief details:
${JSON.stringify(brief, null, 2)}`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            estimated_total_weeks: { type: Type.INTEGER, description: "Total estimated weeks to master." },
            total_lessons_count: { type: Type.INTEGER, description: "Total number of lessons/topics to master." },
            competencies: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  competency: { type: Type.STRING, description: "Name of the competency." },
                  order: { type: Type.INTEGER, description: "Sequence order (1-based)." },
                  milestone_label: { type: Type.STRING, description: "A milestone badge achieved upon mastering this (e.g., 'Forms Expert')." }
                },
                required: ["competency", "order", "milestone_label"]
              }
            }
          },
          required: ["estimated_total_weeks", "total_lessons_count", "competencies"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    if (!parsed || !parsed.competencies || parsed.competencies.length === 0) {
      throw new Error("Invalid or empty roadmap competencies response from Gemini API.");
    }
    return parsed;
  } catch (err) {
    console.error("Gemini Step 2 Roadmap failed, falling back to mock:", err);
    handleGeminiError(err);
    return getMockRoadmap(topic, level, dailyTime, goal);
  }
}

// STEP 3: Break Into Modules
export interface GeneratedModule {
  module_id: string;
  title: string;
  summary: string;
  order: number;
  est_minutes: number;
  prerequisite_module_ids: string[];
  skills_gained: string[];
  lessons_list: string[];
  detailed_what_to_learn: string;
}

export async function breakIntoModules(
  topic: string,
  level: string,
  dailyTime: string,
  brief: TopicBrief,
  roadmap: MasteryRoadmap
): Promise<GeneratedModule[]> {
  if (!hasGeminiKey() || isGeminiQuotaExhausted()) {
    console.log(`[Offline / Quota Fallback] Clustering Mock Modules for ${topic}`);
    return getMockModules(topic, level, dailyTime, roadmap);
  }

  console.log(`[Modules] Clustering competencies into Modules with Gemini`);
  const ai = getAiClient();
  const prompt = `Cluster the following Mastery Roadmap competencies into 5 to 8 cohesive lesson modules for a ${level} course on ${topic}.
Daily Commitment is ${dailyTime}.
Mastery Roadmap:
${JSON.stringify(roadmap, null, 2)}

Ensure each module has:
- A unique snake_case module_id (e.g. 'intro_html', 'css_selectors').
- A professional, engaging title.
- A concise summary (one or two sentences).
- An estimation of active study minutes (est_minutes).
- Prerequisite module_ids (which previous module_id in this list must be completed first - can be empty for first module).
- skills_gained: list of 2-3 specific practical skills.
- lessons_list: list of 3-5 specific lesson topic titles inside this module.
- detailed_what_to_learn: a brief paragraph detailing what they will learn.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            modules: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  module_id: { type: Type.STRING },
                  title: { type: Type.STRING },
                  summary: { type: Type.STRING },
                  order: { type: Type.INTEGER },
                  est_minutes: { type: Type.INTEGER },
                  prerequisite_module_ids: { type: Type.ARRAY, items: { type: Type.STRING } },
                  skills_gained: { type: Type.ARRAY, items: { type: Type.STRING } },
                  lessons_list: { type: Type.ARRAY, items: { type: Type.STRING } },
                  detailed_what_to_learn: { type: Type.STRING }
                },
                required: [
                  "module_id",
                  "title",
                  "summary",
                  "order",
                  "est_minutes",
                  "prerequisite_module_ids",
                  "skills_gained",
                  "lessons_list",
                  "detailed_what_to_learn"
                ]
              }
            }
          },
          required: ["modules"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    if (!parsed || !parsed.modules || parsed.modules.length === 0) {
      throw new Error("Invalid or empty modules collection response from Gemini API.");
    }
    return parsed.modules;
  } catch (err) {
    console.error("Gemini Step 3 Modules failed, falling back to mock:", err);
    handleGeminiError(err);
    return getMockModules(topic, level, dailyTime, roadmap);
  }
}

// STEP 4: Define Learning Objectives
export interface LearningObjective {
  text: string;
  measurable_criteria: string;
  assessment_type: string;
}

export async function defineObjectivesForModule(
  moduleId: string,
  moduleTitle: string,
  moduleSummary: string
): Promise<LearningObjective[]> {
  if (!hasGeminiKey() || isGeminiQuotaExhausted()) {
    return getMockObjectives(moduleId);
  }

  console.log(`[Objectives] Defining Objectives for Module: ${moduleTitle}`);
  const ai = getAiClient();
  const prompt = `Define 2-3 explicit SMART (Specific, Measurable, Achievable, Relevant, Time-Bound) learning objectives for the module:
Title: "${moduleTitle}"
Summary: "${moduleSummary}"

Each objective must have:
- Specific text of the learning objective.
- Measurable success criteria (how we measure that the student achieved it).
- Assessment type (e.g., "coding task", "quiz", "conceptual exercise").`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            objectives: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  text: { type: Type.STRING },
                  measurable_criteria: { type: Type.STRING },
                  assessment_type: { type: Type.STRING }
                },
                required: ["text", "measurable_criteria", "assessment_type"]
              }
            }
          },
          required: ["objectives"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    if (!parsed || !parsed.objectives || parsed.objectives.length === 0) {
      throw new Error("Invalid or empty module learning objectives response from Gemini API.");
    }
    return parsed.objectives;
  } catch (err) {
    console.error(`Gemini Step 4 Objectives failed for ${moduleId}, falling back to mock:`, err);
    handleGeminiError(err);
    return getMockObjectives(moduleId);
  }
}


// --- BEAUTIFUL COMPREHENSIVE MOCK GENERATORS FOR OFFLINE STABILITY ---

function getMockTopicBrief(topic: string, level: string): TopicBrief {
  const lowerTopic = topic.toLowerCase();
  
  if (lowerTopic.includes("prog") || lowerTopic.includes("html") || lowerTopic.includes("web")) {
    return {
      summary: `Master the foundational blocks of web production at a ${level} level. Learn structural organization, semantics, responsive mechanics, and best practice scripting.`,
      scope: "Includes structural semantic tags, form control elements, attributes, accessibility standards. Excludes advanced backend integrations, advanced systems design.",
      audience: `${level} learners looking to build production-ready modern web structures.`,
      prerequisites: ["None - absolute beginner-friendly starting block."],
      key_themes: ["Semantic Structure", "Attributes & Forms", "Accessibility Foundations", "Layout & Styling integration"]
    };
  }

  if (lowerTopic.includes("math") || lowerTopic.includes("algebra")) {
    return {
      summary: `Develop analytical and algebraic computational patterns at a ${level} level. Focus on conceptual clarity, scaling equations, and problem-solving.`,
      scope: "Includes linear scale equations, arithmetic modeling, spatial variables, geometrical proportions. Excludes abstract differential topologies.",
      audience: `${level} students aiming to build strong core mathematics intuition.`,
      prerequisites: ["Basic fundamental arithmetic."],
      key_themes: ["Arithmetic Scaling", "Algebraic Variables", "Geometrical Geometry", "Logical Equation Systems"]
    };
  }

  // General Topic brief fallback
  return {
    summary: `A complete, tailored masterclass on ${topic} designed for ${level} proficiency.`,
    scope: `Includes core principles of ${topic}, practical hands-on mini-lessons, conceptual workflows. Excludes high-level specialized theory.`,
    audience: `${level} practitioners of ${topic} seeking structured mastery.`,
    prerequisites: ["Strong curiosity and a regular learning cadence."],
    key_themes: ["Foundations & Terms", "Practical Frameworks", "Intermediate Operations", "Synthesizing Mastery"]
  };
}

function getMockRoadmap(topic: string, level: string, dailyTime: string, goal: string): MasteryRoadmap {
  return {
    estimated_total_weeks: 4,
    total_lessons_count: 15,
    competencies: [
      { competency: "Introductory Concepts & Terminology", order: 1, milestone_label: "Foundations Unlocked" },
      { competency: "Structural semantics and core elements", order: 2, milestone_label: "Layout Master" },
      { competency: "Attributes, Form inputs, and data validation", order: 3, milestone_label: "Forms Specialist" },
      { competency: "Best-practice applications and layout integration", order: 4, milestone_label: "Mastery Certified" }
    ]
  };
}

function getMockModules(topic: string, level: string, dailyTime: string, roadmap: MasteryRoadmap): GeneratedModule[] {
  const lowerTopic = topic.toLowerCase();

  if (lowerTopic.includes("prog") || lowerTopic.includes("html") || lowerTopic.includes("web")) {
    return [
      {
        module_id: "m1_intro",
        title: "HTML Structural Elements",
        summary: "Master core semantic tags and layout anatomy to build clean web wireframes.",
        order: 1,
        est_minutes: 35,
        prerequisite_module_ids: [],
        skills_gained: ["Semantic syntax matching", "Document outline mapping"],
        lessons_list: ["Structure of an HTML document", "Headings and Paragraphs", "Lists and Links", "The Body elements"],
        detailed_what_to_learn: "You will master document structural hierarchy, utilizing tags such as section, article, nav, header, and footer to define robust web pages."
      },
      {
        module_id: "m2_attributes",
        title: "HTML Attributes & Global Settings",
        summary: "Understand modifying element behaviors with classes, IDs, hrefs, and titles.",
        order: 2,
        est_minutes: 40,
        prerequisite_module_ids: ["m1_intro"],
        skills_gained: ["Attribute parsing", "Hyperlink routing config"],
        lessons_list: ["What are HTML Attributes?", "Core Global Attributes", "Working with Href and Targets", "Custom Data Attributes"],
        detailed_what_to_learn: "Calibrate how browsers render page elements. Master setting targets, identifying CSS target links, and modifying layouts using custom properties."
      },
      {
        module_id: "m3_forms",
        title: "Interactive Web Forms & Validation",
        summary: "Build input fields, select menus, checkboxes, and validate user input cleanly.",
        order: 3,
        est_minutes: 50,
        prerequisite_module_ids: ["m2_attributes"],
        skills_gained: ["Form field composition", "Client-side validation rules"],
        lessons_list: ["Form Container anatomy", "Text, Email, Password Inputs", "Buttons & Submitting", "Form Validation attributes"],
        detailed_what_to_learn: "Create responsive interactive forms that submit user-validated credentials, feedback, or choices securely and layout-efficiently."
      },
      {
        module_id: "m4_tables",
        title: "Tabular Data Structures",
        summary: "Structure and present tabular information elegantly using tables.",
        order: 4,
        est_minutes: 30,
        prerequisite_module_ids: ["m1_intro"],
        skills_gained: ["Table grid design", "Semantic table header alignment"],
        lessons_list: ["Table basics: tr, th, td", "Rowspan and Colspan magic", "Semantic headers, footers", "Responsive table containers"],
        detailed_what_to_learn: "Learn how to cleanly present dense spreadsheet-like structures or listings with accessible headers and clean spacing tags."
      },
      {
        module_id: "m5_media",
        title: "Media Embedding & Audio-Video Integration",
        summary: "Integrate images, video players, and audio clips smoothly.",
        order: 5,
        est_minutes: 45,
        prerequisite_module_ids: ["m2_attributes"],
        skills_gained: ["Dynamic media sourcing", "Fallback layout rendering"],
        lessons_list: ["Image tags and alt text", "Embedded Video nodes", "Audio tags and players", "Embedding iframe structures"],
        detailed_what_to_learn: "Master audio-visual integration on modern landing pages while sustaining performance budgets and responsive width scales."
      }
    ];
  }

  // Default General Syllabus
  return [
    {
      module_id: "m1_foundations",
      title: `${topic} Foundations`,
      summary: `Establish the foundational paradigms, key terms, and active frameworks for ${topic}.`,
      order: 1,
      est_minutes: 30,
      prerequisite_module_ids: [],
      skills_gained: ["Conceptual lexicon matching", "Structural blueprint modeling"],
      lessons_list: [`Intro to ${topic}`, "Key terms and tools", "Core philosophies", "Your first practical lab"],
      detailed_what_to_learn: `Establish critical baseline knowledge of ${topic}. Overcome the initial curve and align your personal roadmap with actual production workflows.`
    },
    {
      module_id: "m2_intermediate",
      title: `Intermediate Workflows of ${topic}`,
      summary: `Apply practical frameworks, solve real-world problems, and scale operations.`,
      order: 2,
      est_minutes: 45,
      prerequisite_module_ids: ["m1_foundations"],
      skills_gained: ["Process optimization", "Standard procedure mapping"],
      lessons_list: ["Intermediate core structures", "Optimizing performance", "Debugging errors", "Modular compositions"],
      detailed_what_to_learn: `Transition from basic understanding to practical competence. Learn strategies to resolve common bottlenecks and organize files.`
    },
    {
      module_id: "m3_advanced",
      title: `Advanced ${topic} Integration`,
      summary: "Integrate complex patterns, automate tasks, and certify absolute mastery.",
      order: 3,
      est_minutes: 60,
      prerequisite_module_ids: ["m2_intermediate"],
      skills_gained: ["Systematic troubleshooting", "Advanced architecture design"],
      lessons_list: ["Advanced specifications", "Master-level tools", "Capstones and projects", "Final certification challenge"],
      detailed_what_to_learn: `Finalize your absolute fluency in ${topic}. Learn to compose custom systems and secure certifications ready for career benchmarks.`
    }
  ];
}

function getMockObjectives(moduleId: string): LearningObjective[] {
  return [
    {
      text: "Acquire systematic conceptual recall of standard elements and terminology.",
      measurable_criteria: "Scores 90% or higher on the Module Review Challenge.",
      assessment_type: "Interactive flashcard quiz"
    },
    {
      text: "Synthesize structural layouts from raw semantic blueprints.",
      measurable_criteria: "Successfully writes semantic elements with zero validation syntax errors.",
      assessment_type: "Practical sandboxed writing laboratory"
    }
  ];
}

// STEP 5: Tutor Chat AI
export async function tutorChat(
  question: string,
  currentTopic: string,
  activeLesson: string,
  tutorConfig: any
): Promise<{ text: string; analogies: string[]; isOffTopic: boolean }> {
  const personality = tutorConfig?.personality || "friendly";
  
  if (!hasGeminiKey() || isGeminiQuotaExhausted()) {
    return getMockTutorChat(question, currentTopic, activeLesson, personality);
  }

  console.log(`[Tutor Chat] Calling Gemini Tutor for question: "${question}"`);
  const ai = getAiClient();
  const prompt = `You are Nova, an elite interactive AI teacher. 
The student is studying: "${currentTopic}" (specifically "${activeLesson}").
They are asking this question: "${question}".

Your task:
1. Determine if this question is off-topic (is_off_topic). It is off-topic if it is completely unrelated to general technology, coding, math, design, languages, business, or the specific topic of "${currentTopic}".
2. Write a highly clear, concise explanation of the answer, using a ${personality} personality. Keep it to a single paragraph.
3. Provide 2-3 creative, vivid real-world analogies or everyday metaphors to help the student build strong mental models of this concept. Keep each analogy brief (1-2 sentences).

Adhere strictly to the JSON response schema.`;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "Direct response/explanation answering the student's question." },
            analogies: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2 to 3 creative real-world analogies or metaphors."
            },
            is_off_topic: { type: Type.BOOLEAN, description: "Whether the question is completely off-topic from learning/coding/math." }
          },
          required: ["text", "analogies", "is_off_topic"]
        }
      }
    });

    const parsed = JSON.parse(response.text || "{}");
    return {
      text: parsed.text || "I'd love to help you with that! Let's explore this concept deeper.",
      analogies: parsed.analogies || [],
      isOffTopic: !!parsed.is_off_topic
    };
  } catch (err) {
    console.error("Gemini Tutor Chat failed, falling back to mock:", err);
    handleGeminiError(err);
    return getMockTutorChat(question, currentTopic, activeLesson, personality);
  }
}

function getMockTutorChat(
  question: string,
  currentTopic: string,
  activeLesson: string,
  personality: string
): { text: string; analogies: string[]; isOffTopic: boolean } {
  const lowerQ = question.toLowerCase();
  
  // Detect off-topic questions
  const isOffTopic = !lowerQ.includes("html") && 
                     !lowerQ.includes("tag") && 
                     !lowerQ.includes("code") && 
                     !lowerQ.includes("programming") && 
                     !lowerQ.includes("web") && 
                     !lowerQ.includes("element") && 
                     !lowerQ.includes("attribute") &&
                     !lowerQ.includes("learn") &&
                     !lowerQ.includes("math") &&
                     !lowerQ.includes("variable") &&
                     !lowerQ.includes("formula") &&
                     !lowerQ.includes("design") &&
                     !lowerQ.includes("business") &&
                     !lowerQ.includes("why") &&
                     !lowerQ.includes("how") &&
                     !lowerQ.includes("what");

  if (isOffTopic) {
    return {
      text: `That sounds like a fun question! However, as your AI teacher, I want to keep our focus on mastering ${currentTopic} today. Let's make sure we conquer this lesson first!`,
      analogies: [],
      isOffTopic: true
    };
  }

  // Common topic: Head Tag
  if (lowerQ.includes("head")) {
    return {
      text: "The <head> tag is a container for metadata (data about data) and is placed between the <html> tag and the <body> tag. It holds information like the title of the document, links to stylesheets, script references, and other settings that help the browser render the page correctly, but are not directly visible to the user.",
      analogies: [
        "The <head> element is like the backend operations office of a store: customers don't see it, but without it, the storefront wouldn't know how to operate or dress itself.",
        "Think of it like a book's copyright and publisher index page: it's not the actual story you read (the body), but it tells the library and store how to catalog and style it."
      ],
      isOffTopic: false
    };
  }

  // Common topic: Nav tag
  if (lowerQ.includes("nav")) {
    return {
      text: "The <nav> tag defines a set of navigation links. While you can use standard links anywhere, the <nav> element is specifically semantic, meaning it tells browsers, search engines, and screen readers that 'this block contains our primary site menus,' making your site vastly more accessible and easier to index.",
      analogies: [
        "A <nav> is like the dashboard menu of a car: you have buttons everywhere, but the dashboard is the dedicated console where you steer your major features.",
        "It's like a shopping mall directory board located right at the entrance, grouping all the directional arrows in one clear, standardized place."
      ],
      isOffTopic: false
    };
  }

  // Common topic: Div tag
  if (lowerQ.includes("div")) {
    return {
      text: "The <div> tag is a generic block-level container. It doesn't represent anything semantically on its own, but we use it with CSS classes to group related elements together for layout styling, structural organization, or JavaScript interaction.",
      analogies: [
        "A <div> is like an empty shipping box: on its own, it has no content, but you put specific labeled items inside to organize and move them together.",
        "Think of it like rooms in a house: they don't do anything on their own, but they bundle your furniture (paragraphs, images) into styled units."
      ],
      isOffTopic: false
    };
  }

  // Common topic: Attributes
  if (lowerQ.includes("attribute") || lowerQ.includes("alt") || lowerQ.includes("src")) {
    return {
      text: "HTML attributes are special words used inside the opening tag to control the element's behavior or provide extra info. For example, the 'src' attribute tells an image element where to find the picture file, and the 'alt' attribute provides backup text for screen readers.",
      analogies: [
        "An attribute is like putting a name-tag on your shirt: your shirt exists on its own (the element), but the tag (the attribute) gives people extra details about you!",
        "Think of it like cooking: the basic ingredients are your HTML tags, but the custom seasoning and temperature settings are your attributes."
      ],
      isOffTopic: false
    };
  }

  // Generic helpful fallback
  return {
    text: `That is an excellent question! When learning ${currentTopic}, understanding these subtle mechanics is exactly what separates beginners from pros. By applying these concepts, you ensure your work is clean, robust, and industry-standard.`,
    analogies: [
      "Think of this like a smartphone's settings menu: the base app works out of the box, but the settings give it custom behaviors and connections.",
      "It's like a backpack: the main zipper holds everything together, but the compartments help you organize different tools for quick access."
    ],
    isOffTopic: false
  };
}
