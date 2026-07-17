import React, { useState } from 'react';
import { motion } from 'motion/react';

interface AuthScreenProps {
  onAuthSuccess: (userData: {
    id: string;
    username: string;
    onboarding: any;
    tutorConfig: any;
    modules: any[];
    progress: any;
  }) => void;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: username.trim(),
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed.');
      }

      // Pass user payload back to App
      onAuthSuccess(data);
    } catch (err: any) {
      setError(err?.message || 'Server connection failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div id="authScreenContainer" className="min-h-screen w-full bg-[#F7F6F2] flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        id="authCard"
        className="w-full max-w-[380px] bg-white rounded-3xl p-6 shadow-xl border border-gray-100 flex flex-col"
      >
        {/* App Branding */}
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#263C7D] via-[#7C5CFC] to-[#C9BBFF] relative shadow-md mx-auto flex items-center justify-center text-xl text-white font-extrabold mb-3">
            ✦
          </div>
          <h1 className="font-display font-bold text-[22px] text-[#232838] tracking-tight">AI Curriculum Agent</h1>
          <p className="text-[12px] text-[#6E7280] mt-0.5">Your bespoke real-time learning workspace</p>
        </div>

        {/* Auth Mode Toggle */}
        <div className="bg-[#F3F4F6] p-1 rounded-xl flex items-center mb-1.5">
          <button
            id="loginTabButton"
            onClick={() => {
              setIsLogin(true);
              setError(null);
            }}
            className={`flex-1 py-2 text-[12px] font-bold rounded-lg transition-all ${
              isLogin ? 'bg-white text-[#263C7D] shadow-sm' : 'text-[#6E7280]'
            }`}
          >
            Sign In (Old User)
          </button>
          <button
            id="registerTabButton"
            onClick={() => {
              setIsLogin(false);
              setError(null);
            }}
            className={`flex-1 py-2 text-[12px] font-bold rounded-lg transition-all ${
              !isLogin ? 'bg-white text-[#263C7D] shadow-sm' : 'text-[#6E7280]'
            }`}
          >
            Create Account (New User)
          </button>
        </div>

        {/* Dynamic subtext to reinforce user onboarding flow */}
        <p className="text-[10.5px] text-center text-gray-400 mb-5 leading-tight italic px-1">
          {isLogin 
            ? "Log in to instantly restore your existing modules and continue your lessons."
            : "Sign up first, then customize your topic in the quick syllabus onboarding."
          }
        </p>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-extrabold text-[#6E7280] uppercase tracking-wider mb-1.5">
              Username
            </label>
            <input
              id="usernameInput"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. learner_nova"
              className="w-full bg-[#F9FAFB] border border-gray-200 rounded-xl px-4 py-2.5 text-[13px] text-[#232838] font-semibold focus:outline-none focus:border-[#7C5CFC] focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label className="block text-[11px] font-extrabold text-[#6E7280] uppercase tracking-wider mb-1.5">
              Password
            </label>
            <input
              id="passwordInput"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#F9FAFB] border border-gray-200 rounded-xl px-4 py-2.5 text-[13px] text-[#232838] font-semibold focus:outline-none focus:border-[#7C5CFC] focus:bg-white transition-colors"
            />
          </div>

          {error && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              id="authErrorMessage"
              className="text-[#C24A4A] text-[11.5px] font-bold text-center leading-tight bg-[#FEF2F2] p-2.5 rounded-xl border border-[#C24A4A]/10"
            >
              {error}
            </motion.p>
          )}

          <button
            id="authSubmitButton"
            type="submit"
            disabled={isLoading}
            className="w-full py-3 bg-gradient-to-r from-[#263C7D] to-[#7C5CFC] text-white text-[13px] font-bold rounded-xl shadow-md hover:opacity-95 active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoading ? (
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : isLogin ? (
              'Sign In ✦'
            ) : (
              'Register Account ✦'
            )}
          </button>
        </form>

        <div className="mt-5 text-center text-[10.5px] text-[#9CA3AF]">
          Passwords are secure-hashed locally using crypto algorithms.
        </div>
      </motion.div>
    </div>
  );
}
