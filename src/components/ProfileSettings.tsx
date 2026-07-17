import React, { useState, useEffect } from 'react';
import { OnboardingData, TutorConfig, TutorPersonality, TutorSpeed } from '../types';

interface ProfileSettingsProps {
  onboarding: OnboardingData;
  tutorConfig: TutorConfig;
  onUpdateConfig: (config: Partial<TutorConfig>) => void;
  onSignOut: () => void;
}

export default function ProfileSettings({
  onboarding,
  tutorConfig,
  onUpdateConfig,
  onSignOut,
}: ProfileSettingsProps) {
  const name = onboarding.userName || 'Alex Rivera';

  // Database Inspector state
  const [showDbInspector, setShowDbInspector] = useState(false);
  const [dbData, setDbData] = useState<any>(null);
  const [isDbLoading, setIsDbLoading] = useState(false);
  const [dbError, setDbError] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'users' | 'curricula' | 'modules' | 'objectives' | 'json'>('users');
  const [inspectorSearch, setInspectorSearch] = useState('');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  const fetchDb = async () => {
    setIsDbLoading(true);
    setDbError(null);
    try {
      const res = await fetch('/api/admin/db');
      if (!res.ok) throw new Error('Failed to fetch database data');
      const data = await res.json();
      setDbData(data);
    } catch (err: any) {
      setDbError(err?.message || 'Error connecting to admin database endpoint');
    } finally {
      setIsDbLoading(false);
    }
  };

  useEffect(() => {
    if (showDbInspector) {
      fetchDb();
    }
  }, [showDbInspector]);

  const handleCopyJson = () => {
    if (!dbData) return;
    navigator.clipboard.writeText(JSON.stringify(dbData, null, 2));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  const personalities: { id: TutorPersonality; emoji: string; label: string }[] = [
    { id: 'formal', emoji: '🧑‍🏫', label: 'Formal' },
    { id: 'friendly', emoji: '😊', label: 'Friendly' },
    { id: 'playful', emoji: '🎉', label: 'Playful' },
    { id: 'calm', emoji: '🧘', label: 'Calm' },
  ];

  const speeds: { id: TutorSpeed; label: string }[] = [
    { id: 'slower', label: 'Slower' },
    { id: 'balanced', label: 'Balanced' },
    { id: 'faster', label: 'Faster' },
  ];

  return (
    <div id="profileScreen" className="h-full flex flex-col bg-[#F7F6F2] overflow-hidden">
      {/* Fixed Sticky Header */}
      <div className="px-5 pt-6 pb-3 flex-shrink-0 bg-[#F7F6F2] z-10 flex items-center gap-3.5 border-b border-gray-100/50">
        <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#4A3F9E] via-[#7C5CFC] to-[#C9BBFF] relative flex-shrink-0 shadow-lg animate-pulse">
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-0.5">
            <div className="flex gap-1">
              <div className="w-1 h-1 bg-[#232838] rounded-full" />
              <div className="w-1 h-1 bg-[#232838] rounded-full" />
            </div>
            <div className="w-2.5 h-1 border-b-2 border-[#232838] rounded-b-full" />
          </div>
        </div>
        <div className="flex-1">
          <h2 className="font-display font-bold text-base text-[#232838] leading-tight">{name}</h2>
          <p className="text-[11px] text-[#6E7280] mt-0.5">Learning since Feb 2026</p>
        </div>
      </div>

      {/* Scrollable Content Body */}
      <div className="flex-1 overflow-y-auto px-5 pb-24 pt-2 space-y-4">
        {/* Chips */}
        <div className="flex flex-wrap gap-1.5">
          <span className="bg-[#EEF1FB] text-[#263C7D] text-[10.5px] font-bold px-2.5 py-1 rounded-full">
            {onboarding.topic || 'HTML Fundamentals'}
          </span>
          <span className="bg-white shadow-sm text-gray-700 text-[10.5px] font-bold px-2.5 py-1 rounded-full">
            {onboarding.level || 'Beginner'}
          </span>
          <span className="bg-white shadow-sm text-gray-500 text-[10.5px] font-bold px-2.5 py-1 rounded-full cursor-pointer hover:bg-gray-100">
            + Add interest
          </span>
        </div>

      {/* Section: AI Teacher settings */}
      <h3 className="font-display font-bold text-base text-[#232838] mt-6 mb-3">Your AI Teacher</h3>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden divide-y divide-gray-100">
        <div className="p-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#F4F1FF] flex items-center justify-center text-base">🎭</span>
            <span className="font-bold text-[13.5px] text-[#232838]">Teaching personality</span>
          </div>
          {/* Personality radio row */}
          <div className="grid grid-cols-4 gap-2 mt-3">
            {personalities.map((p) => {
              const active = tutorConfig.personality === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => onUpdateConfig({ personality: p.id })}
                  className={`py-2 rounded-xl border-2 flex flex-col items-center justify-center cursor-pointer hover:scale-[1.02] active:scale-[0.98] transition-all ${
                    active ? 'border-[#7C5CFC] bg-[#F4F1FF]' : 'border-transparent bg-gray-50'
                  }`}
                >
                  <span className="text-lg leading-none">{p.emoji}</span>
                  <span className="text-[10px] font-bold text-[#232838] mt-1">{p.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-4">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#EEF8F1] flex items-center justify-center text-base">⏩</span>
            <span className="font-bold text-[13.5px] text-[#232838]">Teaching speed</span>
          </div>
          {/* Speed picker */}
          <div className="flex gap-2.5 mt-3">
            {speeds.map((s) => {
              const active = tutorConfig.speed === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => onUpdateConfig({ speed: s.id })}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    active ? 'bg-[#263C7D] text-white shadow-md' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <button className="w-full text-left p-4 hover:bg-gray-50 flex items-center gap-3 cursor-pointer">
          <span className="w-8 h-8 rounded-lg bg-[#FBF0E4] flex items-center justify-center text-base">🔊</span>
          <div className="flex-1">
            <div className="font-bold text-[13.5px] text-[#232838] leading-none">Voice narration</div>
            <div className="text-[11px] text-gray-500 mt-1">{tutorConfig.voice}</div>
          </div>
          <span className="text-[#ECEAE4] text-lg font-bold">›</span>
        </button>
      </div>

      {/* Section: General preferences */}
      <h3 className="font-display font-bold text-base text-[#232838] mt-6 mb-3">Preferences</h3>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden divide-y divide-gray-100">
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#EEF1FB] flex items-center justify-center text-base">🔔</span>
            <div>
              <div className="font-bold text-[13.5px] text-[#232838] leading-none">Daily reminders</div>
              <div className="text-[11px] text-gray-500 mt-1">{tutorConfig.dailyReminderTime}</div>
            </div>
          </div>
          <button
            onClick={() => onUpdateConfig({ dailyReminders: !tutorConfig.dailyReminders })}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex-shrink-0 ${
              tutorConfig.dailyReminders ? 'bg-[#4CAF7D]' : 'bg-gray-200'
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
                tutorConfig.dailyReminders ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#F4F1FF] flex items-center justify-center text-base">🎤</span>
            <div>
              <div className="font-bold text-[13.5px] text-[#232838] leading-none">Voice-first mode</div>
              <div className="text-[11px] text-gray-500 mt-1">Speak instead of typing</div>
            </div>
          </div>
          <button
            onClick={() => onUpdateConfig({ voiceFirstMode: !tutorConfig.voiceFirstMode })}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex-shrink-0 ${
              tutorConfig.voiceFirstMode ? 'bg-[#4CAF7D]' : 'bg-gray-200'
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
                tutorConfig.voiceFirstMode ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center text-base">🌙</span>
            <div>
              <div className="font-bold text-[13.5px] text-[#232838] leading-none">Theme</div>
              <div className="text-[11px] text-gray-500 mt-1">Light theme active</div>
            </div>
          </div>
          <button
            onClick={() => onUpdateConfig({ theme: tutorConfig.theme === 'dark' ? 'light' : 'dark' })}
            className={`w-11 h-6 rounded-full p-0.5 transition-colors cursor-pointer flex-shrink-0 ${
              tutorConfig.theme === 'dark' ? 'bg-[#4CAF7D]' : 'bg-gray-200'
            }`}
          >
            <div
              className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${
                tutorConfig.theme === 'dark' ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Section: Admin Tools */}
      <h3 className="font-display font-bold text-base text-[#232838] mt-6 mb-3">Admin Tools</h3>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden divide-y divide-gray-100">
        <div className="p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-[#EBF5FF] flex items-center justify-center text-base">📊</span>
            <div>
              <div className="font-bold text-[13.5px] text-[#232838] leading-none">Database Inspector</div>
              <div className="text-[11px] text-gray-500 mt-1">View registered users, curriculum, modules & objective data</div>
            </div>
          </div>
          <button
            onClick={() => setShowDbInspector(true)}
            className="px-3.5 py-1.5 bg-[#263C7D] text-white text-[11px] font-bold rounded-lg shadow-sm hover:opacity-90 active:scale-95 transition-all cursor-pointer"
          >
            Launch Viewer ✦
          </button>
        </div>
      </div>

      {/* DB Inspector Overlay Modal */}
      {showDbInspector && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-4xl h-[90vh] rounded-3xl overflow-hidden shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="bg-[#263C7D] text-white px-6 py-4 flex items-center justify-between flex-shrink-0">
              <div>
                <h3 className="font-display font-bold text-lg flex items-center gap-2">
                  <span>📊</span> Live Database Inspector
                </h3>
                <p className="text-white/70 text-xs mt-0.5">Explore active /tmp/data/db.json schemas in real-time</p>
              </div>
              <button
                onClick={() => setShowDbInspector(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 transition-all flex items-center justify-center text-white font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Stats Header */}
            <div className="grid grid-cols-4 gap-3 bg-gray-50 p-4 border-b border-gray-100 flex-shrink-0">
              <div className="bg-white p-3 rounded-2xl border border-gray-100 text-center shadow-sm">
                <div className="text-[9px] md:text-xs font-bold text-gray-400">👥 TOTAL USERS</div>
                <div className="text-base md:text-xl font-extrabold text-[#232838] mt-1">{dbData?.users?.length || 0}</div>
              </div>
              <div className="bg-white p-3 rounded-2xl border border-gray-100 text-center shadow-sm">
                <div className="text-[9px] md:text-xs font-bold text-gray-400">🛣️ CURRICULA</div>
                <div className="text-base md:text-xl font-extrabold text-[#232838] mt-1">{dbData?.curricula?.length || 0}</div>
              </div>
              <div className="bg-white p-3 rounded-2xl border border-gray-100 text-center shadow-sm">
                <div className="text-[9px] md:text-xs font-bold text-gray-400">🧩 MODULES</div>
                <div className="text-base md:text-xl font-extrabold text-[#232838] mt-1">{dbData?.modules?.length || 0}</div>
              </div>
              <div className="bg-white p-3 rounded-2xl border border-gray-100 text-center shadow-sm">
                <div className="text-[9px] md:text-xs font-bold text-gray-400">🎯 OBJECTIVES</div>
                <div className="text-base md:text-xl font-extrabold text-[#232838] mt-1">{dbData?.learning_objectives?.length || 0}</div>
              </div>
            </div>

            {/* Toolbar: Tabs & Search & Refresh */}
            <div className="px-6 py-3 border-b border-gray-100 bg-white flex flex-col md:flex-row gap-3 md:items-center justify-between flex-shrink-0">
              <div className="flex flex-wrap gap-1 bg-gray-100 p-1 rounded-xl">
                {(['users', 'curricula', 'modules', 'objectives', 'json'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => {
                      setInspectorTab(tab);
                      setInspectorSearch('');
                      setExpandedRowId(null);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold capitalize transition-all cursor-pointer ${
                      inspectorTab === tab
                        ? 'bg-[#263C7D] text-white shadow-sm'
                        : 'text-gray-500 hover:text-gray-800'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="flex gap-2 items-center flex-1 md:max-w-xs justify-end">
                {inspectorTab !== 'json' && (
                  <input
                    type="text"
                    placeholder={`Search ${inspectorTab}...`}
                    value={inspectorSearch}
                    onChange={(e) => setInspectorSearch(e.target.value)}
                    className="w-full text-xs font-semibold px-3 py-1.5 border border-gray-200 rounded-xl focus:outline-none focus:border-[#7C5CFC]"
                  />
                )}
                <button
                  onClick={fetchDb}
                  disabled={isDbLoading}
                  className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-[#263C7D] text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                >
                  {isDbLoading ? 'Refreshing...' : '🔄 Refresh'}
                </button>
                {inspectorTab === 'json' && (
                  <button
                    onClick={handleCopyJson}
                    className="px-3 py-1.5 bg-[#4CAF7D] hover:bg-[#3d9162] text-white text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer flex-shrink-0"
                  >
                    {copySuccess ? 'Copied! ✓' : '📋 Copy All'}
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Data Listing Container */}
            <div className="flex-1 overflow-y-auto bg-gray-50/50 p-4 md:p-6">
              {dbError && (
                <div className="text-center py-8 text-red-500 font-bold bg-red-50 rounded-2xl border border-red-100">
                  ⚠️ {dbError}
                </div>
              )}

              {isDbLoading && !dbData && (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                  <div className="w-8 h-8 border-3 border-[#7C5CFC]/35 border-t-[#7C5CFC] rounded-full animate-spin" />
                  <p className="text-xs text-gray-500 font-bold">Querying local database snapshot...</p>
                </div>
              )}

              {!isDbLoading && dbData && (
                <>
                  {inspectorTab === 'json' && (
                    <pre className="p-4 bg-gray-900 text-[#a6e22e] text-[11px] font-mono rounded-2xl overflow-x-auto shadow-inner select-text h-full leading-normal">
                      {JSON.stringify(dbData, null, 2)}
                    </pre>
                  )}

                  {inspectorTab === 'users' && (
                    <div className="space-y-3">
                      {(dbData.users || [])
                        .filter((u: any) =>
                          u.username.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                          u.id.includes(inspectorSearch)
                        )
                        .map((u: any) => {
                          const isExpanded = expandedRowId === u.id;
                          return (
                            <div key={u.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
                              <div
                                onClick={() => setExpandedRowId(isExpanded ? null : u.id)}
                                className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50/50"
                              >
                                <div>
                                  <div className="font-bold text-[13.5px] text-[#232838] flex items-center gap-2">
                                    <span>👤</span> {u.username}
                                    <span className="text-[10px] bg-blue-50 text-blue-600 font-semibold px-2 py-0.5 rounded-full uppercase tracking-wider">{u.id}</span>
                                  </div>
                                  <p className="text-[10.5px] text-gray-400 mt-1">Joined: {new Date(u.createdAt).toLocaleString()}</p>
                                </div>
                                <div className="text-right flex items-center gap-4">
                                  <div>
                                    <div className="text-[11px] font-bold text-[#4CAF7D]">Streak: {u.progress?.streakDays || 0} days</div>
                                    <div className="text-[10px] text-gray-400 mt-0.5">Syllabus Topic: {u.onboarding?.topic || 'None yet'}</div>
                                  </div>
                                  <span className="text-gray-400 text-xs font-bold">{isExpanded ? '▲' : '▼'}</span>
                                </div>
                              </div>
                              {isExpanded && (
                                <div className="border-t border-gray-100 bg-gray-50 p-4 font-mono text-[10.5px] text-gray-700 space-y-2 select-text">
                                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                      <h4 className="font-bold text-[#263C7D] uppercase mb-1">Onboarding Details:</h4>
                                      <pre className="bg-white p-2 border border-gray-200/60 rounded-xl overflow-x-auto">
                                        {JSON.stringify(u.onboarding, null, 2)}
                                      </pre>
                                    </div>
                                    <div>
                                      <h4 className="font-bold text-[#263C7D] uppercase mb-1">Tutor Preferences:</h4>
                                      <pre className="bg-white p-2 border border-gray-200/60 rounded-xl overflow-x-auto">
                                        {JSON.stringify(u.tutorConfig, null, 2)}
                                      </pre>
                                    </div>
                                  </div>
                                  <div className="mt-2">
                                    <h4 className="font-bold text-[#263C7D] uppercase mb-1">Weekly Heatmap & Stats:</h4>
                                    <pre className="bg-white p-2 border border-gray-200/60 rounded-xl overflow-x-auto">
                                      {JSON.stringify(u.progress, null, 2)}
                                    </pre>
                                  </div>
                                  <div className="mt-2">
                                    <h4 className="font-bold text-[#263C7D] uppercase mb-1">Generated Course Modules ({u.modules?.length || 0}):</h4>
                                    <pre className="bg-white p-2 border border-gray-200/60 rounded-xl overflow-x-auto max-h-48 overflow-y-auto">
                                      {JSON.stringify(u.modules, null, 2)}
                                    </pre>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      {(dbData.users || []).filter((u: any) =>
                        u.username.toLowerCase().includes(inspectorSearch.toLowerCase()) || u.id.includes(inspectorSearch)
                      ).length === 0 && (
                        <div className="text-center py-8 text-gray-400 text-xs font-bold">No registered users matched your search.</div>
                      )}
                    </div>
                  )}

                  {inspectorTab === 'curricula' && (
                    <div className="space-y-3">
                      {(dbData.curricula || [])
                        .filter((c: any) =>
                          c.topic.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                          c.level.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                          c.id.includes(inspectorSearch)
                        )
                        .map((c: any) => (
                          <div key={c.id} className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm">
                            <div className="flex justify-between items-start">
                              <div>
                                <h4 className="font-bold text-sm text-[#232838] flex items-center gap-2">
                                  <span>🛣️</span> {c.topic}
                                  <span className="text-[9.5px] bg-emerald-50 text-emerald-600 font-extrabold px-2 py-0.5 rounded-full uppercase">{c.level}</span>
                                </h4>
                                <p className="text-xs text-gray-500 mt-1 font-medium">&quot;{c.goal}&quot;</p>
                                <div className="text-[10px] text-gray-400 mt-2 flex flex-wrap gap-x-4 gap-y-1">
                                  <span>👤 User ID: {c.userId || 'Guest'}</span>
                                  <span>⏰ Commit: {c.minutes_per_day} min/day</span>
                                  <span>📅 Created: {new Date(c.created_at).toLocaleString()}</span>
                                </div>
                              </div>
                              <span className="text-[10px] text-gray-400 font-mono bg-gray-50 px-2 py-1 rounded border border-gray-100">{c.id}</span>
                            </div>
                          </div>
                        ))}
                      {(dbData.curricula || []).filter((c: any) =>
                        c.topic.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                        c.level.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                        c.id.includes(inspectorSearch)
                      ).length === 0 && (
                        <div className="text-center py-8 text-gray-400 text-xs font-bold">No curriculum records matched your search.</div>
                      )}
                    </div>
                  )}

                  {inspectorTab === 'modules' && (
                    <div className="space-y-3">
                      {(dbData.modules || [])
                        .filter((m: any) =>
                          m.title.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                          m.summary.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                          m.id.includes(inspectorSearch)
                        )
                        .map((m: any) => {
                          const isExpanded = expandedRowId === m.id;
                          return (
                            <div key={m.id} className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
                              <div
                                onClick={() => setExpandedRowId(isExpanded ? null : m.id)}
                                className="p-4 flex items-center justify-between cursor-pointer hover:bg-gray-50/50"
                              >
                                <div className="flex-1 min-w-0 pr-4">
                                  <h4 className="font-bold text-[13.5px] text-[#232838] truncate flex items-center gap-2">
                                    <span>🧩</span> {m.title}
                                    <span className="text-[9.5px] bg-amber-50 text-amber-600 font-bold px-2 py-0.5 rounded-full">Idx: {m.order_index}</span>
                                  </h4>
                                  <p className="text-[11px] text-gray-500 mt-1 truncate">{m.summary}</p>
                                </div>
                                <div className="flex items-center gap-3.5 flex-shrink-0">
                                  <span className="text-[10.5px] font-bold text-gray-400">{m.est_minutes} mins</span>
                                  <span className="text-gray-400 text-xs">{isExpanded ? '▲' : '▼'}</span>
                                </div>
                              </div>
                              {isExpanded && (
                                <div className="border-t border-gray-100 bg-gray-50 p-4 font-mono text-[10.5px] text-gray-700 space-y-2 select-text">
                                  <div>
                                    <span className="font-bold text-[#263C7D] uppercase">Curriculum ID:</span> {m.curriculum_id}
                                  </div>
                                  <div>
                                    <span className="font-bold text-[#263C7D] uppercase">Skills Gained:</span> {m.skills_gained?.join(', ') || 'None'}
                                  </div>
                                  <div>
                                    <span className="font-bold text-[#263C7D] uppercase">Detailed Outline:</span>
                                    <p className="font-sans text-[11.5px] mt-1 bg-white p-2.5 rounded-xl border border-gray-200/60 leading-relaxed text-[#374151]">
                                      {m.detailed_what_to_learn}
                                    </p>
                                  </div>
                                  <div>
                                    <span className="font-bold text-[#263C7D] uppercase">Lessons List ({m.lessons_list?.length || 0}):</span>
                                    <ul className="list-disc list-inside mt-1 bg-white p-2 rounded-xl border border-gray-200/60 font-sans text-xs text-gray-600 space-y-1">
                                      {m.lessons_list?.map((lesson: string, i: number) => (
                                        <li key={i}>{lesson}</li>
                                      ))}
                                    </ul>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      {(dbData.modules || []).filter((m: any) =>
                        m.title.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                        m.summary.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                        m.id.includes(inspectorSearch)
                      ).length === 0 && (
                        <div className="text-center py-8 text-gray-400 text-xs font-bold">No course modules matched your search.</div>
                      )}
                    </div>
                  )}

                  {inspectorTab === 'objectives' && (
                    <div className="space-y-3">
                      {(dbData.learning_objectives || [])
                        .filter((o: any) =>
                          o.text.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                          o.measurable_criteria.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                          o.id.includes(inspectorSearch)
                        )
                        .map((o: any) => (
                          <div key={o.id} className="bg-white border border-gray-100 p-4 rounded-2xl shadow-sm">
                            <div className="flex justify-between items-start">
                              <div className="flex-1 pr-4">
                                <span className="text-[10px] bg-indigo-50 text-indigo-600 font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wide">
                                  {o.assessment_type || 'Multiple Choice'}
                                </span>
                                <h4 className="font-bold text-[13px] text-[#232838] mt-2 leading-snug">🎯 {o.text}</h4>
                                <div className="mt-2.5 bg-gray-50/50 p-2.5 rounded-xl border border-gray-100 text-[11px] text-gray-600 leading-normal">
                                  <span className="font-extrabold text-gray-400 text-[10px] block mb-0.5">CRITERIA:</span>
                                  {o.measurable_criteria}
                                </div>
                                <div className="text-[10px] text-gray-400 mt-2">
                                  📦 Module ID: {o.module_id}
                                </div>
                              </div>
                              <span className="text-[9.5px] font-mono text-gray-400 bg-gray-50 px-2 py-1 rounded border border-gray-100 flex-shrink-0">{o.id}</span>
                            </div>
                          </div>
                        ))}
                      {(dbData.learning_objectives || []).filter((o: any) =>
                        o.text.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                        o.measurable_criteria.toLowerCase().includes(inspectorSearch.toLowerCase()) ||
                        o.id.includes(inspectorSearch)
                      ).length === 0 && (
                        <div className="text-center py-8 text-gray-400 text-xs font-bold">No learning objectives matched your search.</div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex items-center justify-between flex-shrink-0">
              <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Nova Admin Suite v1.1</p>
              <button
                onClick={() => setShowDbInspector(false)}
                className="px-5 py-2 bg-[#232838] hover:bg-[#2e3447] text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sign Out */}
      <button
        onClick={onSignOut}
        className="w-full text-center font-bold text-sm text-[#C24A4A] mt-8 py-4 bg-white rounded-2xl shadow-sm border border-gray-100 hover:bg-red-50/50 active:scale-98 transition-all cursor-pointer"
      >
        Sign Out of Account
      </button>
      </div>
    </div>
  );
}
