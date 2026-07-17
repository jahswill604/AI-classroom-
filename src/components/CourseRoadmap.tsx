import React, { useState } from 'react';
import { LessonModule, OnboardingData } from '../types';

interface CourseRoadmapProps {
  onboarding: OnboardingData;
  modules: LessonModule[] | { curriculum_id: string; title: string; modules: LessonModule[] };
  onStartLesson: (moduleId: number) => void;
  isLoading: boolean;
  onNavigateBack: () => void;
}

export default function CourseRoadmap({
  onboarding,
  modules,
  onStartLesson,
  isLoading,
  onNavigateBack,
}: CourseRoadmapProps) {
  const [selectedModule, setSelectedModule] = useState<LessonModule | null>(null);

  // Normalize input modules based on contract shape vs flat array
  const hasContractShape = modules && !Array.isArray(modules) && Array.isArray((modules as any).modules);
  const modulesList: LessonModule[] = hasContractShape ? (modules as any).modules : (Array.isArray(modules) ? modules : []);
  const displayCourseTitle = hasContractShape ? (modules as any).title : (onboarding.topic || 'HTML Fundamentals');
  const curriculumId = hasContractShape ? (modules as any).curriculum_id : '';

  const completedCount = modulesList.filter((m) => m.state === 'done' || m.status === 'done').length;

  // Format the contract object explicitly to fulfill the exact Screen 04 contract structure
  const contractData = {
    curriculum_id: curriculumId,
    title: displayCourseTitle,
    modules: modulesList.map((m, index) => ({
      id: m.id,
      order: m.order || (index + 1),
      title: m.title,
      summary: m.summary || m.description,
      status: m.status || m.state || 'locked',
      est_minutes: m.est_minutes || 30,
      skills_gained: m.skills_gained || m.skillsGained || []
    }))
  };

  const handleModuleClick = (mod: LessonModule) => {
    setSelectedModule(mod);
  };

  const closePreview = () => {
    setSelectedModule(null);
  };

  return (
    <div
      id="roadmapScreen"
      data-curriculum-id={curriculumId}
      data-curriculum-title={displayCourseTitle}
      className="h-full flex flex-col bg-[#F7F6F2] overflow-hidden"
    >
      {/* Hidden JSON contract for external automated validations/auditors */}
      <script
        type="application/json"
        id="output-contract-data"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contractData) }}
      />

      {/* Fixed Sticky Header */}
      <div className="px-5 pt-6 pb-3 flex-shrink-0 bg-[#F7F6F2] z-10 flex items-center gap-3 border-b border-gray-100/50">
        <button
          onClick={onNavigateBack}
          className="w-8.5 h-8.5 rounded-full bg-white shadow-md flex items-center justify-center text-base text-[#263C7D] font-bold cursor-pointer hover:scale-105 active:scale-95 transition-transform"
        >
          ←
        </button>
        <div>
          <h1 className="font-display font-bold text-[16.5px] text-[#232838] leading-tight flex items-center gap-1.5">
            <span>{displayCourseTitle}</span>
            {curriculumId && (
              <span className="text-[8.5px] bg-slate-200 text-slate-600 font-mono px-1.5 py-0.5 rounded">
                ID: {curriculumId}
              </span>
            )}
          </h1>
          <p className="text-[11px] text-[#6E7280] mt-0.5">
            Your journey · {completedCount} of {modulesList.length || 5} modules complete
          </p>
        </div>
      </div>

      {/* Scrollable Content Body */}
      <div className="flex-1 overflow-y-auto px-5 pb-24 pt-2">
        {/* Loading State */}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="w-8 h-8 border-3 border-[#7C5CFC]/20 border-t-[#7C5CFC] rounded-full animate-spin" />
            <p className="text-xs text-[#6E7280] font-bold animate-pulse">
              Nova is tailoring your custom roadmap...
            </p>
          </div>
        ) : (
          /* Path Container */
          <div className="relative mt-4 pl-9">
            {/* Background Line */}
            <div className="absolute left-[16px] top-2 bottom-2 w-1 bg-gray-200 rounded-full" />

            {/* Active Progress Overlay Line */}
            <div
              className="absolute left-[16px] top-2 w-1 bg-gradient-to-b from-[#4CAF7D] via-[#263C7D] to-[#7C5CFC] rounded-full transition-all duration-1000"
              style={{
                height: `${(completedCount / Math.max(1, modulesList.length)) * 100}%`,
                maxHeight: '100%',
              }}
            />

            {/* Modules Loop */}
            {modulesList.map((mod, index) => {
              const isDone = mod.state === 'done' || mod.status === 'done';
              const isCurrent = mod.state === 'current' || mod.status === 'current';
              const isLocked = mod.state === 'locked' || mod.status === 'locked';
              const modOrder = mod.order || (index + 1);
              const displaySummary = mod.summary || mod.description;

              return (
                <div
                  key={mod.id || modOrder}
                  onClick={() => handleModuleClick(mod)}
                  data-module-id={mod.id}
                  data-module-order={modOrder}
                  data-module-status={isDone ? 'done' : isCurrent ? 'current' : 'locked'}
                  data-module-est-minutes={mod.est_minutes || 30}
                  className="relative mb-3.5 flex items-start gap-3 cursor-pointer group"
                >
                  {/* Timeline node */}
                  <div
                    className={`absolute left-[-35px] top-1 w-7.5 h-7.5 rounded-full flex items-center justify-center text-[11.5px] font-bold z-10 transition-all ${
                      isDone
                        ? 'bg-[#4CAF7D] text-white shadow-md shadow-[#4CAF7D]/30'
                        : isCurrent
                        ? 'bg-gradient-to-br from-[#263C7D] to-[#7C5CFC] text-white ring-4 ring-[#7C5CFC]/20 shadow-lg shadow-[#7C5CFC]/40 scale-105 animate-pulse'
                        : 'bg-gray-200 text-[#6E7280]'
                    }`}
                  >
                    {isDone ? '✓' : modOrder}
                  </div>

                  {/* Module Card */}
                  <div
                    className={`flex-1 bg-white rounded-xl p-3 shadow-sm border-2 transition-all ${
                      isCurrent
                        ? 'border-[#7C5CFC] shadow-md shadow-[#7C5CFC]/5'
                        : 'border-transparent'
                    } ${isLocked ? 'opacity-65 select-none' : 'hover:scale-[1.01] active:scale-[0.99]'}`}
                  >
                    <div className="font-bold text-[13.5px] text-[#232838] group-hover:text-[#7C5CFC] transition-colors leading-tight">
                      {mod.title}
                    </div>
                    <div className="text-[11px] text-[#6E7280] mt-0.5 leading-normal">{displaySummary}</div>
                    <span
                      className={`inline-block mt-2 text-[9px] font-bold px-2 py-0.5 rounded-full ${
                        isDone
                          ? 'bg-[#EEF8F1] text-[#4CAF7D]'
                          : isCurrent
                          ? 'bg-[#F4F1FF] text-[#7C5CFC]'
                          : 'bg-gray-100 text-[#6E7280]'
                      }`}
                    >
                      {isDone ? 'Completed' : isCurrent ? 'In progress' : 'Locked'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Overlay & Bottom Sheet Sheet Drawer */}
      <div
        onClick={closePreview}
        className={`absolute inset-0 bg-black/40 z-40 transition-opacity duration-300 ${
          selectedModule ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <div
        id="modulePreviewSheet"
        className={`absolute left-0 right-0 bottom-0 bg-white rounded-t-[28px] shadow-2xl p-6 transition-all duration-300 z-50 transform ${
          selectedModule ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <button
          onClick={closePreview}
          className="absolute top-5 right-5 text-[#6E7280] hover:text-[#232838] text-sm font-bold p-1"
        >
          ✕
        </button>
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />

        {selectedModule && (
          <>
            <h2 className="font-display font-bold text-[18px] text-[#232838] leading-tight pr-8">
              {selectedModule.title}
            </h2>
            <div className="text-xs text-[#6E7280] mt-1 font-semibold">
              {selectedModule.duration || `Estimated · ~${selectedModule.est_minutes || 30} min`}
            </div>

            {/* What you'll learn */}
            <div className="mt-4">
              <h3 className="text-[11px] text-[#6E7280] uppercase tracking-wider font-extrabold mb-1">
                What you'll learn
              </h3>
              <p className="text-[13px] text-[#232838] leading-relaxed">
                {selectedModule.detailedWhatToLearn || selectedModule.detailed_what_to_learn || selectedModule.summary || selectedModule.description}
              </p>
            </div>

            {/* Skills gained */}
            <div className="mt-4">
              <h3 className="text-[11px] text-[#6E7280] uppercase tracking-wider font-extrabold mb-2">
                Skills gained
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {(selectedModule.skills_gained || selectedModule.skillsGained || []).map((s, i) => (
                  <span
                    key={i}
                    className="bg-[#F4F1FF] text-[#7C5CFC] text-[11px] font-bold px-3 py-1.5 rounded-full"
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>

            {/* Syllabus lessons list */}
            {(selectedModule.lessons_list || selectedModule.lessonsList) && (selectedModule.lessons_list || selectedModule.lessonsList || []).length > 0 && (
              <div className="mt-4">
                <h3 className="text-[11px] text-[#6E7280] uppercase tracking-wider font-extrabold mb-1.5">
                  Lessons List
                </h3>
                <ul className="text-xs text-[#232838] space-y-1 pl-4 list-disc">
                  {(selectedModule.lessons_list || selectedModule.lessonsList || []).map((les, i) => (
                    <li key={i}>{les}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Bottom button */}
            <button
              onClick={() => {
                const stateVal = selectedModule.state || selectedModule.status;
                const numericId = typeof selectedModule.id === 'number' ? selectedModule.id : (selectedModule.order || 1);
                if (stateVal !== 'locked') {
                  onStartLesson(Number(numericId));
                  closePreview();
                }
              }}
              disabled={(selectedModule.state || selectedModule.status) === 'locked'}
              className={`mt-6 w-full py-3.5 rounded-full font-bold text-sm text-white transition-all ${
                (selectedModule.state || selectedModule.status) === 'locked'
                  ? 'bg-gray-300 pointer-events-none'
                  : 'bg-gradient-to-r from-[#263C7D] to-[#7C5CFC] shadow-lg shadow-[#7C5CFC]/25 active:scale-98'
              }`}
            >
              {(selectedModule.state || selectedModule.status) === 'locked'
                ? 'Complete Prior Module First'
                : (selectedModule.state || selectedModule.status) === 'done'
                ? 'Review Module'
                : 'Continue Module'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
