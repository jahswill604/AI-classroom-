import React from 'react';
import { OnboardingData, ProgressState } from '../types';

interface ProgressDashboardProps {
  onboarding: OnboardingData;
  progress: ProgressState;
  onNavigateToClassroom: () => void;
}

export default function ProgressDashboard({
  onboarding,
  progress,
  onNavigateToClassroom,
}: ProgressDashboardProps) {
  const name = onboarding.userName || 'Alex';

  // Heatmap rendering helpers
  const heatmapLevels = ['#ECEAE4', '#D9E8DF', '#9FD3B4', '#4CAF7D', '#2F8B5C'];

  return (
    <div id="progressScreen" className="h-full flex flex-col bg-[#F7F6F2] overflow-hidden">
      {/* Fixed Sticky Header */}
      <div className="px-5 pt-6 pb-3 flex-shrink-0 bg-[#F7F6F2] z-10 border-b border-gray-100/50">
        <h1 className="font-display font-bold text-xl text-[#232838] tracking-tight">Your Progress</h1>
        <p className="text-[11.5px] text-[#6E7280]">Look how far you've come, {name}.</p>
      </div>

      {/* Scrollable Content Body */}
      <div className="flex-1 overflow-y-auto px-5 pb-24 pt-2 space-y-4">
        {/* Mastery Gauge Card */}
        <div className="bg-gradient-to-br from-[#263C7D] via-[#4A3F9E] to-[#7C5CFC] rounded-2xl p-5 text-center shadow-xl shadow-[#7C5CFC]/15 text-white">
          <div
            className="w-24 h-24 rounded-full mx-auto flex items-center justify-center"
            style={{
              background: `conic-gradient(white 0% ${progress.masteryScore}%, rgba(255,255,255,0.25) ${progress.masteryScore}% 100%)`,
            }}
          >
            <div className="w-[78px] h-[78px] rounded-full bg-[#263C7D] flex flex-col items-center justify-center shadow-inner">
              <strong className="font-display font-bold text-2xl leading-none">{progress.masteryScore}</strong>
              <span className="text-[8px] text-white/70 font-extrabold uppercase mt-0.5 tracking-wider">Mastery Score</span>
            </div>
          </div>
          <div className="mt-3 font-bold text-xs">Up 6 points this week 📈</div>
          <p className="text-[10.5px] text-white/80 mt-0.5">
            Keep going — you're in the top 20% of learners on {onboarding.topic || 'HTML Fundamentals'}.
          </p>
        </div>

        {/* Retention and Consistency mini stats */}
        <div className="flex gap-3">
          <div className="flex-1 bg-white rounded-xl p-3 shadow-sm border border-gray-100">
            <div className="text-base">🔁</div>
            <div className="font-display font-bold text-sm text-[#232838] mt-1.5 leading-none">
              {progress.retentionScore}%
            </div>
            <div className="text-[9px] text-[#6E7280] font-bold mt-0.5">Retention score</div>
            <div className="h-1 bg-gray-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#4CAF7D] rounded-full animate-pulse" style={{ width: `${progress.retentionScore}%` }} />
            </div>
          </div>
          <div className="flex-1 bg-white rounded-xl p-3 shadow-sm border border-gray-100">
            <div className="text-base">📅</div>
            <div className="font-display font-bold text-sm text-[#232838] mt-1.5 leading-none">
              {progress.consistencyScore}%
            </div>
            <div className="text-[9px] text-[#6E7280] font-bold mt-0.5">Consistency</div>
            <div className="h-1 bg-gray-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#7C5CFC] rounded-full animate-pulse" style={{ width: `${progress.consistencyScore}%` }} />
            </div>
          </div>
        </div>

        {/* Strengths and Focus Areas */}
        <div>
          <h3 className="font-display font-bold text-sm text-[#232838] mb-2">Strength & Focus Areas</h3>
          <div className="space-y-2">
            {progress.skills.map((s, idx) => {
              let scoreColor = 'text-[#4CAF7D]';
              let fillColor = 'bg-[#4CAF7D]';

              if (s.score < 55) {
                scoreColor = 'text-[#F0A868]';
                fillColor = 'bg-[#F0A868]';
              } else if (s.score < 75) {
                scoreColor = 'text-[#263C7D]';
                fillColor = 'bg-[#263C7D]';
              }

              return (
                <div key={idx} className="bg-white rounded-xl p-3 shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className="font-bold text-xs text-[#232838]">{s.name}</span>
                    <span className={`text-[10px] font-extrabold ${scoreColor}`}>{s.score}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full ${fillColor}`} style={{ width: `${s.score}%` }} />
                  </div>
                  {s.suggestions && (
                    <div className="mt-2 pt-1.5 border-t border-gray-50 flex items-center justify-between">
                      <span className="text-[9.5px] text-[#6E7280] font-semibold">Nova suggests: {s.suggestions}</span>
                      <button
                        onClick={onNavigateToClassroom}
                        className="text-[9.5px] font-extrabold text-[#7C5CFC] hover:underline cursor-pointer"
                      >
                        Review Now
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Achievements and Badges */}
        <div>
          <h3 className="font-display font-bold text-sm text-[#232838] mb-2">Achievements</h3>
          <div className="flex gap-2.5 overflow-x-auto pb-1.5 scrollbar-none">
            <div className="flex-shrink-0 w-16 text-center">
              <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-gray-100 flex items-center justify-center text-lg mx-auto">
                🔥
              </div>
              <div className="text-[9px] text-[#6E7280] font-bold mt-1 leading-tight">{progress.streakDays}-Day Streak</div>
            </div>
            <div className="flex-shrink-0 w-16 text-center">
              <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-gray-100 flex items-center justify-center text-lg mx-auto">
                🎯
              </div>
              <div className="text-[9px] text-[#6E7280] font-bold mt-1 leading-tight">First Perfect</div>
            </div>
            <div className="flex-shrink-0 w-16 text-center">
              <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-gray-100 flex items-center justify-center text-lg mx-auto">
                🧩
              </div>
              <div className="text-[9px] text-[#6E7280] font-bold mt-1 leading-tight">Complete</div>
            </div>
            <div className="flex-shrink-0 w-16 text-center opacity-40">
              <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-gray-100 flex items-center justify-center text-lg mx-auto">
                🏆
              </div>
              <div className="text-[9px] text-[#6E7280] font-bold mt-1 leading-tight">30-Day</div>
            </div>
          </div>
        </div>

        {/* Learning Consistency Heatmap */}
        <div>
          <h3 className="font-display font-bold text-sm text-[#232838] mb-2">Learning Consistency</h3>
          <div className="bg-white rounded-xl p-3.5 shadow-sm border border-gray-100">
            <div className="grid grid-cols-7 gap-2">
              {progress.heatmap.map((val, idx) => (
                <div
                  key={idx}
                  className="aspect-square rounded-sm transition-colors"
                  style={{ backgroundColor: heatmapLevels[val] }}
                  title={`Day ${idx + 1}: Activity Level ${val}`}
                />
              ))}
            </div>
            <div className="flex justify-between items-center text-[9px] text-[#6E7280] mt-3 font-bold">
              <span>Less active</span>
              <div className="flex gap-0.5">
                {heatmapLevels.map((lvl, i) => (
                  <div key={i} className="w-2 h-2 rounded-sm" style={{ backgroundColor: lvl }} />
                ))}
              </div>
              <span>More active</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
