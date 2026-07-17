import React from 'react';
import { OnboardingData, ProgressState } from '../types';

interface HomeDashboardProps {
  onboarding: OnboardingData;
  progress: ProgressState;
  onNavigateToClassroom: () => void;
  onNavigateToRoadmap: () => void;
}

export default function HomeDashboard({
  onboarding,
  progress,
  onNavigateToClassroom,
  onNavigateToRoadmap,
}: HomeDashboardProps) {
  const currentHour = new Date().getHours();
  let greetingText = 'GOOD DAY';
  if (currentHour < 12) greetingText = 'GOOD MORNING';
  else if (currentHour < 18) greetingText = 'GOOD AFTERNOON';
  else greetingText = 'GOOD EVENING';

  const name = onboarding.userName || 'Alex';
  const topic = onboarding.topic || 'Programming';

  return (
    <div id="homeScreen" className="h-full flex flex-col bg-[#F7F6F2] overflow-hidden">
      {/* Fixed Sticky Header */}
      <div className="px-5 pt-6 pb-3 flex-shrink-0 bg-[#F7F6F2] z-10 flex items-center justify-between border-b border-gray-100/50">
        <div>
          <div className="text-[10px] text-[#6E7280] font-extrabold tracking-wider">{greetingText}</div>
          <h1 className="font-display font-bold text-xl text-[#232838] mt-0.5">Hey {name} 👋</h1>
          <p className="text-[11.5px] text-[#6E7280]">Ready to continue mastering {topic}?</p>
        </div>
        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#4A3F9E] via-[#7C5CFC] to-[#C9BBFF] relative shadow-lg flex-shrink-0 animate-bounce">
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <div className="flex gap-1.5">
              <div className="w-1 h-1 bg-[#232838] rounded-full" />
              <div className="w-1 h-1 bg-[#232838] rounded-full" />
            </div>
            <div className="w-2.5 h-1 border-b-2 border-[#232838] rounded-b-full" />
          </div>
        </div>
      </div>

      {/* Scrollable Body Content */}
      <div className="flex-1 overflow-y-auto px-5 pb-24 pt-2 space-y-4">
        {/* Hero Card */}
        <div className="bg-gradient-to-br from-[#263C7D] via-[#4A3F9E] to-[#7C5CFC] rounded-2xl p-4.5 shadow-xl text-white relative overflow-hidden">
          <div className="text-[9.5px] font-bold uppercase tracking-wider text-white/80">Continue Learning</div>
          <h2 className="font-display font-bold text-[16.5px] mt-0.5">
            {topic} Elements — Lesson 3 of 20
          </h2>
          <div className="flex gap-4 mt-3">
            <div>
              <span className="block text-[9.5px] text-white/70">Progress</span>
              <strong className="font-display font-bold text-xs">{progress.masteryScore}%</strong>
            </div>
            <div className="w-px bg-white/20 h-6 self-center" />
            <div>
              <span className="block text-[9.5px] text-white/70">Est. time left</span>
              <strong className="font-display font-bold text-xs">8 min</strong>
            </div>
            <div className="w-px bg-white/20 h-6 self-center" />
            <div>
              <span className="block text-[9.5px] text-white/70">Streak</span>
              <strong className="font-display font-bold text-xs">🔥 {progress.streakDays} days</strong>
            </div>
          </div>
          <div className="mt-3.5 h-1.5 bg-white/20 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full" style={{ width: '62%' }} />
          </div>
          <button
            id="continueLessonBtn"
            onClick={onNavigateToClassroom}
            className="mt-3.5 w-full py-2.5 rounded-xl bg-white text-[#263C7D] font-bold text-xs cursor-pointer hover:bg-gray-100 active:scale-95 transition-all shadow-md"
          >
            Continue Lesson
          </button>
        </div>

        {/* Today's Journey */}
        <div>
          <h3 className="font-display font-bold text-sm text-[#232838] mb-2">Today's Learning Journey</h3>
          <div className="bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center justify-between">
            <div className="flex flex-col items-center gap-1 flex-1">
              <div className="w-7 h-7 rounded-full bg-[#4CAF7D] text-white flex items-center justify-center font-bold text-[11px] shadow-sm">
                ✓
              </div>
              <span className="text-[9.5px] text-[#6E7280] font-bold">Lesson</span>
            </div>
            <div className="h-[2px] flex-1 bg-[#4CAF7D] mb-3.5 mx-[-6px]" />
            <div className="flex flex-col items-center gap-1 flex-1">
              <button
                onClick={onNavigateToClassroom}
                className="w-7 h-7 rounded-full bg-[#263C7D] text-white flex items-center justify-center font-bold text-[11px] ring-4 ring-[#263C7D]/15 shadow-sm hover:scale-105 active:scale-95 transition-transform"
              >
                2
              </button>
              <span className="text-[9.5px] text-[#263C7D] font-bold">Practice</span>
            </div>
            <div className="h-[2px] flex-1 bg-gray-200 mb-3.5 mx-[-6px]" />
            <div className="flex flex-col items-center gap-1 flex-1">
              <div className="w-7 h-7 rounded-full bg-gray-200 text-[#6E7280] flex items-center justify-center font-bold text-[11px]">
                3
              </div>
              <span className="text-[9.5px] text-[#6E7280] font-semibold">Review</span>
            </div>
          </div>
        </div>

        {/* Your Stats */}
        <div>
          <h3 className="font-display font-bold text-sm text-[#232838] mb-2">Your Stats</h3>
          <div className="flex gap-3">
            <div className="flex-1 bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex flex-col items-center justify-center">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center shadow-inner"
                style={{
                  background: `conic-gradient(#7C5CFC 0% ${progress.masteryScore}%, #ECEAE4 ${progress.masteryScore}% 100%)`,
                }}
              >
                <div className="w-12 h-12 rounded-full bg-white flex flex-col items-center justify-center">
                  <strong className="font-display font-bold text-sm text-[#263C7D] leading-none">
                    {progress.masteryScore}
                  </strong>
                  <span className="text-[7.5px] text-[#6E7280] font-bold uppercase mt-0.5 tracking-tight">Mastery</span>
                </div>
              </div>
              <span className="text-[10px] text-[#6E7280] font-bold mt-2">Mastery Score</span>
            </div>
            <div className="flex-[1.3] flex flex-col gap-2">
              <div className="bg-white rounded-xl p-2.5 shadow-sm border border-gray-100 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#FBF0E4] flex items-center justify-center text-sm">🔥</div>
                <div>
                  <div className="font-display font-bold text-xs text-[#232838] leading-none">
                    {progress.streakDays} days
                  </div>
                  <div className="text-[9px] text-[#6E7280] font-semibold mt-0.5">Learning streak</div>
                </div>
              </div>
              <div className="bg-white rounded-xl p-2.5 shadow-sm border border-gray-100 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#EEF1FB] flex items-center justify-center text-sm">⏱</div>
                <div>
                  <div className="font-display font-bold text-xs text-[#232838] leading-none">
                    {progress.totalHours} hrs
                  </div>
                  <div className="text-[9px] text-[#6E7280] font-semibold mt-0.5">Time learned</div>
                </div>
              </div>
              <div className="bg-white rounded-xl p-2.5 shadow-sm border border-gray-100 flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#EEF8F1] flex items-center justify-center text-sm">✅</div>
                <div>
                  <div className="font-display font-bold text-xs text-[#232838] leading-none">
                    {progress.lessonsCompleted} Completed
                  </div>
                  <div className="text-[9px] text-[#6E7280] font-semibold mt-0.5">Lessons complete</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Suggested Next */}
        <div>
          <h3 className="font-display font-bold text-sm text-[#232838] mb-2">Suggested Next</h3>
          <button
            onClick={onNavigateToRoadmap}
            className="w-full text-left bg-white rounded-xl p-3 shadow-sm border border-gray-100 flex items-center gap-3 cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all"
          >
            <div className="w-9 h-9 rounded-lg bg-[#FBF0E4] flex items-center justify-center text-base flex-shrink-0">
              🔁
            </div>
            <div>
              <h4 className="font-bold text-[12.5px] text-[#232838]">Review yesterday's lesson</h4>
              <p className="text-[10.5px] text-[#6E7280] mt-0.5">5 min · Reinforces HTML Attributes</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
