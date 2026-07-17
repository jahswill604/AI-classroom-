import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { 
  researchTopic, 
  buildMasteryRoadmap, 
  breakIntoModules, 
  defineObjectivesForModule,
  tutorChat
} from "./server/generator";
import { 
  saveCurriculum, 
  saveModule, 
  saveLearningObjective,
  registerUser,
  authenticateUser,
  updateUserSyncData,
  readDb
} from "./server/db";

const app = express();
const PORT = 3000;

// Parse JSON request bodies
app.use(express.json());

// API: Authentication - Register
app.post("/api/auth/register", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password || username.trim().length < 2 || password.length < 4) {
    return res.status(400).json({ error: "Username must be at least 2 chars and password at least 4." });
  }

  const user = registerUser(username, password);
  if (!user) {
    return res.status(400).json({ error: "Username already taken." });
  }

  res.json({
    id: user.id,
    username: user.username,
    onboarding: user.onboarding,
    tutorConfig: user.tutorConfig,
    modules: user.modules,
    progress: user.progress
  });
});

// API: Authentication - Login
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  const user = authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: "Invalid username or password." });
  }

  res.json({
    id: user.id,
    username: user.username,
    onboarding: user.onboarding,
    tutorConfig: user.tutorConfig,
    modules: user.modules,
    progress: user.progress
  });
});

// API: Realtime Data Sync
app.post("/api/user/sync", (req, res) => {
  const { userId, updates } = req.body;
  if (!userId || !updates) {
    return res.status(400).json({ error: "Missing userId or updates payload." });
  }

  const updatedUser = updateUserSyncData(userId, updates);
  if (!updatedUser) {
    return res.status(404).json({ error: "User not found." });
  }

  res.json({ success: true, user: {
    id: updatedUser.id,
    username: updatedUser.username,
    onboarding: updatedUser.onboarding,
    tutorConfig: updatedUser.tutorConfig,
    modules: updatedUser.modules,
    progress: updatedUser.progress
  }});
});

// API: Get user profile by ID
app.get("/api/user/profile/:userId", (req, res) => {
  const { userId } = req.params;
  const db = readDb();
  const user = db.users.find(u => u.id === userId);
  if (!user) {
    return res.status(404).json({ error: "User not found." });
  }
  res.json({
    id: user.id,
    username: user.username,
    onboarding: user.onboarding,
    tutorConfig: user.tutorConfig,
    modules: user.modules,
    progress: user.progress
  });
});

// API: Get full database state (Admin Tools)
app.get("/api/admin/db", (req, res) => {
  try {
    const data = readDb();
    res.json(data);
  } catch (err: any) {
    console.error("Admin DB inspect error:", err);
    res.status(500).json({ error: err?.message || "Internal error reading database." });
  }
});

// API: Tutor AI Chat Explanation
app.post("/api/tutor/chat", async (req, res) => {
  const { question, currentTopic, activeLesson, tutorConfig } = req.body;
  if (!question) {
    return res.status(400).json({ error: "Missing question query parameter." });
  }

  try {
    const result = await tutorChat(
      question,
      currentTopic || "HTML Elements",
      activeLesson || "Lesson 3: Attributes",
      tutorConfig || {}
    );
    res.json(result);
  } catch (err: any) {
    console.error("Express tutor chat handler error:", err);
    res.status(500).json({ error: err?.message || "Internal server error during tutor conversation." });
  }
});

// In-memory Job Queue Store
interface OnboardingJob {
  jobId: string;
  status: "processing" | "completed" | "failed";
  progress: number;
  steps: {
    research: "pending" | "running" | "completed";
    roadmap: "pending" | "running" | "completed";
    modules: "pending" | "running" | "completed";
    objectives: "pending" | "running" | "completed";
  };
  error: string | null;
  modules: any[] | null;
  curriculum_id?: string;
  title?: string;
}

const jobs: Record<string, OnboardingJob> = {};

