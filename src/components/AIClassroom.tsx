import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { OnboardingData, TutorConfig, ChatMessage, ProgressState, LessonBeat } from '../types';

interface AIClassroomProps {
  onboarding: OnboardingData;
  tutorConfig: TutorConfig;
  progress: ProgressState;
  onUpdateProgress: (updates: Partial<ProgressState>) => void;
  onNavigateBack: () => void;
}

export default function AIClassroom({
  onboarding,
  tutorConfig,
  progress,
  onUpdateProgress,
  onNavigateBack,
}: AIClassroomProps) {
  // Lesson beats configuration
  const beats: LessonBeat[] = [
    {
      id: 0,
      timeMs: 5000,
      topic: 'intro',
      caption: "Imagine a webpage is like a house. Every room has a purpose —",
      revealLines: [],
    },
    {
      id: 1,
      timeMs: 5000,
      topic: 'head',
      caption: "the roof is the <head> — information visitors never see directly, like the page title.",
      revealLines: ['head'],
      highlightElement: 'title',
    },
    {
      id: 2,
      timeMs: 5000,
      topic: 'nav',
      caption: "the front door is your <nav> — how visitors move between rooms, or pages.",
      revealLines: ['head', 'nav'],
      highlightElement: 'nav',
    },
    {
      id: 3,
      timeMs: 5000,
      topic: 'div',
      caption: "and each room is a <div> — a container that groups content together.",
      revealLines: ['head', 'nav', 'div'],
      highlightElement: 'content',
    },
    {
      id: 4,
      timeMs: 2000,
      topic: 'attribute',
      caption: "Let's check your intuition before we continue with HTML attributes.",
      revealLines: ['head', 'nav', 'div'],
      quiz: {
        id: 'q1',
        question: 'What will this attribute do?',
        codeBlock: '<img src="teacher.png" alt="Nova">',
        options: [
          'Makes the image spin around the page',
          'Shows "Nova" as backup text if the image fails to load or for screen readers',
          'Deletes the image file after loading completes'
        ],
        correctAnswerIndex: 1,
        explanation: "Exactly right! The 'alt' attribute provides alternative text for screen readers and acts as a backup."
      }
    },
  ];

  const totalDuration = beats.reduce((acc, b) => acc + b.timeMs, 0);

  // States
  const [activeBeatIndex, setActiveBeatIndex] = useState(0);
  const [elapsedInBeat, setElapsedInBeat] = useState(0);
  const [elapsedTotal, setElapsedTotal] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [typedCaption, setTypedCaption] = useState('');
  const [showQuiz, setShowQuiz] = useState(false);
  const [quizSelected, setQuizSelected] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState('');
  const [quizCorrect, setQuizCorrect] = useState<boolean | null>(null);

  // Bottom Interruption Sheet State
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [sheetInput, setSheetInput] = useState('');
  const [sheetResponse, setSheetResponse] = useState<string | null>(null);
  const [sheetAnalogies, setSheetAnalogies] = useState<string[]>([]);
  const [activeAnalogyIndex, setActiveAnalogyIndex] = useState(0);
  const [isTutorLoading, setIsTutorLoading] = useState(false);
  const [offTopicAlert, setOffTopicAlert] = useState(false);

  // Banner State
  const [bannerText, setBannerText] = useState('');
  const [showBanner, setShowBanner] = useState(false);

  // Confetti particles state
  const [confetti, setConfetti] = useState<{ id: number; left: string; color: string; delay: string }[]>([]);

  // Refs for intervals and voice timeouts
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const captionIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const activeBeat = beats[activeBeatIndex];

  // Pre-configured default prompts for the bottom-sheet helper
  const defaultPrompts: Record<string, string> = {
    intro: "Why does structure even matter if the page still shows up?",
    head: "What actually goes inside the head tag?",
    nav: "Why do I need a nav tag instead of just links?",
    div: "Why does a div need a class if it already groups things?",
    attribute: "Why does an attribute need a value inside quotes?"
  };

  const activeTopic = activeBeat.topic;

  // Format Milliseconds to standard time MM:SS
  const formatTime = (ms: number) => {
    const s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };

  // Helper trigger to display visual toast banner
  const triggerBanner = (text: string) => {
    setBannerText(text);
    setShowBanner(true);
    setTimeout(() => {
      setShowBanner(false);
    }, 2500);
  };

  // Launch Confetti effect
  const triggerConfetti = () => {
    const colors = ['#7C5CFC', '#263C7D', '#4CAF7D', '#F0A868', '#FF5C6C'];
    const newParticles = Array.from({ length: 30 }).map((_, i) => ({
      id: Date.now() + i,
      left: `${Math.random() * 100}%`,
      color: colors[i % colors.length],
      delay: `${Math.random() * 0.4}s`,
    }));
    setConfetti(newParticles);
    setTimeout(() => {
      setConfetti([]);
    }, 2000);
  };

  // Typing Caption animation
  const typeCaption = (text: string) => {
    if (captionIntervalRef.current) clearInterval(captionIntervalRef.current);
    setTypedCaption('');
    let i = 0;
    captionIntervalRef.current = setInterval(() => {
      if (i < text.length) {
        setTypedCaption((prev) => prev + text.charAt(i));
        i++;
      } else {
        if (captionIntervalRef.current) clearInterval(captionIntervalRef.current);
      }
    }, 20);
  };

  // Handle ticking the timeline video
  useEffect(() => {
    if (isPlaying && !showQuiz) {
      timerRef.current = setInterval(() => {
        setElapsedInBeat((prev) => {
          const next = prev + 100;
          setElapsedTotal((total) => Math.min(totalDuration, total + 100));

          if (next >= activeBeat.timeMs) {
            // Move to next beat
            if (activeBeatIndex < beats.length - 1) {
              setActiveBeatIndex((idx) => idx + 1);
              setElapsedInBeat(0);
              return 0;
            } else {
              // Timeline finished
              setIsPlaying(false);
              return prev;
            }
          }
          return next;
        });
      }, 100);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying, activeBeatIndex, showQuiz]);

  // Handle active beat changes (animations, speech captions)
  useEffect(() => {
    typeCaption(activeBeat.caption);
    setElapsedInBeat(0);

    // If it's a quiz beat, show the quiz and pause
    if (activeBeat.quiz) {
      setIsPlaying(false);
      setTimeout(() => {
        setShowQuiz(true);
        setQuizSelected(null);
        setQuizFeedback('');
        setQuizCorrect(null);
      }, 800);
    } else {
      setShowQuiz(false);
    }
  }, [activeBeatIndex]);

  // Clean intervals on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (captionIntervalRef.current) clearInterval(captionIntervalRef.current);
    };
  }, []);

  const handlePlayPause = () => {
    if (showQuiz) return;
    setIsPlaying(!isPlaying);
    if (isPlaying) {
      triggerBanner('Lesson paused — pick up anytime ⏸');
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    const targetMs = pct * totalDuration;

    // Calculate which beat contains targetMs
    let acc = 0;
    let targetIdx = 0;
    for (let i = 0; i < beats.length; i++) {
      acc += beats[i].timeMs;
      if (targetMs <= acc) {
        targetIdx = i;
        break;
      }
      targetIdx = i;
    }

    const previousMs = beats.slice(0, targetIdx).reduce((sum, b) => sum + b.timeMs, 0);
    setActiveBeatIndex(targetIdx);
    setElapsedInBeat(targetMs - previousMs);
    setElapsedTotal(targetMs);
    setShowQuiz(false);
    setIsPlaying(true);
  };

  // Submit User Answer to Micro-Quiz
  const handleAnswerSelect = (optionIdx: number) => {
    if (quizCorrect !== null) return; // already answered
    setQuizSelected(optionIdx);

    const isCorrect = optionIdx === activeBeat.quiz?.correctAnswerIndex;
    setQuizCorrect(isCorrect);

    if (isCorrect) {
      setQuizFeedback(activeBeat.quiz?.explanation || 'Great job!');
      triggerConfetti();
      onUpdateProgress({
        masteryScore: Math.min(100, progress.masteryScore + 3),
        lessonsCompleted: progress.lessonsCompleted + 1,
      });
      // automatically continue after 3 seconds
      setTimeout(() => {
        setShowQuiz(false);
        // resume
        if (activeBeatIndex < beats.length - 1) {
          setActiveBeatIndex((idx) => idx + 1);
          setElapsedInBeat(0);
          setIsPlaying(true);
        }
      }, 3500);
    } else {
      setQuizFeedback('Good attempt — not quite! Let’s think about it and try again.');
      setTimeout(() => {
        setQuizSelected(null);
        setQuizCorrect(null);
        setQuizFeedback('');
      }, 2000);
    }
  };

  // Bottom Interruption Sheet Interactions
  const handleOpenAsk = () => {
    setIsPlaying(false);
    setIsSheetOpen(true);
    setSheetInput('');
    setSheetResponse(null);
    setSheetAnalogies([]);
    setActiveAnalogyIndex(0);
    setOffTopicAlert(false);
  };

  const handleCloseAsk = () => {
    setIsSheetOpen(false);
    setIsPlaying(true);
  };

  const submitQuestion = async (customText?: string) => {
    const questionText = customText || sheetInput.trim() || defaultPrompts[activeTopic];
    if (!questionText) return;

    setSheetInput('');
    setIsTutorLoading(true);
    setOffTopicAlert(false);

    try {
      const res = await fetch('/api/tutor/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: questionText,
          currentTopic: onboarding.topic || 'HTML Elements',
          activeLesson: `Lesson 3: Attributes (Topic: ${activeTopic})`,
          tutorConfig: tutorConfig,
        }),
      });

      const data = await res.json();
      setSheetResponse(data.text);
      setSheetAnalogies(data.analogies || []);
      setActiveAnalogyIndex(0);
      setOffTopicAlert(data.isOffTopic);

      if (data.isOffTopic) {
        triggerBanner('Let’s stay on today’s topic ✨');
      } else {
        // Boost retention progress
        onUpdateProgress({
          retentionScore: Math.min(100, progress.retentionScore + 1),
        });
      }
    } catch (err) {
      console.error(err);
      setSheetResponse("Oh! I'm having trouble connecting to my teaching systems right now. But here's a helpful analogy for you!");
      setSheetAnalogies([
        "An attribute is like putting a name-tag on your shirt: your shirt exists on its own (the element), but the tag (the attribute) gives people extra details about you!",
        "Think of it like cooking: the basic ingredients are your HTML tags, but the custom seasoning and temperature settings are your attributes.",
        "It's like driving a car: the vehicle is the tag, and the selected speed, gear, and destination are its attributes!"
      ]);
      setActiveAnalogyIndex(0);
    } finally {
      setIsTutorLoading(false);
    }
  };

  const handleDontUnderstand = () => {
    setIsPlaying(false);
    triggerBanner("Let's try that a different way ✨");

    // Pre-open the analogy sheet directly with a custom analogy explanation about the active beat topic
    setIsSheetOpen(true);
    setIsTutorLoading(true);

    const questionsMap: Record<string, string> = {
      intro: "Can you explain webpage structure using another creative analogy?",
      head: "I don't understand the HTML head tag. Can you give me another everyday example?",
      nav: "Can you explain the HTML nav navigation bar using another creative metaphor?",
      div: "I don't get HTML div tags. What's another easy way to picture them?",
      attribute: "Can you explain HTML image src and alt attributes using another kitchen or sports analogy?"
    };

    submitQuestion(questionsMap[activeTopic] || "Can you explain this HTML concept with a different analogy?");
  };

  const handleTryAnotherExample = () => {
    if (sheetAnalogies.length > 0) {
      setActiveAnalogyIndex((prev) => (prev + 1) % sheetAnalogies.length);
    }
  };

  return (
    <div id="classroomScreen" className="h-full flex flex-col justify-between bg-[#F7F6F2] relative overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center gap-3 p-4 flex-shrink-0">
        <button
          onClick={onNavigateBack}
          className="w-9 h-9 rounded-full bg-white shadow-md flex items-center justify-center text-lg text-[#263C7D] font-bold cursor-pointer hover:scale-105 active:scale-95 transition-transform"
        >
          ←
        </button>
        <div className="flex-1">
          <div className="font-display font-bold text-base text-[#232838] leading-tight">
            {onboarding.topic || 'HTML Elements'}
          </div>
          <div className="text-[11px] text-[#6E7280] mt-0.5">Lesson 3 of 20 · Attributes</div>
        </div>
        <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center font-bold text-xs text-[#263C7D] border-2 border-[#7C5CFC]/20">
          42%
        </div>
      </div>

      {/* Video Canvas Container */}
      <div
        id="videoCanvas"
        className={`flex-1 mx-4 rounded-3xl relative overflow-hidden bg-[#161A2C] shadow-2xl flex flex-col transition-all duration-300 ${
          !isPlaying ? 'paused-canvas' : ''
        }`}
      >
        {/* Blob Ambient Backdrop Background */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute w-44 h-44 rounded-full bg-[#7C5CFC]/20 -top-10 -left-10 filter blur-[40px] animate-pulse" />
          <div className="absolute w-44 h-44 rounded-full bg-[#263C7D]/20 -bottom-10 -right-10 filter blur-[40px] animate-pulse delay-700" />
        </div>

        {/* Live indicator badge */}
        <div className="absolute top-3 left-3 z-20 bg-black/35 backdrop-blur-md text-white text-[9.5px] font-bold py-1 px-2.5 rounded-full flex items-center gap-1.5 pointer-events-none border border-white/5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#FF5C6C] animate-ping" />
          Nova is teaching
        </div>

        {/* Nova Speaker Avatar Pip */}
        <div className="absolute top-3 right-3 z-20">
          <div
            className={`w-12 h-12 rounded-full bg-gradient-to-tr from-[#4A3F9E] via-[#7C5CFC] to-[#C9BBFF] relative shadow-lg ${
              isPlaying && !showQuiz ? 'scale-105 ring-4 ring-white/30 animate-pulse' : ''
            }`}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
              <div className="flex gap-1.5">
                <motion.div
                  animate={isPlaying && !showQuiz ? { scaleY: [1, 0.2, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 1.5 }}
                  className="w-1 h-1.5 rounded-full bg-[#232838]"
                />
                <motion.div
                  animate={isPlaying && !showQuiz ? { scaleY: [1, 0.2, 1] } : {}}
                  transition={{ repeat: Infinity, duration: 1.5, delay: 0.2 }}
                  className="w-1 h-1.5 rounded-full bg-[#232838]"
                />
              </div>
              <motion.div
                animate={isPlaying && !showQuiz ? { scale: [1, 1.2, 1] } : {}}
                transition={{ repeat: Infinity, duration: 0.6 }}
                className="w-2.5 h-1 border-b-2 border-[#232838] rounded-b-full"
              />
            </div>
            {/* Speaker wave ripple effect */}
            {isPlaying && !showQuiz && (
              <div className="absolute inset-[-6px] rounded-full border border-white/30 animate-ping pointer-events-none" />
            )}
          </div>
        </div>

        {/* Live Sandbox Workspace Scene Split */}
        <div className="flex-1 p-3 pt-14 pb-14 flex gap-2 z-10 select-none">
          {/* Code Pane */}
          <div className="flex-1 bg-[#1E2233]/90 rounded-2xl p-3 border border-white/5 flex flex-col overflow-hidden shadow-inner">
            <span className="text-[9px] font-mono font-bold text-[#7C8AB8] tracking-wider uppercase">index.html</span>
            <div className="mt-2 text-[10px] font-mono leading-relaxed text-[#CFE8FF] flex-1">
              <div className="opacity-100">&lt;html&gt;</div>
              <div
                className={`transition-all duration-500 pl-2 ${
                  activeBeat.revealLines.includes('head') ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'
                }`}
              >
                &lt;<span className="text-[#7CD3FF]">head</span>&gt;&lt;<span className="text-[#7CD3FF]">title</span>&gt;My Page&lt;/<span className="text-[#7CD3FF]">title</span>&gt;&lt;/<span className="text-[#7CD3FF]">head</span>&gt;
              </div>
              <div
                className={`transition-all duration-500 pl-2 ${
                  activeBeat.revealLines.includes('nav') ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'
                }`}
              >
                &lt;<span className="text-[#7CD3FF]">nav</span> <span className="text-[#FFD08A]">class</span>=<span className="text-[#B7F0C1]">"main-nav"</span>&gt;…&lt;/<span className="text-[#7CD3FF]">nav</span>&gt;
              </div>
              <div
                className={`transition-all duration-500 pl-2 ${
                  activeBeat.revealLines.includes('div') ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-2'
                }`}
              >
                &lt;<span className="text-[#7CD3FF]">div</span> <span className="text-[#FFD08A]">class</span>=<span className="text-[#B7F0C1]">"content"</span>&gt;…&lt;/<span className="text-[#7CD3FF]">div</span>&gt;
              </div>
              <div className="opacity-100">
                &lt;/html&gt;
                {isPlaying && <span className="inline-block w-1.5 h-3.5 bg-[#7CD3FF] ml-0.5 animate-pulse" />}
              </div>
            </div>
          </div>

          {/* Render Browser Preview Pane */}
          <div className="flex-1 bg-white rounded-2xl flex flex-col overflow-hidden border border-white/10 shadow-lg">
            <div className="bg-[#EDEDED] py-1.5 px-2.5 flex items-center gap-1.5 flex-shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF5F57]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#FEBC2E]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#28C840]" />
              <div className="ml-1.5 bg-white rounded px-2 py-0.5 text-[7px] text-[#999] font-mono flex-1 leading-none">
                my-page
              </div>
            </div>
            <div className="flex-1 p-2 flex flex-col gap-2 bg-[#F7F6F2]">
              {/* Dynamic Nav rendered */}
              <div
                className={`h-4.5 rounded bg-[#7C5CFC] transition-all duration-700 ${
                  activeBeat.revealLines.includes('nav') ? 'opacity-85 translate-y-0 scale-100' : 'opacity-0 -translate-y-2 scale-95'
                } ${activeBeat.highlightElement === 'nav' ? 'ring-4 ring-[#7C5CFC]/35 scale-[1.03]' : ''}`}
              />
              {/* Dynamic Div Content container rendered */}
              <div
                className={`flex-1 rounded-xl bg-[#4CAF7D]/20 border-2 border-dashed border-[#4CAF7D] transition-all duration-700 ${
                  activeBeat.revealLines.includes('div') ? 'opacity-100 scale-100' : 'opacity-0 scale-90'
                } ${activeBeat.highlightElement === 'content' ? 'ring-4 ring-[#4CAF7D]/35 scale-[1.03]' : ''}`}
              />
            </div>
          </div>
        </div>

        {/* Captions Text */}
        <div className="absolute left-3 right-3 bottom-10 bg-[#0A0C18]/65 backdrop-blur-md rounded-2xl p-3 min-h-[50px] text-[12.5px] leading-relaxed text-white border border-white/5 z-10">
          <div className="font-semibold text-white/90">
            {typedCaption}
            {isPlaying && <span className="inline-block w-1.5 h-3 bg-[#9B82FF] ml-0.5 animate-pulse" />}
          </div>
        </div>

        {/* Video Scrubber Controls Overlay */}
        <div className="absolute left-3.5 right-3.5 bottom-2.5 z-10 flex flex-col gap-1.5">
          <div id="scrubTrack" onClick={handleSeek} className="h-1 bg-white/20 rounded-full overflow-hidden cursor-pointer">
            <div className="h-full bg-gradient-to-r from-[#7C5CFC] to-[#9B82FF] rounded-full" style={{ width: `${(elapsedTotal / totalDuration) * 100}%` }} />
          </div>
          <div className="flex justify-between text-[9px] text-white/60 font-mono">
            <span>{formatTime(elapsedTotal)}</span>
            <span>{formatTime(totalDuration)}</span>
          </div>
        </div>

        {/* Play Pause Button Overlay */}
        <div
          onClick={handlePlayPause}
          className={`absolute inset-0 bg-black/25 flex items-center justify-center transition-all duration-200 z-10 cursor-pointer ${
            !isPlaying && !showQuiz ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="w-14 h-14 bg-white/90 rounded-full flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all text-[#263C7D] text-xl">
            ▶
          </div>
        </div>

        {/* Micro Quiz Card Overlay */}
        <AnimatePresence>
          {showQuiz && activeBeat.quiz && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              id="quizOverlayCard"
              className="absolute inset-3 bg-white rounded-2xl p-4 shadow-2xl z-30 flex flex-col justify-between"
            >
              <div>
                <div className="text-[10px] font-extrabold uppercase text-[#7C5CFC] tracking-wider">Quick Prediction</div>
                <h3 className="font-bold text-[13.5px] text-[#232838] mt-0.5">{activeBeat.quiz.question}</h3>
                <div className="bg-[#1E2233] text-[#CFE8FF] font-mono text-[10.5px] p-2 rounded-xl mt-2 shadow-inner">
                  &lt;img <span className="text-[#FFD08A]">src</span>="teacher.png" <span className="text-[#FFD08A]">alt</span>="Nova"&gt;
                </div>
              </div>

              {/* Answers list */}
              <div className="flex flex-col gap-1.5 mt-2 flex-1 overflow-y-auto">
                {activeBeat.quiz.options.map((opt, i) => {
                  const isSelected = quizSelected === i;
                  const isCorrect = i === activeBeat.quiz?.correctAnswerIndex;

                  let optClass = 'border-gray-200 bg-[#F7F6F2] hover:bg-gray-100';
                  if (quizCorrect !== null) {
                    if (isSelected && !isCorrect) {
                      optClass = 'border-[#E17575] bg-[#FDECEC] text-[#C24A4A]';
                    } else if (isCorrect) {
                      optClass = 'border-[#4CAF7D] bg-[#EEF8F1] text-[#4CAF7D]';
                    } else {
                      optClass = 'border-gray-100 opacity-60';
                    }
                  }

                  return (
                    <button
                      key={i}
                      onClick={() => handleAnswerSelect(i)}
                      disabled={quizCorrect !== null}
                      className={`text-left text-[12px] font-semibold p-2.5 rounded-xl border-2 transition-all cursor-pointer ${optClass}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {/* Quiz feedback text */}
              {quizFeedback && (
                <div
                  className={`mt-1.5 text-center text-[11.5px] font-bold ${
                    quizCorrect ? 'text-[#4CAF7D]' : 'text-[#C24A4A]'
                  }`}
                >
                  {quizFeedback}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Dynamic Canvas Confetti particles */}
        {confetti.map((c) => (
          <div
            key={c.id}
            className="absolute top-0 w-2.5 h-2.5 rounded-sm z-40 animate-bounce pointer-events-none"
            style={{
              left: c.left,
              backgroundColor: c.color,
              animationDelay: c.delay,
              transform: 'rotate(45deg)',
            }}
          />
        ))}
      </div>

      {/* Lesson Controls Toolbar */}
      <div className="p-4 flex gap-2.5 flex-shrink-0 z-10 relative">
        <button
          onClick={handleOpenAsk}
          className="flex-1 bg-white hover:bg-gray-50 shadow-md border border-gray-100 rounded-2xl py-3 px-2 flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all"
        >
          <span className="text-xl">🎤</span>
          <span className="text-[10px] font-bold text-[#232838] mt-1 uppercase tracking-tight">Ask Question</span>
        </button>
        <button
          onClick={handleDontUnderstand}
          className="flex-1 bg-white hover:bg-gray-50 shadow-md border border-gray-100 rounded-2xl py-3 px-2 flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all"
        >
          <span className="text-xl">❓</span>
          <span className="text-[10px] font-bold text-[#232838] mt-1 uppercase tracking-tight">I Don't Get It</span>
        </button>
        <button
          onClick={handlePlayPause}
          className={`flex-1 rounded-2xl py-3 px-2 flex flex-col items-center justify-center cursor-pointer active:scale-95 transition-all shadow-md ${
            !isPlaying
              ? 'bg-gradient-to-br from-[#263C7D] to-[#7C5CFC] text-white'
              : 'bg-white hover:bg-gray-50 border border-gray-100'
          }`}
        >
          <span className="text-xl">{!isPlaying ? '▶' : '⏸'}</span>
          <span
            className={`text-[10px] font-bold mt-1 uppercase tracking-tight ${
              !isPlaying ? 'text-white' : 'text-[#232838]'
            }`}
          >
            {!isPlaying ? 'Resume' : 'Pause'}
          </span>
        </button>
      </div>

      {/* Floating Microphone button */}
      <button
        onClick={handleOpenAsk}
        className="absolute right-5 bottom-20 w-14 h-14 bg-gradient-to-tr from-[#263C7D] via-[#4A3F9E] to-[#7C5CFC] rounded-full flex items-center justify-center text-white shadow-xl shadow-[#7C5CFC]/30 cursor-pointer hover:scale-105 active:scale-95 transition-all z-20 hover:rotate-12"
      >
        🎤
      </button>

      {/* Top Slide-down Banner notification */}
      <AnimatePresence>
        {showBanner && (
          <motion.div
            initial={{ y: -100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -100, opacity: 0 }}
            className="absolute top-4 left-4 right-4 bg-[#232838] text-white font-semibold text-xs py-3 px-4 rounded-xl flex items-center gap-2 shadow-2xl z-50 border border-white/5"
          >
            <span>✨</span>
            <span>{bannerText}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* AI Tutor bottom interaction drawer */}
      <div
        onClick={handleCloseAsk}
        className={`absolute inset-0 bg-black/40 z-40 transition-opacity duration-300 ${
          isSheetOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <div
        id="askTutorSheet"
        className={`absolute left-0 right-0 bottom-0 bg-white rounded-t-[32px] shadow-2xl p-6 transition-all duration-300 z-50 max-h-[85%] overflow-y-auto transform ${
          isSheetOpen ? 'translate-y-0' : 'translate-y-full'
        }`}
      >
        <div className="w-10 h-1 bg-gray-200 rounded-full mx-auto mb-4" />

        {/* Head header info */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#4A3F9E] via-[#7C5CFC] to-[#C9BBFF] relative flex-shrink-0 shadow-md">
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
              <div className="flex gap-1">
                <div className="w-1 h-1 rounded-full bg-[#232838]" />
                <div className="w-1 h-1 rounded-full bg-[#232838]" />
              </div>
              <div className="w-2 h-1 border-b-2 border-[#232838] rounded-b-full" />
            </div>
          </div>
          <div>
            <div className="text-[10px] font-extrabold uppercase text-[#7C5CFC] tracking-wider">
              {offTopicAlert ? 'Guidance alert' : 'Nova paused the lesson'}
            </div>
            <h2 className="font-display font-bold text-base text-[#232838] leading-tight mt-0.5">
              {sheetResponse ? 'Nova Explains' : "What's your question?"}
            </h2>
          </div>
        </div>

        {/* Dynamic content rendering based on states */}
        {isTutorLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <div className="w-8 h-8 border-4 border-[#7C5CFC]/20 border-t-[#7C5CFC] rounded-full animate-spin" />
            <p className="text-xs text-[#6E7280] font-bold animate-pulse">Nova is formulating a creative analogy...</p>
          </div>
        ) : sheetResponse ? (
          /* Response panel */
          <div className="mt-4 animate-fade-in">
            {/* Direct voice answer */}
            <div className="bg-[#F7F6F2] rounded-2xl p-4 border border-gray-100 text-[13px] leading-relaxed text-[#232838] font-medium">
              {sheetResponse}
            </div>

            {/* Analogy cards slider */}
            {sheetAnalogies.length > 0 && (
              <div className="mt-5">
                <h3 className="text-[10.5px] font-extrabold uppercase text-[#6E7280] tracking-wider mb-2">
                  Real-World Metaphor (Concept Connection)
                </h3>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeAnalogyIndex}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="bg-[#EEF1FB] border border-[#263C7D]/10 rounded-2xl p-4 shadow-sm"
                  >
                    <p className="text-[13px] leading-relaxed text-[#263C7D] font-semibold italic">
                      "{sheetAnalogies[activeAnalogyIndex]}"
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="text-[10px] text-[#6E7280] mt-2 font-bold text-center">
                  Example {activeAnalogyIndex + 1} of {sheetAnalogies.length} — keep flipping until it clicks!
                </div>
              </div>
            )}

            {/* Resolution buttons */}
            <div className="mt-6 flex gap-2.5">
              <button
                onClick={handleCloseAsk}
                className="flex-1 py-3.5 rounded-full bg-[#4CAF7D] text-white font-bold text-sm shadow-md cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all text-center"
              >
                Yes, continue
              </button>
              {sheetAnalogies.length > 0 && (
                <button
                  onClick={handleTryAnotherExample}
                  className="flex-1 py-3.5 rounded-full bg-[#F4F1FF] text-[#7C5CFC] border border-[#7C5CFC]/20 font-bold text-sm cursor-pointer hover:scale-[1.01] active:scale-[0.99] transition-all text-center"
                >
                  Try Another Example
                </button>
              )}
            </div>
          </div>
        ) : (
          /* Question Form Input mode */
          <div className="mt-4">
            {/* Suggested quick helper prompts */}
            <div className="mb-4">
              <h3 className="text-[10px] font-extrabold uppercase text-[#6E7280] tracking-wider mb-2">
                Suggested questions for active concept
              </h3>
              <button
                onClick={() => submitQuestion(defaultPrompts[activeTopic])}
                className="w-full text-left bg-[#F4F1FF] hover:bg-[#EBE7FF] text-[#7C5CFC] font-semibold text-[12.5px] p-3.5 rounded-xl border border-[#7C5CFC]/10 shadow-sm cursor-pointer transition-colors"
              >
                💡 "{defaultPrompts[activeTopic]}"
              </button>
            </div>

            {/* Custom input bar */}
            <div className="flex gap-2 bg-[#F7F6F2] rounded-full p-1.5 pl-4 border border-gray-100 shadow-inner">
              <input
                id="tutorChatInput"
                type="text"
                placeholder="Ask Nova anything about today's concept..."
                value={sheetInput}
                onChange={(e) => setSheetInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitQuestion()}
                className="flex-1 bg-transparent border-none outline-none font-medium text-sm text-[#232838]"
              />
              <button
                onClick={() => submitQuestion()}
                className="w-10 h-10 rounded-full bg-[#263C7D] text-white flex items-center justify-center font-bold shadow-md cursor-pointer hover:scale-105 active:scale-95 transition-transform"
              >
                ➤
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
