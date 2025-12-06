'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSession } from '@/lib/api';
import type { SessionConfig } from '@/types';

export default function HomePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [config, setConfig] = useState<SessionConfig>({
    case_name: 'State v. Johnson - Armed Robbery',
    user_side: 'prosecution',
    witness_personality: 'evasive',
    witness_truthfulness: 'partially_deceptive',
    memory_quality: 0.7,
    hostility_level: 0.5,
    background_facts: 'Witness claims to have seen the defendant at the scene. Under questioning, may reveal inconsistencies about timing and visibility.',
    judge_mode: 'balanced_realist',
    opposing_style: 'polished_tactician',
  });

  const startTrial = async () => {
    setLoading(true);
    try {
      const sessionId = await createSession(config);
      router.push(`/trial/${sessionId}`);
    } catch (error) {
      console.error('Failed to create session:', error);
      alert('Failed to start trial. Please check backend connection.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800 text-white">
      <div className="max-w-4xl mx-auto p-8">
        <header className="mb-12 text-center">
          <h1 className="text-5xl font-bold mb-4">Trial Simulation</h1>
          <p className="text-xl text-slate-300">
            AI-Powered Cross-Examination Training
          </p>
        </header>

        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-8 border border-white/20">
          <h2 className="text-2xl font-bold mb-6">Configure Your Trial</h2>

          <div className="space-y-6">
            {/* Case Name */}
            <div>
              <label className="block text-sm font-medium mb-2">Case Name</label>
              <input
                type="text"
                value={config.case_name}
                onChange={(e) => setConfig({ ...config, case_name: e.target.value })}
                className="w-full px-4 py-2 rounded bg-white/10 border border-white/20 focus:outline-none focus:border-blue-400"
              />
            </div>

            {/* User Side */}
            <div>
              <label className="block text-sm font-medium mb-2">Your Role</label>
              <select
                value={config.user_side}
                onChange={(e) => setConfig({ ...config, user_side: e.target.value as 'defense' | 'prosecution' })}
                className="w-full px-4 py-2 rounded bg-white/10 border border-white/20 focus:outline-none focus:border-blue-400"
              >
                <option value="prosecution">Prosecution</option>
                <option value="defense">Defense</option>
              </select>
            </div>

            {/* Witness Personality */}
            <div>
              <label className="block text-sm font-medium mb-2">Witness Personality</label>
              <select
                value={config.witness_personality}
                onChange={(e) => setConfig({ ...config, witness_personality: e.target.value })}
                className="w-full px-4 py-2 rounded bg-white/10 border border-white/20 focus:outline-none focus:border-blue-400"
              >
                <option value="evasive">Evasive</option>
                <option value="cooperative">Cooperative</option>
                <option value="arrogant">Arrogant</option>
                <option value="nervous">Nervous</option>
                <option value="rehearsed">Rehearsed</option>
              </select>
            </div>

            {/* Witness Truthfulness */}
            <div>
              <label className="block text-sm font-medium mb-2">Witness Truthfulness</label>
              <select
                value={config.witness_truthfulness}
                onChange={(e) => setConfig({ ...config, witness_truthfulness: e.target.value as any })}
                className="w-full px-4 py-2 rounded bg-white/10 border border-white/20 focus:outline-none focus:border-blue-400"
              >
                <option value="honest">Honest</option>
                <option value="partially_deceptive">Partially Deceptive</option>
                <option value="fully_deceptive">Fully Deceptive</option>
              </select>
            </div>

            {/* Judge Mode */}
            <div>
              <label className="block text-sm font-medium mb-2">Judge Style</label>
              <select
                value={config.judge_mode}
                onChange={(e) => setConfig({ ...config, judge_mode: e.target.value })}
                className="w-full px-4 py-2 rounded bg-white/10 border border-white/20 focus:outline-none focus:border-blue-400"
              >
                <option value="strict_procedural">Strict Procedural</option>
                <option value="balanced_realist">Balanced Realist</option>
                <option value="lenient_flow">Lenient Flow</option>
              </select>
            </div>

            {/* Opposing Counsel */}
            <div>
              <label className="block text-sm font-medium mb-2">Opposing Counsel Style</label>
              <select
                value={config.opposing_style}
                onChange={(e) => setConfig({ ...config, opposing_style: e.target.value })}
                className="w-full px-4 py-2 rounded bg-white/10 border border-white/20 focus:outline-none focus:border-blue-400"
              >
                <option value="aggressive_bulldog">Aggressive Bulldog</option>
                <option value="polished_tactician">Polished Tactician</option>
                <option value="underqualified_rookie">Underqualified Rookie</option>
              </select>
            </div>

            {/* Background Facts */}
            <div>
              <label className="block text-sm font-medium mb-2">Background Facts</label>
              <textarea
                value={config.background_facts}
                onChange={(e) => setConfig({ ...config, background_facts: e.target.value })}
                rows={4}
                className="w-full px-4 py-2 rounded bg-white/10 border border-white/20 focus:outline-none focus:border-blue-400 resize-none"
                placeholder="Enter the witness background and case facts..."
              />
            </div>

            {/* Start Button */}
            <button
              onClick={startTrial}
              disabled={loading}
              className="w-full py-4 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed rounded-lg font-semibold text-lg transition-colors"
            >
              {loading ? 'Starting Trial...' : 'Begin Cross-Examination'}
            </button>
          </div>
        </div>

        <footer className="mt-12 text-center text-slate-400 text-sm">
          <p>Powered by Google Gemini 2.5 Flash • Built for trial attorneys</p>
        </footer>
      </div>
    </div>
  );
}
