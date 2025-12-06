'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getVerdict } from '@/lib/api';
import type { VerdictResponse } from '@/types';

export default function ResultsPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;

  const [results, setResults] = useState<VerdictResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) return;

    const fetchResults = async () => {
      try {
        const data = await getVerdict(sessionId);
        setResults(data);
      } catch (err) {
        console.error('Failed to fetch verdict:', err);
        setError('Failed to calculate verdict. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [sessionId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center">
          <div className="flex gap-2 mb-4 justify-center">
            <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Jury Deliberating...</h2>
          <p className="text-slate-400">Analyzing your performance and calculating the verdict</p>
        </div>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-red-400 mb-4">Error</h2>
          <p className="text-slate-300 mb-6">{error || 'No results available'}</p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const { verdict, coaching } = results;

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      <div className="max-w-6xl mx-auto p-8">
        {/* Header */}
        <header className="mb-12 text-center">
          <h1 className="text-4xl font-bold mb-2">Trial Results</h1>
          <p className="text-slate-400">Session: {sessionId.slice(0, 8)}...</p>
        </header>

        {/* Verdict */}
        <div className="mb-8 bg-white/10 backdrop-blur-sm rounded-lg p-8 border border-white/20">
          <h2 className="text-3xl font-bold mb-6 text-center">Jury Verdict</h2>

          <div className="text-center mb-6">
            <div className={`inline-block px-8 py-4 rounded-lg font-bold text-3xl ${
              verdict.verdict === 'GUILTY'
                ? 'bg-red-600 text-white'
                : verdict.verdict === 'NOT GUILTY'
                ? 'bg-green-600 text-white'
                : 'bg-yellow-600 text-white'
            }`}>
              {verdict.verdict}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 text-center">
            <div className="bg-white/5 rounded-lg p-4">
              <div className="text-3xl font-bold text-red-400">{verdict.guilty_votes}</div>
              <div className="text-sm text-slate-400 mt-1">Guilty Votes</div>
            </div>
            <div className="bg-white/5 rounded-lg p-4">
              <div className="text-3xl font-bold text-green-400">{verdict.not_guilty_votes}</div>
              <div className="text-sm text-slate-400 mt-1">Not Guilty Votes</div>
            </div>
            <div className="bg-white/5 rounded-lg p-4">
              <div className="text-3xl font-bold text-blue-400">
                {(verdict.avg_persuasion * 100).toFixed(0)}%
              </div>
              <div className="text-sm text-slate-400 mt-1">Avg Persuasion</div>
            </div>
          </div>
        </div>

        {/* Coaching Feedback */}
        <div className="bg-white/10 backdrop-blur-sm rounded-lg p-8 border border-white/20">
          <h2 className="text-3xl font-bold mb-6">Expert Coaching Analysis</h2>

          {/* Skill Ratings */}
          <div className="mb-8">
            <h3 className="text-xl font-bold mb-4 text-blue-300">Skill Ratings</h3>
            <div className="grid grid-cols-2 gap-4">
              {Object.entries(coaching.skill_ratings).map(([skill, score]) => (
                <div key={skill} className="bg-white/5 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="capitalize text-slate-300">
                      {skill.replace(/_/g, ' ')}
                    </span>
                    <span className="text-2xl font-bold text-blue-400">{score}/10</span>
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        score >= 7 ? 'bg-green-500' : score >= 4 ? 'bg-yellow-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${(score / 10) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Sequence Analysis */}
          <div className="mb-8">
            <h3 className="text-xl font-bold mb-4 text-blue-300">Question Sequence Analysis</h3>
            <div className="bg-white/5 rounded-lg p-6">
              <p className="text-slate-200 whitespace-pre-wrap">{coaching.sequence_analysis}</p>
            </div>
          </div>

          {/* Missed Opportunities */}
          {coaching.missed_opportunities && coaching.missed_opportunities.length > 0 && (
            <div className="mb-8">
              <h3 className="text-xl font-bold mb-4 text-yellow-300">Missed Opportunities</h3>
              <div className="space-y-3">
                {coaching.missed_opportunities.map((opportunity, i) => (
                  <div key={i} className="bg-yellow-900/20 border border-yellow-700/50 rounded-lg p-4">
                    <p className="text-slate-200">{opportunity}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Rhetorical Mistakes */}
          {coaching.rhetorical_mistakes && coaching.rhetorical_mistakes.length > 0 && (
            <div className="mb-8">
              <h3 className="text-xl font-bold mb-4 text-red-300">Rhetorical Mistakes</h3>
              <div className="space-y-3">
                {coaching.rhetorical_mistakes.map((mistake, i) => (
                  <div key={i} className="bg-red-900/20 border border-red-700/50 rounded-lg p-4">
                    <p className="text-slate-200">{mistake}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Insights */}
          {coaching.key_insights && coaching.key_insights.length > 0 && (
            <div>
              <h3 className="text-xl font-bold mb-4 text-green-300">Key Insights</h3>
              <div className="space-y-3">
                {coaching.key_insights.map((insight, i) => (
                  <div key={i} className="bg-green-900/20 border border-green-700/50 rounded-lg p-4 flex items-start gap-3">
                    <div className="text-green-400 text-xl">✓</div>
                    <p className="text-slate-200 flex-1">{insight}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="mt-8 flex gap-4 justify-center">
          <button
            onClick={() => router.push('/')}
            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors"
          >
            Start New Trial
          </button>
        </div>
      </div>
    </div>
  );
}
