'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getVerdict } from '@/lib/api';
import type { VerdictResponse } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';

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
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
        <div className="text-center space-y-6">
          <div className="flex gap-2 mb-4 justify-center">
            <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-4 h-4 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <h2 className="text-3xl font-bold text-white">Jury Deliberating...</h2>
          <p className="text-slate-400 max-w-md">Analyzing your performance and calculating the verdict</p>
        </div>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
        <Card className="max-w-md p-8 bg-slate-900/50 border-slate-700 text-center space-y-4">
          <h2 className="text-2xl font-bold text-red-400">Error</h2>
          <p className="text-slate-300">{error || 'No results available'}</p>
          <Button onClick={() => router.push('/')} className="w-full">
            Back to Home
          </Button>
        </Card>
      </div>
    );
  }

  const { verdict, coaching } = results;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      <div className="container max-w-6xl mx-auto px-4 py-12">
        {/* Header */}
        <header className="mb-10 text-center space-y-2">
          <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
            Trial Results
          </h1>
          <p className="text-slate-400">
            Session ID: <span className="font-mono">{sessionId.slice(0, 12)}...</span>
          </p>
        </header>

        {/* Verdict Card */}
        <Card className="mb-8 bg-slate-900/50 border-slate-700 backdrop-blur-sm">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl text-white">Jury Verdict</CardTitle>
            <CardDescription>The jury has reached a decision</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center">
              <Badge
                variant={
                  verdict.verdict === 'GUILTY'
                    ? 'destructive'
                    : verdict.verdict === 'NOT GUILTY'
                    ? 'default'
                    : 'outline'
                }
                className={`px-8 py-4 text-2xl font-bold ${
                  verdict.verdict === 'GUILTY'
                    ? 'bg-red-600 hover:bg-red-700'
                    : verdict.verdict === 'NOT GUILTY'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-yellow-600 hover:bg-yellow-700'
                }`}
              >
                {verdict.verdict}
              </Badge>
            </div>

            <Separator className="bg-slate-700/50" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-slate-800/50 border-slate-700 text-center p-6">
                <div className="text-4xl font-bold text-red-400 mb-2">
                  {verdict.guilty_votes}
                </div>
                <div className="text-sm text-slate-400">Guilty Votes</div>
              </Card>
              <Card className="bg-slate-800/50 border-slate-700 text-center p-6">
                <div className="text-4xl font-bold text-emerald-400 mb-2">
                  {verdict.not_guilty_votes}
                </div>
                <div className="text-sm text-slate-400">Not Guilty Votes</div>
              </Card>
              <Card className="bg-slate-800/50 border-slate-700 text-center p-6">
                <div className="text-4xl font-bold text-blue-400 mb-2">
                  {(verdict.avg_persuasion * 100).toFixed(0)}%
                </div>
                <div className="text-sm text-slate-400">Avg Persuasion</div>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Coaching Feedback */}
        <Card className="bg-slate-900/50 border-slate-700 backdrop-blur-sm">
          <CardHeader>
            <CardTitle className="text-3xl text-white">Expert Coaching Analysis</CardTitle>
            <CardDescription>Detailed breakdown of your performance</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            {/* Skill Ratings */}
            <div>
              <h3 className="text-xl font-semibold mb-4 text-blue-300">Skill Ratings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(coaching.skill_ratings).map(([skill, score]) => (
                  <Card key={skill} className="bg-slate-800/50 border-slate-700 p-4">
                    <div className="flex justify-between items-center mb-3">
                      <span className="capitalize text-slate-200 font-medium">
                        {skill.replace(/_/g, ' ')}
                      </span>
                      <Badge
                        variant={score >= 7 ? 'default' : score >= 4 ? 'outline' : 'destructive'}
                        className={
                          score >= 7
                            ? 'bg-emerald-600'
                            : score >= 4
                            ? 'bg-yellow-600'
                            : 'bg-red-600'
                        }
                      >
                        {score}/10
                      </Badge>
                    </div>
                    <Progress
                      value={(score / 10) * 100}
                      className="h-2"
                    />
                  </Card>
                ))}
              </div>
            </div>

            <Separator className="bg-slate-700/50" />

            {/* Sequence Analysis */}
            <div>
              <h3 className="text-xl font-semibold mb-4 text-blue-300">
                Question Sequence Analysis
              </h3>
              <Card className="bg-slate-800/50 border-slate-700 p-6">
                <p className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {coaching.sequence_analysis}
                </p>
              </Card>
            </div>

            {/* Missed Opportunities */}
            {coaching.missed_opportunities && coaching.missed_opportunities.length > 0 && (
              <>
                <Separator className="bg-slate-700/50" />
                <div>
                  <h3 className="text-xl font-semibold mb-4 text-yellow-300 flex items-center gap-2">
                    <span>⚠️</span> Missed Opportunities
                  </h3>
                  <div className="space-y-3">
                    {coaching.missed_opportunities.map((opportunity, i) => (
                      <Card
                        key={i}
                        className="bg-yellow-950/20 border-yellow-800/50 p-4 hover:bg-yellow-950/30 transition-colors"
                      >
                        <p className="text-slate-200 leading-relaxed">{opportunity}</p>
                      </Card>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Rhetorical Mistakes */}
            {coaching.rhetorical_mistakes && coaching.rhetorical_mistakes.length > 0 && (
              <>
                <Separator className="bg-slate-700/50" />
                <div>
                  <h3 className="text-xl font-semibold mb-4 text-red-300 flex items-center gap-2">
                    <span>❌</span> Rhetorical Mistakes
                  </h3>
                  <div className="space-y-3">
                    {coaching.rhetorical_mistakes.map((mistake, i) => (
                      <Card
                        key={i}
                        className="bg-red-950/20 border-red-800/50 p-4 hover:bg-red-950/30 transition-colors"
                      >
                        <p className="text-slate-200 leading-relaxed">{mistake}</p>
                      </Card>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Key Insights */}
            {coaching.key_insights && coaching.key_insights.length > 0 && (
              <>
                <Separator className="bg-slate-700/50" />
                <div>
                  <h3 className="text-xl font-semibold mb-4 text-emerald-300 flex items-center gap-2">
                    <span>💡</span> Key Insights
                  </h3>
                  <div className="space-y-3">
                    {coaching.key_insights.map((insight, i) => (
                      <Card
                        key={i}
                        className="bg-emerald-950/20 border-emerald-800/50 p-4 hover:bg-emerald-950/30 transition-colors"
                      >
                        <div className="flex items-start gap-3">
                          <span className="text-emerald-400 text-xl shrink-0">✓</span>
                          <p className="text-slate-200 flex-1 leading-relaxed">{insight}</p>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="mt-10 flex gap-4 justify-center">
          <Button
            onClick={() => router.push('/')}
            size="lg"
            className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
          >
            Start New Trial
          </Button>
        </div>
      </div>
    </div>
  );
}