// API: Onboard Trigger Endpoint (Starts Job Async)
app.post("/api/course/onboard", (req, res) => {
  const { topic, level, dailyTime, goal, userId } = req.body;

  if (!topic || !level) {
    return res.status(400).json({ error: "Missing topic or starting level fields." });
  }

  const jobId = `job_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
  
  // Initialize Job state
  jobs[jobId] = {
    jobId,
    status: "processing",
    progress: 5,
    steps: {
      research: "pending",
      roadmap: "pending",
      modules: "pending",
      objectives: "pending",
    },
    error: null,
    modules: null,
  };

  // Start background generator pipeline execution (IIFE)
  (async () => {
    const job = jobs[jobId];
    try {
      console.log(`[Job ${jobId}] Beginning Curriculum Pipeline for ${topic} (${level})`);

      // STEP 1: Research Topic
      job.steps.research = "running";
      job.progress = 10;
      const brief = await researchTopic(topic, level);
      job.steps.research = "completed";
      job.progress = 30;

      // STEP 2: Build Mastery Roadmap
      job.steps.roadmap = "running";
      job.progress = 40;
      const roadmap = await buildMasteryRoadmap(topic, level, dailyTime, goal, brief);
      job.steps.roadmap = "completed";
      job.progress = 60;

      // STEP 3: Break Into Modules
      job.steps.modules = "running";
      job.progress = 70;
      const rawModules = await breakIntoModules(topic, level, dailyTime, brief, roadmap);
      job.steps.modules = "completed";
      job.progress = 85;

      // STEP 4: Define SMART Objectives per module (Parallelized!)
      job.steps.objectives = "running";
      
      console.log(`[Job ${jobId}] Defining SMART objectives for ${rawModules.length} modules in parallel...`);
      const objectivesMap = await Promise.all(
        rawModules.map(async (m) => {
          const objectivesList = await defineObjectivesForModule(m.module_id, m.title, m.summary);
          return {
            module_id: m.module_id,
            objectives: objectivesList,
          };
        })
      );
      
      job.steps.objectives = "completed";
      job.progress = 95;

      // STEP 5: Persist Curriculum and Modules to Local database schema
      console.log(`[Job ${jobId}] Persisting curriculum structure to local database...`);
      const dbCurriculum = saveCurriculum(topic, level, goal, dailyTime, userId);
      
      const dbModulesWithObjectives = rawModules.map((m, idx) => {
        // Save Module
        const dbModule = saveModule(dbCurriculum.id, {
          module_id: m.module_id,
          title: m.title,
          summary: m.summary,
          order: m.order || (idx + 1),
          est_minutes: m.est_minutes || 30,
          skills_gained: m.skills_gained || [],
          lessons_list: m.lessons_list || [],
          detailed_what_to_learn: m.detailed_what_to_learn || m.summary,
        });

        // Find objectives and save them
        const matchingObj = objectivesMap.find((o) => o.module_id === m.module_id);
        if (matchingObj) {
          matchingObj.objectives.forEach((obj) => {
            saveLearningObjective(dbModule.id, obj);
          });
        }

        return dbModule;
      });

      // STEP 6: Map to client-side contract expected by Screen 04 CourseRoadmap
      const mappedModulesForClient = dbModulesWithObjectives.map((m, idx) => {
        const isFirst = idx === 0;
        return {
          // Fields for Screen 04 CourseRoadmap (backward compatibility)
          id: idx + 1, // Number id required by types.ts
          title: m.title,
          description: m.summary,
          state: (isFirst ? "current" : "locked") as "current" | "locked",
          duration: isFirst ? `Current · ~${m.est_minutes} min` : `Locked · ~${m.est_minutes} min`,
          skillsGained: m.skills_gained,
          lessonsList: m.lessons_list,
          detailedWhatToLearn: m.detailed_what_to_learn,

          // Fields for newly requested Screen 04 Output Contract
          curriculum_id: dbCurriculum.id,
          order: idx + 1,
          summary: m.summary,
          status: (isFirst ? "current" : "locked") as "done" | "current" | "locked",
          est_minutes: m.est_minutes,
          skills_gained: m.skills_gained,
        };
      });

      // Complete job with curriculum fields at root and mapped modules
      job.curriculum_id = dbCurriculum.id;
      job.title = topic;
      job.modules = mappedModulesForClient;
      job.progress = 100;
      job.status = "completed";
      
      // If user is specified, sync the new modules automatically
      if (userId) {
        updateUserSyncData(userId, { modules: mappedModulesForClient });
      }
      
      console.log(`[Job ${jobId}] Completed Successfully with ${mappedModulesForClient.length} modules!`);
    } catch (err: any) {
      console.error(`[Job ${jobId}] Failed inside background processing pipeline:`, err);
      job.status = "failed";
      job.error = err?.message || "Internal generation timeout or model schema validation error.";
    }
  })();

  // Return job_id immediately to client
  res.json({ jobId });
});

// API: Job Status Polling Endpoint
app.get("/api/course/onboard/status/:jobId", (req, res) => {
  const { jobId } = req.params;
  const job = jobs[jobId];

  if (!job) {
    return res.status(404).json({ error: `Onboarding job '${jobId}' not found.` });
  }

  res.json(job);
});

// Start Server Setup (Vite Middleware Integration)
async function boot() {
  // Vite dev or static prod serving
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT} in ${process.env.NODE_ENV || "development"} mode.`);
  });
}

boot();
