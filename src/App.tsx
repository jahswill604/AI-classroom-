import React, { useState, useEffect } from 'react';
import Onboarding from './components/Onboarding';
import HomeDashboard from './components/HomeDashboard';
import CourseRoadmap from './components/CourseRoadmap';
import AIClassroom from './components/AIClassroom';
import ProgressDashboard from './components/ProgressDashboard';
import ProfileSettings from './components/ProfileSettings';
import AuthScreen from './components/AuthScreen';
import { OnboardingData, TutorConfig, ProgressState, LessonModule } from './types';

// Initial local storage key names
const ONBOARDING_KEY = 'mastery_onboarding_data';
const CONFIG_KEY = 'mastery_tutor_config';
const PROGRESS_KEY = 'mastery_progress_data';
const MODULES_KEY = 'mastery_modules_list';

export default function App() {
  // 0. Current user auth state
  const [currentUser, setCurrentUser] = useState<{ id: string; username: string } | null>(() => {
    const saved = localStorage.getItem('mastery_user_profile');
    return saved ? JSON.parse(saved) : null;
  });

  // 1. Core Onboarding state
  const [onboarding, setOnboarding] = useState<OnboardingData>(() => {
    const saved = localStorage.getItem(ONBOARDING_KEY);
    return saved
      ? JSON.parse(saved)
      : { userName: '', topic: null, level: null, dailyTime: '15 min', goal: null };
  });

  // 2. Tutor personality config state
  const [tutorConfig, setTutorConfig] = useState<TutorConfig>(() => {
    const saved = localStorage.getItem(CONFIG_KEY);
    return saved
      ? JSON.parse(saved)
      : {
          personality: 'friendly',
          speed: 'balanced',
          voice: 'Warm — Female (US)',
          voiceFirstMode: true,
          dailyReminders: true,
          dailyReminderTime: '7:30 PM',
          theme: 'light',
        };
  });

  // 3. Dynamic syllabus modules
  const [modules, setModules] = useState<LessonModule[]>(() => {
    const saved = localStorage.getItem(MODULES_KEY);
    return saved ? JSON.parse(saved) : [];
  });

  // 4. Learning stats progress state
  const [progress, setProgress] = useState<ProgressState>(() => {
    const saved = localStorage.getItem(PROGRESS_KEY);
    return saved
      ? JSON.parse(saved)
      : {
          masteryScore: 78,
          retentionScore: 91,
          consistencyScore: 85,
          streakDays: 6,
          totalHours: 4.5,
          lessonsCompleted: 12,
          skills: [
            { name: 'HTML Structure', score: 92 },
            { name: 'Attributes', score: 74 },
            { name: 'Forms', score: 48, suggestions: '10 min review before your next lesson' },
          ],
          heatmap: Array.from({ length: 28 }).map(() => Math.floor(Math.random() * 5)),
        };
  });

  // 5. App active page/tab state
  const [activeTab, setActiveTab] = useState<'home' | 'roadmap' | 'classroom' | 'progress' | 'profile'>('home');
  const [isRoadmapLoading, setIsRoadmapLoading] = useState(false);

  // Job Polling status state
  interface JobStatus {
    jobId: string;
    status: 'processing' | 'completed' | 'failed';
    progress: number;
    steps: {
      research: 'pending' | 'running' | 'completed';
      roadmap: 'pending' | 'running' | 'completed';
      modules: 'pending' | 'running' | 'completed';
      objectives: 'pending' | 'running' | 'completed';
    };
    error: string | null;
  }
  const [onboardingJobStatus, setOnboardingJobStatus] = useState<JobStatus | null>(null);

  // Real-time synchronization helper
  const syncUserData = async (updatedFields: {
    onboarding?: OnboardingData;
    tutorConfig?: TutorConfig;
    modules?: LessonModule[];
    progress?: ProgressState;
  }) => {
    if (!currentUser) return;
    try {
      await fetch('/api/user/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          updates: updatedFields,
        }),
      });
    } catch (err) {
      console.error('Error syncing user data to real-time database:', err);
    }
  };

  const handleAuthSuccess = (userData: {
    id: string;
    username: string;
    onboarding: any;
    tutorConfig: any;
    modules: any[];
    progress: any;
  }) => {
    setCurrentUser({ id: userData.id, username: userData.username });
    localStorage.setItem('mastery_user_profile', JSON.stringify({ id: userData.id, username: userData.username }));
    
    if (userData.onboarding && userData.onboarding.topic) {
      setOnboarding(userData.onboarding);
    } else {
      setOnboarding({ userName: userData.username, topic: null, level: null, dailyTime: '15 min', goal: null });
    }

    if (userData.tutorConfig && userData.tutorConfig.personality) {
      setTutorConfig(userData.tutorConfig);
    }
    if (userData.modules && userData.modules.length > 0) {
      setModules(userData.modules);
    } else {
      setModules([]);
    }
    if (userData.progress && userData.progress.streakDays !== undefined) {
      setProgress(userData.progress);
    }
  };

  // Load full user profile from database on mount or user change
  useEffect(() => {
    const fetchProfile = async () => {
      if (!currentUser?.id) return;
      try {
        const response = await fetch(`/api/user/profile/${currentUser.id}`);
        if (response.ok) {
          const userData = await response.json();
          
          const localOnboardingStr = localStorage.getItem(ONBOARDING_KEY);
          const localModulesStr = localStorage.getItem(MODULES_KEY);
          const localOnboarding = localOnboardingStr ? JSON.parse(localOnboardingStr) : null;
          const localModules = localModulesStr ? JSON.parse(localModulesStr) : [];

          if (userData.onboarding && userData.onboarding.topic) {
            setOnboarding(userData.onboarding);
          } else if (localOnboarding && localOnboarding.topic) {
            setOnboarding(localOnboarding);
            syncUserData({ onboarding: localOnboarding });
          }

          if (userData.tutorConfig && userData.tutorConfig.personality) {
            setTutorConfig(userData.tutorConfig);
          }

          if (userData.modules && userData.modules.length > 0) {
            setModules(userData.modules);
          } else if (localModules && localModules.length > 0) {
            setModules(localModules);
            syncUserData({ modules: localModules });
          }

          if (userData.progress && userData.progress.streakDays !== undefined) {
            setProgress(userData.progress);
          }
        }
      } catch (err) {
        console.error('Error fetching user profile:', err);
      }
    };

    fetchProfile();
  }, [currentUser?.id]);

  // Write state modifications to localStorage and sync to the database
  useEffect(() => {
    localStorage.setItem(ONBOARDING_KEY, JSON.stringify(onboarding));
    if (currentUser && onboarding.topic) {
      syncUserData({ onboarding });
    }
  }, [onboarding, currentUser]);

  useEffect(() => {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(tutorConfig));
    if (currentUser) {
      syncUserData({ tutorConfig });
    }
  }, [tutorConfig, currentUser]);

  useEffect(() => {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    if (currentUser && progress.streakDays !== undefined) {
      syncUserData({ progress });
    }
  }, [progress, currentUser]);

  useEffect(() => {
    localStorage.setItem(MODULES_KEY, JSON.stringify(modules));
    if (modules && modules.length > 0) {
      const curriculumObj = {
        curriculum_id: modules[0]?.curriculum_id || '',
        title: onboarding.topic || '',
        modules: modules.map((m, idx) => ({
          id: m.id,
          order: m.order || (idx + 1),
          title: m.title,
          summary: m.summary || m.description,
          status: m.status || m.state || 'locked',
          est_minutes: m.est_minutes || 30,
          skills_gained: m.skills_gained || m.skillsGained || []
        }))
      };
      localStorage.setItem('curriculum', JSON.stringify(curriculumObj));
      (window as any).curriculum = curriculumObj;
    }
    if (currentUser && modules.length > 0) {
      syncUserData({ modules });
    }
  }, [modules, currentUser, onboarding.topic]);

  // Handle onboarding completion
  const handleOnboardingComplete = async (data: OnboardingData) => {
    setOnboarding(data);
    setIsRoadmapLoading(true);

    // Tailor the skills titles based on the chosen topic
    const topic = data.topic || 'Programming';
    let defaultSkills = [
      { name: `${topic} Concepts`, score: 92 },
      { name: 'Advanced Principles', score: 74 },
      { name: 'Practical Applications', score: 48, suggestions: '10 min review before your next lesson' },
    ];

    if (topic === 'Programming') {
      defaultSkills = [
        { name: 'HTML Structure', score: 92 },
        { name: 'Attributes', score: 74 },
        { name: 'Forms', score: 48, suggestions: '10 min review before your next lesson' },
      ];
    } else if (topic === 'Mathematics') {
      defaultSkills = [
        { name: 'Whole Arithmetic', score: 95 },
        { name: 'Algebraic Scale', score: 78 },
        { name: 'Geometry Shapes', score: 52, suggestions: '10 min practice before active equations' },
      ];
    } else if (topic === 'Languages') {
      defaultSkills = [
        { name: 'Vocabulary base', score: 90 },
        { name: 'Sentence structures', score: 70 },
        { name: 'Native Listening', score: 45, suggestions: '15 min audio listening session' },
      ];
    }

    setProgress((prev) => ({
      ...prev,
      skills: defaultSkills,
    }));

    try {
      const response = await fetch('/api/course/onboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: data.topic,
          level: data.level,
          dailyTime: data.dailyTime,
          goal: data.goal,
          userId: currentUser?.id,
        }),
      });

      if (!response.ok) {
        let errMsg = 'Failed to submit onboarding request.';
        try {
          const errData = await response.json();
          errMsg = errData.error || errData.message || errMsg;
        } catch (_) {}
        throw new Error(errMsg);
      }

      const { jobId } = await response.json();
      if (!jobId) {
        throw new Error('No job ID was returned from the onboarding server.');
      }

      // Trigger active polling state
      setOnboardingJobStatus({
        jobId,
        status: 'processing',
        progress: 5,
        steps: {
          research: 'pending',
          roadmap: 'pending',
          modules: 'pending',
          objectives: 'pending'
        },
        error: null
      });

      const pollInterval = setInterval(async () => {
        try {
          const statusRes = await fetch(`/api/course/onboard/status/${jobId}`);
          if (!statusRes.ok) {
            let pollErrMsg = 'Polling status failed.';
            try {
              const errData = await statusRes.json();
              pollErrMsg = errData.error || errData.message || pollErrMsg;
            } catch (_) {}
            throw new Error(pollErrMsg);
          }
          
          const jobData = await statusRes.json();

          if (jobData.status === 'completed') {
            clearInterval(pollInterval);
            setModules(jobData.modules);
            setOnboardingJobStatus(null);
            setIsRoadmapLoading(false);
            setActiveTab('home');
          } else if (jobData.status === 'failed') {
            clearInterval(pollInterval);
            setOnboardingJobStatus({
              jobId,
              status: 'failed',
              progress: jobData.progress || 100,
              steps: jobData.steps || {
                research: 'completed',
                roadmap: 'completed',
                modules: 'completed',
                objectives: 'completed'
              },
              error: jobData.error || 'Generative AI pipeline failed.'
            });
            setIsRoadmapLoading(false);
          } else {
            setOnboardingJobStatus({
              jobId,
              status: 'processing',
              progress: jobData.progress || 10,
              steps: jobData.steps || {
                research: 'pending',
                roadmap: 'pending',
                modules: 'pending',
                objectives: 'pending'
              },
              error: null
            });
          }
        } catch (pollErr: any) {
          console.error('Polling error:', pollErr);
          clearInterval(pollInterval);
          setOnboardingJobStatus({
            jobId,
            status: 'failed',
            progress: 100,
            steps: {
              research: 'completed',
              roadmap: 'completed',
              modules: 'completed',
              objectives: 'completed'
            },
            error: pollErr?.message || 'Connection lost during syllabus generation.'
          });
          setIsRoadmapLoading(false);
        }
      }, 1500);

    } catch (err: any) {
      console.error('Failed to start syllabus generation:', err);
      setOnboardingJobStatus({
        jobId: 'error_job',
        status: 'failed',
        progress: 100,
        steps: {
          research: 'completed',
          roadmap: 'completed',
          modules: 'completed',
          objectives: 'completed'
        },
        error: err?.message || 'Failed to connect to the onboarding server.'
      });
      setIsRoadmapLoading(false);
    }
  };

  // Sign out / Reset State handler
  const handleSignOut = () => {
    localStorage.removeItem('mastery_user_profile');
    localStorage.removeItem(ONBOARDING_KEY);
    localStorage.removeItem(CONFIG_KEY);
    localStorage.removeItem(PROGRESS_KEY);
    localStorage.removeItem(MODULES_KEY);
    setCurrentUser(null);
    setOnboarding({ userName: '', topic: null, level: null, dailyTime: '15 min', goal: null });
    setModules([]);
    setProgress({
      masteryScore: 78,
      retentionScore: 91,
      consistencyScore: 85,
      streakDays: 6,
      totalHours: 4.5,
      lessonsCompleted: 12,
      skills: [
        { name: 'HTML Structure', score: 92 },
        { name: 'Attributes', score: 74 },
        { name: 'Forms', score: 48, suggestions: '10 min review before your next lesson' },
      ],
      heatmap: Array.from({ length: 28 }).map(() => Math.floor(Math.random() * 5)),
    });
    setTutorConfig({
      personality: 'friendly',
      speed: 'balanced',
      voice: 'Warm — Female (US)',
      voiceFirstMode: true,
      dailyReminders: true,
      dailyReminderTime: '7:30 PM',
      theme: 'light',
    });
    setOnboardingJobStatus(null);
    setActiveTab('home');
  };

  // Switch tabs
  const handleTabClick = (tab: typeof activeTab) => {
    setActiveTab(tab);
  };

  const updateProgress = (updates: Partial<ProgressState>) => {
    setProgress((prev) => ({ ...prev, ...updates }));
  };

  const updateTutorConfig = (updates: Partial<TutorConfig>) => {
    setTutorConfig((prev) => ({ ...prev, ...updates }));
  };

  // Determine whether to display the onboarding screen first
  const showOnboarding = !onboarding.topic || !onboarding.level || modules.length === 0;

  if (!currentUser) {
    return <AuthScreen onAuthSuccess={handleAuthSuccess} />;
  }

  return (
    <div className="h-screen w-full bg-[#F7F6F2] flex flex-col font-body select-none overflow-hidden">
      {/* Dynamic Display Render */}
      <div className="flex-1 overflow-hidden relative">
          {onboardingJobStatus ? (
            <div className="h-full flex flex-col justify-between p-6 bg-[#F7F6F2] overflow-y-auto">
              <div>
                <div className="flex justify-end">
                  <button
                    onClick={handleSignOut}
                    className="text-[10px] font-bold text-[#C24A4A] bg-white border border-gray-100 px-2.5 py-1.5 rounded-lg hover:bg-red-50/50 cursor-pointer active:scale-95 transition-all shadow-sm"
                  >
                    Abort &amp; Sign Out
                  </button>
                </div>
                <div className="text-center mt-2">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-tr from-[#4A3F9E] via-[#7C5CFC] to-[#C9BBFF] relative shadow-lg mx-auto flex items-center justify-center text-2.5xl text-white font-extrabold animate-pulse">
                    ✦
                  </div>
                  <h2 className="font-display font-bold text-[20px] text-[#232838] mt-4 leading-tight">Creating Classroom</h2>
                  <p className="text-xs text-[#6E7280] mt-1">Nova is engineering your syllabus...</p>
                </div>

                {/* Global Progress Bar */}
                <div className="mt-6 bg-gray-200 h-2 rounded-full overflow-hidden relative">
                  <div 
                    className="h-full bg-gradient-to-r from-[#263C7D] via-[#7C5CFC] to-[#4CAF7D] rounded-full transition-all duration-500" 
                    style={{ width: `${onboardingJobStatus.progress}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] font-bold text-[#6E7280] mt-1.5 px-0.5">
                  <span>START</span>
                  <span>{onboardingJobStatus.progress}% GENERATED</span>
                  <span>READY</span>
                </div>

                {/* List of pipeline steps */}
                <div className="mt-8 space-y-3.5">
                  {[
                    { key: 'research', label: 'Researching Topic Curricula', icon: '🔍', desc: `Best practices for ${onboarding.topic}` },
                    { key: 'roadmap', label: 'Building Personal Roadmap', icon: '🛣️', desc: `Calibrating for ${onboarding.level} level` },
                    { key: 'modules', label: 'Structuring Course Modules', icon: '🧩', desc: `Formatting ${onboarding.dailyTime}/day blocks` },
                    { key: 'objectives', label: 'Defining SMART Objectives', icon: '🎯', desc: 'Detailing criteria & assessments' }
                  ].map((step) => {
                    const status = onboardingJobStatus.steps[step.key as keyof typeof onboardingJobStatus.steps];
                    const isRunning = status === 'running';
                    const isCompleted = status === 'completed';

                    return (
                      <div 
                        key={step.key} 
                        className={`flex items-start gap-3.5 p-3.5 rounded-2xl border transition-all ${
                          isRunning 
                            ? 'bg-[#F4F1FF] border-[#7C5CFC] shadow-sm scale-[1.01]' 
                            : isCompleted 
                            ? 'bg-[#EEF8F1] border-[#4CAF7D]/35' 
                            : 'bg-white border-gray-100 opacity-60'
                        }`}
                      >
                        <div className="text-xl flex-shrink-0">{step.icon}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[13px] text-[#232838] truncate">{step.label}</span>
                            {isRunning && (
                              <span className="w-3.5 h-3.5 border-2 border-[#7C5CFC]/35 border-t-[#7C5CFC] rounded-full animate-spin" />
                            )}
                            {isCompleted && (
                              <span className="text-xs text-[#4CAF7D] font-extrabold">✓</span>
                            )}
                          </div>
                          <p className="text-[10.5px] text-[#6E7280] mt-0.5 leading-tight">{step.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Terminal Logs or Error States */}
              <div className="mt-6 bg-gray-900 text-[#4CAF7D] font-mono text-[10.5px] p-4 rounded-2xl min-h-32 overflow-y-auto shadow-inner">
                {onboardingJobStatus.status === 'failed' ? (
                  <div className="text-white h-full flex flex-col justify-between">
                    <div>
                      <div className="text-red-400 font-bold flex items-center gap-1">
                        <span>⚠️</span> Curriculum Construction Interrupted
                      </div>
                      <p className="text-gray-300 text-[10px] leading-relaxed mt-1">
                        Nova encountered a temporary AI API limit:
                      </p>
                      <div className="text-[9px] bg-black/40 p-2 rounded-xl text-red-300 font-mono leading-tight mt-1 max-h-16 overflow-y-auto">
                        {onboardingJobStatus.error}
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <button 
                        onClick={() => handleOnboardingComplete(onboarding)} 
                        className="flex-1 py-2 bg-gradient-to-r from-[#263C7D] to-[#7C5CFC] text-white rounded-xl text-[10.5px] font-bold shadow-md hover:opacity-95 cursor-pointer active:scale-95 transition-all text-center"
                      >
                        Retry (Offline Fallback) ✦
                      </button>
                      <button 
                        onClick={() => setOnboardingJobStatus(null)} 
                        className="px-3 py-2 bg-gray-800 text-gray-200 border border-gray-700 rounded-xl text-[10.5px] font-bold hover:bg-gray-700 cursor-pointer active:scale-95 transition-all text-center"
                      >
                        Adjust
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-0.5">
                    <div>&gt; Initializing Curriculum Agent...</div>
                    {onboardingJobStatus.steps.research === 'running' && <div className="animate-pulse">&gt; Grounding with Google Search reference...</div>}
                    {onboardingJobStatus.steps.research === 'completed' && <div>&gt; Industry syllabi analyzed successfully.</div>}
                    {onboardingJobStatus.steps.roadmap === 'running' && <div className="animate-pulse">&gt; Structuring weeks & lessons index...</div>}
                    {onboardingJobStatus.steps.roadmap === 'completed' && <div>&gt; Mastery roadmap completed.</div>}
                    {onboardingJobStatus.steps.modules === 'running' && <div className="animate-pulse">&gt; Clustering into cohesive module units...</div>}
                    {onboardingJobStatus.steps.modules === 'completed' && <div>&gt; Created 5-8 lesson segments.</div>}
                    {onboardingJobStatus.steps.objectives === 'running' && <div className="animate-pulse">&gt; Engineering parallel SMART criteria...</div>}
                    {onboardingJobStatus.status === 'completed' && <div className="text-white">&gt; Perfect! Loading your workspace...</div>}
                  </div>
                )}
              </div>
            </div>
          ) : showOnboarding ? (
            <Onboarding onComplete={handleOnboardingComplete} initialData={onboarding} onSignOut={handleSignOut} />
          ) : (
            <>
              {activeTab === 'home' && (
                <HomeDashboard
                  onboarding={onboarding}
                  progress={progress}
                  onNavigateToClassroom={() => setActiveTab('classroom')}
                  onNavigateToRoadmap={() => setActiveTab('roadmap')}
                />
              )}

              {activeTab === 'roadmap' && (
                <CourseRoadmap
                  onboarding={onboarding}
                  modules={modules}
                  isLoading={isRoadmapLoading}
                  onStartLesson={(modId) => {
                    setActiveTab('classroom');
                  }}
                  onNavigateBack={() => setActiveTab('home')}
                />
              )}

              {activeTab === 'classroom' && (
                <AIClassroom
                  onboarding={onboarding}
                  tutorConfig={tutorConfig}
                  progress={progress}
                  onUpdateProgress={updateProgress}
                  onNavigateBack={() => setActiveTab('home')}
                />
              )}

              {activeTab === 'progress' && (
                <ProgressDashboard
                  onboarding={onboarding}
                  progress={progress}
                  onNavigateToClassroom={() => setActiveTab('classroom')}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileSettings
                  onboarding={onboarding}
                  tutorConfig={tutorConfig}
                  onUpdateConfig={updateTutorConfig}
                  onSignOut={handleSignOut}
                />
              )}
            </>
          )}
        </div>

        {/* Global Bottom Tab Bar Navigation (Hidden in Onboarding) */}
        {!showOnboarding && (
          <div className="h-[78px] bg-white border-t border-gray-100 flex items-center justify-around pb-4 pt-1 flex-shrink-0 z-30 shadow-[0_-6px_20px_rgba(0,0,0,0.06)]">
            <button
              onClick={() => handleTabClick('home')}
              className={`flex flex-col items-center gap-0.5 text-[9.5px] font-bold cursor-pointer transition-colors ${
                activeTab === 'home' ? 'text-[#263C7D]' : 'text-[#6E7280]'
              }`}
            >
              <span className="text-[18px]">🏠</span>
              <span>Home</span>
            </button>

            <button
              onClick={() => handleTabClick('roadmap')}
              className={`flex flex-col items-center gap-0.5 text-[9.5px] font-bold cursor-pointer transition-colors ${
                activeTab === 'roadmap' ? 'text-[#263C7D]' : 'text-[#6E7280]'
              }`}
            >
              <span className="text-[18px]">📚</span>
              <span>Learn</span>
            </button>

            {/* Prominent Floating Classroom Action Button */}
            <button
              onClick={() => handleTabClick('classroom')}
              className="relative flex flex-col items-center text-[9.5px] font-bold cursor-pointer hover:scale-105 active:scale-95 transition-transform"
            >
              <div className="w-[46px] h-[46px] rounded-full bg-gradient-to-br from-[#263C7D] to-[#7C5CFC] text-white flex items-center justify-center text-xl mt-[-26px] shadow-lg shadow-[#7C5CFC]/25 font-extrabold border-2 border-white">
                ✦
              </div>
              <span className={`mt-1.5 ${activeTab === 'classroom' ? 'text-[#263C7D]' : 'text-[#6E7280]'}`}>
                Classroom
              </span>
            </button>

            <button
              onClick={() => handleTabClick('progress')}
              className={`flex flex-col items-center gap-0.5 text-[9.5px] font-bold cursor-pointer transition-colors ${
                activeTab === 'progress' ? 'text-[#263C7D]' : 'text-[#6E7280]'
              }`}
            >
              <span className="text-[18px]">📈</span>
              <span>Progress</span>
            </button>

            <button
              onClick={() => handleTabClick('profile')}
              className={`flex flex-col items-center gap-0.5 text-[9.5px] font-bold cursor-pointer transition-colors ${
                activeTab === 'profile' ? 'text-[#263C7D]' : 'text-[#6E7280]'
              }`}
            >
              <span className="text-[18px]">👤</span>
              <span>Profile</span>
            </button>
          </div>
        )}
    </div>
  );
}
