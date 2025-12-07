'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { getVerdict } from '@/lib/api';
import { VerdictResponse, Verdict, Coaching } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';

function ResultsContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session');

  const [results, setResults] = useState<VerdictResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setError('No session ID provided');
      setLoading(false);
      return;
    }

    getVerdict(sessionId)
      .then((data: VerdictResponse) => {
        setResults(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Failed to load results');
        setLoading(false);
      });
  }, [sessionId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-pulse text-2xl font-semibold mb-2">Calculating Verdict...</div>
          <p className="text-muted-foreground">Analyzing jury deliberation and performance metrics</p>
        </div>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="text-destructive">Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p>{error || 'No results available'}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { verdict, coaching } = results;
  const isGuilty = verdict.verdict === 'GUILTY';
  const totalVotes = verdict.guilty_votes + verdict.not_guilty_votes;
  const persuasionPercentage = Math.round(verdict.avg_persuasion * 100);

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">Trial Results</h1>
          <p className="text-muted-foreground">Performance analysis and coaching feedback</p>
        </div>

        {/* Verdict Card */}
        <Card className="border-2">
          <CardHeader>
            <CardTitle className="text-2xl">Jury Verdict</CardTitle>
            <CardDescription>Final decision based on jury deliberation</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Badge
                  variant={isGuilty ? "destructive" : "default"}
                  className="text-2xl px-6 py-2 font-bold"
                >
                  {verdict.verdict}
                </Badge>
              </div>
              <div className="text-right">
                <div className="text-3xl font-bold">
                  {verdict.guilty_votes} - {verdict.not_guilty_votes}
                </div>
                <div className="text-sm text-muted-foreground">
                  {totalVotes > 0 ? `${Math.round((verdict.guilty_votes / totalVotes) * 100)}% voted guilty` : 'No votes'}
                </div>
              </div>
            </div>

            <Separator />

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">Average Persuasion</span>
                <span className="font-bold">{persuasionPercentage}%</span>
              </div>
              <Progress value={persuasionPercentage} className="h-2" />
            </div>
          </CardContent>
        </Card>

        {/* Coaching Feedback */}
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Coaching Feedback</CardTitle>
            <CardDescription>Expert analysis of your trial performance</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Sequence Analysis */}
            <div className="space-y-2">
              <h3 className="text-lg font-semibold">Sequence Analysis</h3>
              <p className="text-sm leading-relaxed text-foreground/90">
                {coaching.sequence_analysis}
              </p>
            </div>

            <Separator />

            {/* Skill Ratings */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold">Skill Assessment</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {Object.entries(coaching.skill_ratings).map(([skill, rating]) => {
                  const percentage = (rating.score / 10) * 100;
                  const skillLabel = skill
                    .split('_')
                    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
                    .join(' ');

                  return (
                    <div key={skill} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">{skillLabel}</span>
                        <span className="font-bold">{rating.score}/10</span>
                      </div>
                      <Progress value={percentage} className="h-2" />
                      {rating.justification && (
                        <p className="text-xs text-muted-foreground">{rating.justification}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <Separator />

            {/* Strengths */}
            {coaching.strengths && coaching.strengths.length > 0 && (
              <>
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-green-600">What You Did Well</h3>
                  <div className="space-y-3">
                    {coaching.strengths.map((strength, index) => (
                      <div key={index} className="p-3 bg-green-50 border border-green-200 rounded-md space-y-2">
                        <p className="text-sm font-medium">{strength.what}</p>
                        <p className="text-xs text-muted-foreground"><strong>Why:</strong> {strength.why}</p>
                        <p className="text-xs text-muted-foreground"><strong>Impact:</strong> {strength.impact}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Critical Weaknesses */}
            {coaching.critical_weaknesses && coaching.critical_weaknesses.length > 0 && (
              <>
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-red-600">Critical Areas for Improvement</h3>
                  <div className="space-y-3">
                    {coaching.critical_weaknesses.map((weakness, index) => (
                      <div key={index} className="p-3 bg-red-50 border border-red-200 rounded-md space-y-2">
                        <p className="text-sm font-medium">{weakness.what}</p>
                        <p className="text-xs text-muted-foreground"><strong>Why it hurt:</strong> {weakness.why}</p>
                        <p className="text-xs text-muted-foreground"><strong>How to fix:</strong> {weakness.how_to_fix}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Missed Opportunities */}
            {coaching.missed_opportunities && coaching.missed_opportunities.length > 0 && (
              <>
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">Missed Opportunities</h3>
                  <div className="space-y-3">
                    {coaching.missed_opportunities.map((opportunity, index) => (
                      <div key={index} className="p-3 bg-yellow-50 border border-yellow-200 rounded-md space-y-2">
                        <p className="text-sm font-medium">{opportunity.opportunity}</p>
                        <p className="text-xs text-muted-foreground"><strong>Why it mattered:</strong> {opportunity.why_it_mattered}</p>
                        <p className="text-xs text-muted-foreground"><strong>How to exploit:</strong> {opportunity.how_to_exploit}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Rhetorical Mistakes */}
            {coaching.rhetorical_mistakes && coaching.rhetorical_mistakes.length > 0 && (
              <>
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold">Rhetorical Mistakes</h3>
                  <div className="space-y-3">
                    {coaching.rhetorical_mistakes.map((mistake, index) => (
                      <div key={index} className="p-3 bg-orange-50 border border-orange-200 rounded-md space-y-2">
                        <p className="text-sm font-medium">{mistake.mistake}</p>
                        <p className="text-xs text-muted-foreground"><strong>Why problematic:</strong> {mistake.why_problematic}</p>
                        <p className="text-xs text-muted-foreground"><strong>Better approach:</strong> {mistake.better_approach}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <Separator />
              </>
            )}

            {/* Key Insights */}
            {coaching.key_insights && coaching.key_insights.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-lg font-semibold">Key Insights</h3>
                <ul className="space-y-2">
                  {coaching.key_insights.map((insight, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <span className="text-primary mt-1">✓</span>
                      <span className="text-sm leading-relaxed flex-1 font-medium">{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-4 justify-center pb-8">
          <button
            onClick={() => window.location.href = '/'}
            className="px-6 py-3 bg-primary text-primary-foreground rounded-md font-medium hover:bg-primary/90 transition-colors"
          >
            Start New Trial
          </button>
          <button
            onClick={() => window.print()}
            className="px-6 py-3 border border-input bg-background rounded-md font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
          >
            Print Results
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-2xl font-semibold">Loading...</div>
      </div>
    }>
      <ResultsContent />
    </Suspense>
  );
}
