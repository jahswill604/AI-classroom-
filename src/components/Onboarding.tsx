import React, { useState } from 'react';
import { motion } from 'motion/react';
import { OnboardingData, OnboardingTopic, OnboardingLevel, OnboardingGoal } from '../types';

interface OnboardingProps {
  onComplete: (data: OnboardingData) => void;
  initialData: OnboardingData;
  onSignOut?: () => void;
}

export default function Onboarding({ onComplete, initialData, onSignOut }: OnboardingProps) {
  const [userName, setUserName] = useState(initialData.userName || 'Alex Rivera');
  const [topic, setTopic] = useState<OnboardingTopic | null>(initialData.topic);
  const [level, setLevel] = useState<OnboardingLevel | null>(initialData.level);
  const [dailyTimeIndex, setDailyTimeIndex] = useState(1); // 1 maps to 15m
  const [goal, setGoal] = useState<OnboardingGoal | null>(initialData.goal);
  const [currentStep, setCurrentStep] = useState(0); // 0: Name, 1: Topic, 2: Level, 3: Time, 4: Goal

  const totalSteps = 5;

  const timeOptions = ['5', '15', '30', '60', '120+'];
  const dailyTime = `${timeOptions[dailyTimeIndex]} min`;

  const messages = [
    "Welcome! Let's start by getting your name so Nova can address you.",
    "Let's set up your classroom — pick what excites you.",
    "Great choice. This helps me pick the right starting point.",
    "Smart — steady practice builds mastery fastest.",
    "Got it. I'll frame every lesson around this goal."
  ];

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete({
        userName: userName.trim() || 'Alex Rivera',
        topic,
        level,
        dailyTime,
        goal
      });
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const isNextDisabled = () => {
    if (currentStep === 0) return !userName.trim();
    if (currentStep === 1) return !topic;
    if (currentStep === 2) return !level;
    if (currentStep === 4) return !goal;
    return false;
  };

  return (
    <div id="onboardingScreen" className="h-full flex flex-col justify-between p-6 bg-[#F7F6F2] overflow-y-auto">
      {/* Top Bar */}
      <div className="flex items-center gap-3">
        {currentStep > 0 && (
          <button
            id="onboardingBackBtn"
            onClick={handleBack}
            className="w-9 h-9 rounded-full bg-white shadow-md flex items-center justify-center text-lg text-[#263C7D] font-bold cursor-pointer hover:scale-105 active:scale-95 transition-transform"
          >
            ←
          </button>
        )}
        <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-[#263C7D] to-[#7C5CFC]"
            initial={{ width: '0%' }}
            animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
        <span className="text-xs text-[#6E7280] font-semibold">
          {currentStep + 1} / {totalSteps}
        </span>
        {onSignOut && (
          <button
            id="onboardingSignOutBtn"
            onClick={onSignOut}
            className="text-[11px] font-bold text-[#C24A4A] bg-white border border-gray-100 px-2.5 py-1.5 rounded-xl hover:bg-red-50/50 cursor-pointer active:scale-95 transition-all shadow-sm"
          >
            Sign Out
          </button>
        )}
      </div>

      {/* Nova Bubble */}
      <div className="flex items-center gap-3 mt-6">
        <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#4A3F9E] via-[#7C5CFC] to-[#C9BBFF] relative flex-shrink-0 shadow-lg animate-pulse">
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
            <div className="flex gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-[#232838]" />
              <div className="w-1.5 h-1.5 rounded-full bg-[#232838]" />
            </div>
            <div className="w-3.5 h-2 rounded-b-full border-b-2 border-[#232838]" />
          </div>
        </div>
        <motion.div
          key={currentStep}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl rounded-bl-sm p-3.5 shadow-md text-[13.5px] text-[#232838] font-semibold flex-1 border border-gray-100"
        >
          {messages[currentStep]}
        </motion.div>
      </div>

      {/* Dynamic Step Content */}
      <div className="flex-1 flex flex-col justify-center mt-6">
        {currentStep === 0 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <h1 className="font-display font-bold text-2xl text-[#232838] tracking-tight">What's your name?</h1>
            <p className="text-[#6E7280] text-[13.5px] mt-1.5 mb-6">Nova will personalize your lessons for you.</p>
            <input
              id="nameInput"
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-2xl px-5 py-4 text-base font-medium text-[#232838] shadow-sm outline-none focus:border-[#7C5CFC] focus:ring-1 focus:ring-[#7C5CFC] transition-colors"
              placeholder="Enter your name"
              maxLength={24}
              autoFocus
            />
          </motion.div>
        )}

        {currentStep === 1 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <h1 className="font-display font-bold text-2xl text-[#232838] tracking-tight">What do you want to learn?</h1>
            <p className="text-[#6E7280] text-[13.5px] mt-1.5 mb-6">Pick one to start — you can add more later.</p>
            <div className="grid grid-cols-2 gap-3" id="topicGrid">
              {(['Programming', 'Mathematics', 'Design', 'Business', 'Marketing', 'Languages'] as OnboardingTopic[]).map((t) => {
                const emojis: Record<OnboardingTopic, string> = {
                  Programming: '💻',
                  Mathematics: '📐',
                  Design: '🎨',
                  Business: '📈',
                  Marketing: '📣',
                  Languages: '🗣️'
                };
                return (
                  <button
                    key={t}
                    onClick={() => {
                      setTopic(t);
                    }}
                    className={`bg-white rounded-2xl p-4 shadow-sm border-2 text-center cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all flex flex-col items-center justify-center gap-2 ${
                      topic === t ? 'border-[#7C5CFC] bg-[#F4F1FF] shadow-md shadow-[#7C5CFC]/10' : 'border-transparent'
                    }`}
                  >
                    <span className="text-3xl">{emojis[t]}</span>
                    <span className="font-bold text-[13.5px] text-[#232838]">{t}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {currentStep === 2 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <h1 className="font-display font-bold text-2xl text-[#232838] tracking-tight">Where are you starting?</h1>
            <p className="text-[#6E7280] text-[13.5px] mt-1.5 mb-6">Nova will calibrate every lesson to this.</p>
            <div className="flex flex-col gap-3" id="levelList">
              {(['Beginner', 'Intermediate', 'Advanced'] as OnboardingLevel[]).map((l) => {
                const colors = { Beginner: '#EAF3EE', Intermediate: '#EEF1FB', Advanced: '#FBF0E4' };
                const icons = { Beginner: '🌱', Intermediate: '🌿', Advanced: '🌳' };
                const descs = {
                  Beginner: 'New to this — start from the ground up',
                  Intermediate: 'Know the basics, ready to go deeper',
                  Advanced: 'Comfortable already — challenge me'
                };
                return (
                  <button
                    key={l}
                    onClick={() => {
                      setLevel(l);
                    }}
                    className={`bg-white rounded-2xl p-4 flex items-center gap-4 shadow-sm border-2 text-left cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all ${
                      level === l ? 'border-[#263C7D] bg-[#EEF1FB]' : 'border-transparent'
                    }`}
                  >
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center text-xl flex-shrink-0"
                      style={{ backgroundColor: colors[l] }}
                    >
                      {icons[l]}
                    </div>
                    <div>
                      <div className="font-bold text-[14.5px] text-[#232838]">{l}</div>
                      <div className="text-xs text-[#6E7280] mt-0.5">{descs[l]}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}

        {currentStep === 3 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <h1 className="font-display font-bold text-2xl text-[#232838] tracking-tight">How much time each day?</h1>
            <p className="text-[#6E7280] text-[13.5px] mt-1.5 mb-8">A little, consistently, beats a lot occasionally.</p>
            <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100 text-center">
              <div className="font-display font-bold text-3xl text-[#263C7D] flex items-baseline justify-center gap-1">
                {timeOptions[dailyTimeIndex]}
                <span className="text-[15px] text-[#6E7280] font-body font-semibold">min / day</span>
              </div>
              <input
                id="timeRangeSlider"
                type="range"
                min="0"
                max="4"
                step="1"
                value={dailyTimeIndex}
                onChange={(e) => setDailyTimeIndex(parseInt(e.target.value))}
                className="w-full mt-6 accent-[#7C5CFC] h-1.5 rounded-lg cursor-pointer bg-gray-200"
              />
              <div className="flex justify-between text-xs text-[#6E7280] mt-3 font-semibold px-1">
                <span>5m</span>
                <span>15m</span>
                <span>30m</span>
                <span>1h</span>
                <span>2h+</span>
              </div>
            </div>
          </motion.div>
        )}

        {currentStep === 4 && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            <h1 className="font-display font-bold text-2xl text-[#232838] tracking-tight">What's this for?</h1>
            <p className="text-[#6E7280] text-[13.5px] mt-1.5 mb-6">This shapes how Nova frames every lesson.</p>
            <div className="flex flex-col gap-2.5" id="goalList">
              {(['Career', 'School', 'Curiosity', 'Certification', 'Business'] as OnboardingGoal[]).map((g) => {
                const labels = {
                  Career: 'Career growth & promotion',
                  School: 'School, classes or homework',
                  Curiosity: 'Just curious & self improvement',
                  Certification: 'Passing an official certificate',
                  Business: 'Building a startup or business'
                };
                return (
                  <button
                    key={g}
                    onClick={() => {
                      setGoal(g);
                    }}
                    className={`bg-white rounded-2xl p-4 flex items-center justify-between shadow-sm border-2 text-left cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all ${
                      goal === g ? 'border-[#4CAF7D] bg-[#EEF8F1]' : 'border-transparent'
                    }`}
                  >
                    <span className="font-bold text-[14px] text-[#232838]">{labels[g]}</span>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center text-[10px] text-white flex-shrink-0 transition-colors ${
                        goal === g ? 'bg-[#4CAF7D] border-[#4CAF7D]' : 'border-gray-200'
                      }`}
                    >
                      {goal === g && '✓'}
                    </div>
                  </button>
                );
              })}
            </div>
          </motion.div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="mt-8">
        <button
          id="onboardingNextBtn"
          onClick={handleNext}
          disabled={isNextDisabled()}
          className="w-full py-4 rounded-full font-bold text-[15px] cursor-pointer hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40 disabled:pointer-events-none transition-all text-white bg-gradient-to-r from-[#263C7D] to-[#7C5CFC] shadow-lg shadow-[#7C5CFC]/20"
        >
          {currentStep === totalSteps - 1 ? 'Enter Classroom' : 'Continue'}
        </button>
      </div>
    </div>
  );
}
