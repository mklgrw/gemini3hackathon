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
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center space-y-8">
          <div className="flex gap-2 mb-6 justify-center">
            <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="w-2 h-2 bg-white/60 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <h2 className="text-2xl font-light text-white tracking-wide">Jury Deliberating</h2>
          <div className="h-px w-16 mx-auto bg-white/20" />
          <p className="text-neutral-500 max-w-md text-sm font-light">Analyzing your performance and calculating the verdict</p>
        </div>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Card className="max-w-md p-8 bg-neutral-950/50 border-white/10 text-center space-y-6">
          <h2 className="text-2xl font-light text-white tracking-wide">Error</h2>
          <p className="text-neutral-400 text-sm">{error || 'No results available'}</p>
          <Button onClick={() => router.push('/')} className="w-full bg-white hover:bg-neutral-100 text-black">
            Back to Home
          </Button>
        </Card>
      </div>
    );
  }

  const { verdict, coaching } = results;

  return (
    <div className="min-h-screen bg-black">
      <div className="container max-w-5xl mx-auto px-6 py-16">
        {/* Header */}
        <header className="mb-16 text-center space-y-4">
          <h1 className="text-5xl md:text-6xl font-light text-white tracking-tight">
            Trial Results
          </h1>
          <div className="h-px w-16 mx-auto bg-white/20" />
          <p className="text-neutral-500 text-xs uppercase tracking-wider">
            Session <span className="font-mono">{sessionId.slice(0, 12)}...</span>
          </p>
        </header>

        {/* Verdict Card */}
        <Card className="mb-12 bg-neutral-950/50 border-white/10 backdrop-blur-sm shadow-premium-lg">
          <CardHeader className="text-center border-b border-white/5 pb-8">
            <CardTitle className="text-2xl font-light text-white tracking-wide mb-2">Jury Verdict</CardTitle>
            <CardDescription className="text-neutral-500 text-sm">The jury has reached a decision</CardDescription>
          </CardHeader>
          <CardContent className="space-y-8 pt-8">
            <div className="text-center">
              <Badge
                variant="outline"
                className="px-10 py-4 text-3xl font-light tracking-wide border-white/20 hover:border-white/30"
              >
                {verdict.verdict}
              </Badge>
            </div>

            <Separator className="bg-white/5" />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-black/50 border-white/10 text-center p-8 shadow-premium">
                <div className="text-5xl font-light text-white mb-3">
                  {verdict.guilty_votes}
                </div>
                <div className="text-xs text-neutral-500 uppercase tracking-wider">Guilty Votes</div>
              </Card>
              <Card className="bg-black/50 border-white/10 text-center p-8 shadow-premium">
                <div className="text-5xl font-light text-white mb-3">
                  {verdict.not_guilty_votes}
                </div>
                <div className="text-xs text-neutral-500 uppercase tracking-wider">Not Guilty Votes</div>
              </Card>
              <Card className="bg-black/50 border-white/10 text-center p-8 shadow-premium">
                <div className="text-5xl font-light text-white mb-3">
                  {(verdict.avg_persuasion * 100).toFixed(0)}%
                </div>
                <div className="text-xs text-neutral-500 uppercase tracking-wider">Avg Persuasion</div>
              </Card>
            </div>
          </CardContent>
        </Card>

        {/* Coaching Feedback */}
        <Card className="bg-neutral-950/50 border-white/10 backdrop-blur-sm shadow-premium-lg">
          <CardHeader className="border-b border-white/5 pb-6">
            <CardTitle className="text-2xl font-light text-white tracking-wide">Elite Trial Attorney Feedback</CardTitle>
            <CardDescription className="text-neutral-500 text-sm">Comprehensive analysis from an expert perspective</CardDescription>
          </CardHeader>
          <CardContent className="space-y-10 pt-8">
            {/* Strengths */}
            {coaching.strengths && coaching.strengths.length > 0 && (
              <>
                <div>
                  <h3 className="text-sm font-light mb-6 text-neutral-300 uppercase tracking-wider flex items-center gap-2">
                    <span className="text-green-500">✓</span> What You Did Well
                  </h3>
                  <div className="space-y-4">
                    {coaching.strengths.map((strength, i) => (
                      <Card
                        key={i}
                        className="bg-green-950/20 border-green-500/20 p-6 hover:border-green-500/30 transition-all shadow-premium"
                      >
                        <div className="space-y-3">
                          <div>
                            <span className="text-xs text-green-400 uppercase tracking-wider font-light">What</span>
                            <p className="text-neutral-100 leading-relaxed font-light mt-1">{strength.what}</p>
                          </div>
                          <div>
                            <span className="text-xs text-green-400 uppercase tracking-wider font-light">Why It Worked</span>
                            <p className="text-neutral-300 leading-relaxed font-light text-sm mt-1">{strength.why}</p>
                          </div>
                          <div>
                            <span className="text-xs text-green-400 uppercase tracking-wider font-light">Impact</span>
                            <p className="text-neutral-300 leading-relaxed font-light text-sm mt-1">{strength.impact}</p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
                <Separator className="bg-white/5" />
              </>
            )}

            {/* Critical Weaknesses */}
            {coaching.critical_weaknesses && coaching.critical_weaknesses.length > 0 && (
              <>
                <div>
                  <h3 className="text-sm font-light mb-6 text-neutral-300 uppercase tracking-wider flex items-center gap-2">
                    <span className="text-red-500">!</span> Critical Areas for Improvement
                  </h3>
                  <div className="space-y-4">
                    {coaching.critical_weaknesses.map((weakness, i) => (
                      <Card
                        key={i}
                        className="bg-red-950/20 border-red-500/20 p-6 hover:border-red-500/30 transition-all shadow-premium"
                      >
                        <div className="space-y-3">
                          <div>
                            <span className="text-xs text-red-400 uppercase tracking-wider font-light">What Went Wrong</span>
                            <p className="text-neutral-100 leading-relaxed font-light mt-1">{weakness.what}</p>
                          </div>
                          <div>
                            <span className="text-xs text-red-400 uppercase tracking-wider font-light">Why It Hurt Your Case</span>
                            <p className="text-neutral-300 leading-relaxed font-light text-sm mt-1">{weakness.why}</p>
                          </div>
                          <div>
                            <span className="text-xs text-red-400 uppercase tracking-wider font-light">How to Fix It</span>
                            <p className="text-neutral-300 leading-relaxed font-light text-sm mt-1">{weakness.how_to_fix}</p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
                <Separator className="bg-white/5" />
              </>
            )}

            {/* Skill Ratings */}
            <div>
              <h3 className="text-sm font-light mb-6 text-neutral-300 uppercase tracking-wider">Skill Ratings</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {Object.entries(coaching.skill_ratings).map(([skill, rating]) => (
                  <Card key={skill} className="bg-black/50 border-white/10 p-5 shadow-premium">
                    <div className="flex justify-between items-center mb-4">
                      <span className="capitalize text-white font-light text-sm">
                        {skill.replace(/_/g, ' ')}
                      </span>
                      <Badge
                        variant="outline"
                        className="border-white/20 font-light"
                      >
                        {rating.score}/10
                      </Badge>
                    </div>
                    <Progress
                      value={(rating.score / 10) * 100}
                      className="h-1.5 bg-neutral-900"
                    />
                    <p className="text-neutral-400 text-xs mt-3 font-light leading-relaxed">{rating.justification}</p>
                  </Card>
                ))}
              </div>
            </div>

            <Separator className="bg-white/5" />

            {/* Sequence Analysis */}
            <div>
              <h3 className="text-sm font-light mb-6 text-neutral-300 uppercase tracking-wider">
                Question Sequence Analysis
              </h3>
              <Card className="bg-black/50 border-white/10 p-6 shadow-premium">
                <p className="text-neutral-200 whitespace-pre-wrap leading-relaxed font-light">
                  {coaching.sequence_analysis}
                </p>
              </Card>
            </div>

            {/* Rhetorical Mistakes */}
            {coaching.rhetorical_mistakes && coaching.rhetorical_mistakes.length > 0 && (
              <>
                <Separator className="bg-white/5" />
                <div>
                  <h3 className="text-sm font-light mb-6 text-neutral-300 uppercase tracking-wider flex items-center gap-2">
                    Rhetorical Mistakes
                  </h3>
                  <div className="space-y-4">
                    {coaching.rhetorical_mistakes.map((mistake, i) => (
                      <Card
                        key={i}
                        className="bg-orange-950/20 border-orange-500/20 p-6 hover:border-orange-500/30 transition-all shadow-premium"
                      >
                        <div className="space-y-3">
                          <div>
                            <span className="text-xs text-orange-400 uppercase tracking-wider font-light">The Mistake</span>
                            <p className="text-neutral-100 leading-relaxed font-light mt-1">{mistake.mistake}</p>
                          </div>
                          <div>
                            <span className="text-xs text-orange-400 uppercase tracking-wider font-light">Why It's Problematic</span>
                            <p className="text-neutral-300 leading-relaxed font-light text-sm mt-1">{mistake.why_problematic}</p>
                          </div>
                          <div>
                            <span className="text-xs text-orange-400 uppercase tracking-wider font-light">Better Approach</span>
                            <p className="text-neutral-300 leading-relaxed font-light text-sm mt-1">{mistake.better_approach}</p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Missed Opportunities */}
            {coaching.missed_opportunities && coaching.missed_opportunities.length > 0 && (
              <>
                <Separator className="bg-white/5" />
                <div>
                  <h3 className="text-sm font-light mb-6 text-neutral-300 uppercase tracking-wider flex items-center gap-2">
                    Missed Opportunities
                  </h3>
                  <div className="space-y-4">
                    {coaching.missed_opportunities.map((opportunity, i) => (
                      <Card
                        key={i}
                        className="bg-yellow-950/20 border-yellow-500/20 p-6 hover:border-yellow-500/30 transition-all shadow-premium"
                      >
                        <div className="space-y-3">
                          <div>
                            <span className="text-xs text-yellow-400 uppercase tracking-wider font-light">What Was Missed</span>
                            <p className="text-neutral-100 leading-relaxed font-light mt-1">{opportunity.opportunity}</p>
                          </div>
                          <div>
                            <span className="text-xs text-yellow-400 uppercase tracking-wider font-light">Why It Mattered</span>
                            <p className="text-neutral-300 leading-relaxed font-light text-sm mt-1">{opportunity.why_it_mattered}</p>
                          </div>
                          <div>
                            <span className="text-xs text-yellow-400 uppercase tracking-wider font-light">How to Exploit It</span>
                            <p className="text-neutral-300 leading-relaxed font-light text-sm mt-1">{opportunity.how_to_exploit}</p>
                          </div>
                        </div>
                      </Card>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Key Insights */}
            {coaching.key_insights && coaching.key_insights.length > 0 && (
              <>
                <Separator className="bg-white/5" />
                <div>
                  <h3 className="text-sm font-light mb-6 text-neutral-300 uppercase tracking-wider flex items-center gap-2">
                    Key Insights
                  </h3>
                  <div className="space-y-3">
                    {coaching.key_insights.map((insight, i) => (
                      <Card
                        key={i}
                        className="bg-neutral-900/30 border-white/10 p-5 hover:border-white/20 transition-all shadow-premium"
                      >
                        <div className="flex items-start gap-3">
                          <span className="text-white text-lg shrink-0">→</span>
                          <p className="text-neutral-200 flex-1 leading-relaxed font-light text-sm">{insight}</p>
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
        <div className="mt-16 flex gap-4 justify-center">
          <Button
            onClick={() => router.push('/')}
            size="lg"
            className="bg-white hover:bg-neutral-100 text-black font-light tracking-wide px-12 h-14"
          >
            Start New Trial
          </Button>
        </div>
      </div>
    </div>
  );
}
