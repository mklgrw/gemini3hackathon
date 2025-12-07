'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { connectToTrial, getSuggestedQuestions } from '@/lib/api';
import type { TrialMessage, TranscriptEntry, QuestionFeedback } from '@/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

export default function TrialPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;

  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [question, setQuestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [suggestedQuestions, setSuggestedQuestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [latestFeedback, setLatestFeedback] = useState<QuestionFeedback | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!sessionId) return;

    const ws = connectToTrial(sessionId, handleMessage);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnectionStatus('connected');
      console.log('WebSocket connected');
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
      setConnectionStatus('error');
    };

    ws.onclose = () => {
      console.log('WebSocket closed');
      setConnectionStatus('error');
    };

    return () => {
      ws.close();
    };
  }, [sessionId]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [transcript]);

  useEffect(() => {
    // Fetch initial suggestions when connected
    if (connectionStatus === 'connected') {
      fetchSuggestions();
    }
  }, [connectionStatus]);

  const fetchSuggestions = async () => {
    if (!sessionId) return;

    setLoadingSuggestions(true);
    try {
      const suggestions = await getSuggestedQuestions(sessionId);
      setSuggestedQuestions(suggestions);
    } catch (error) {
      console.error('Failed to fetch suggested questions:', error);
      setSuggestedQuestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleMessage = (msg: TrialMessage) => {
    const entries: TranscriptEntry[] = [];

    if (msg.objection) {
      entries.push({
        speaker: 'OPPOSING',
        content: `Objection! ${msg.objection.reason}`,
        timestamp: Date.now(),
      });
    }

    if (msg.judge_ruling) {
      entries.push({
        speaker: 'JUDGE',
        content: `${msg.judge_ruling.sustained ? 'Sustained' : 'Overruled'}. ${msg.judge_ruling.comment}`,
        timestamp: Date.now(),
      });
    }

    if (msg.witness_response) {
      entries.push({
        speaker: 'WITNESS',
        content: msg.witness_response,
        timestamp: Date.now(),
      });
    }

    if (msg.error) {
      entries.push({
        speaker: 'SYSTEM',
        content: `Error: ${msg.error}`,
        timestamp: Date.now(),
      });
    }

    setTranscript((prev) => [...prev, ...entries]);
    setIsLoading(false);

    // Store feedback if present
    if (msg.feedback) {
      setLatestFeedback(msg.feedback);
    }

    // Refresh suggestions after witness responds
    if (msg.witness_response) {
      fetchSuggestions();
    }
  };

  const askQuestion = (questionText?: string) => {
    const finalQuestion = questionText || question;
    if (!finalQuestion.trim() || !wsRef.current || isLoading) return;

    setTranscript((prev) => [
      ...prev,
      {
        speaker: 'USER',
        content: finalQuestion,
        timestamp: Date.now(),
      },
    ]);

    wsRef.current.send(JSON.stringify({ question: finalQuestion }));
    setQuestion('');
    setIsLoading(true);
  };

  const handleSuggestedQuestion = (suggestedQuestion: string) => {
    setQuestion(suggestedQuestion);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      askQuestion();
    }
  };

  const endTrial = () => {
    router.push(`/results/${sessionId}`);
  };

  const getSpeakerConfig = (speaker: string) => {
    const configs = {
      USER: {
        badge: 'You',
        badgeVariant: 'default' as const,
        cardClass: 'glass-strong border-l-2 border-l-blue-500/40 hover:border-l-blue-400/60 glow-blue',
        textClass: 'text-white',
        accentColor: 'bg-blue-500/20',
      },
      WITNESS: {
        badge: 'Witness',
        badgeVariant: 'outline' as const,
        cardClass: 'glass border-l-2 border-l-amber-500/40 hover:border-l-amber-400/60 glow-amber',
        textClass: 'text-neutral-100',
        accentColor: 'bg-amber-500/20',
      },
      JUDGE: {
        badge: 'Judge',
        badgeVariant: 'secondary' as const,
        cardClass: 'glass border-l-2 border-l-purple-500/40 hover:border-l-purple-400/60 glow-purple',
        textClass: 'text-white',
        accentColor: 'bg-purple-500/20',
      },
      OPPOSING: {
        badge: 'Opposing Counsel',
        badgeVariant: 'outline' as const,
        cardClass: 'glass-subtle border-l-2 border-l-red-500/40 hover:border-l-red-400/60 glow-red',
        textClass: 'text-neutral-200',
        accentColor: 'bg-red-500/20',
      },
      SYSTEM: {
        badge: 'System',
        badgeVariant: 'outline' as const,
        cardClass: 'glass-subtle border-l-2 border-l-neutral-500/40',
        textClass: 'text-neutral-400',
        accentColor: 'bg-neutral-500/20',
      },
    };
    return configs[speaker as keyof typeof configs] || configs.WITNESS;
  };

  if (connectionStatus === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Card className="max-w-md p-8 glass-strong text-center space-y-6 animate-scale-in">
          <div className="w-16 h-16 mx-auto rounded-full bg-red-500/20 flex items-center justify-center mb-4">
            <div className="text-3xl">⚠️</div>
          </div>
          <h1 className="text-2xl font-light text-white tracking-wide">Connection Error</h1>
          <p className="text-neutral-400 text-sm leading-relaxed">Failed to connect to the trial session. Please check your connection and try again.</p>
          <Button
            onClick={() => router.push('/')}
            className="w-full bg-white hover:bg-neutral-100 text-black transition-smooth hover-lift"
          >
            Back to Home
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-black">
      {/* Header */}
      <header className="glass-strong border-b border-white/10 px-4 md:px-6 py-5 relative overflow-hidden">
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-transparent to-purple-500/5 pointer-events-none" />

        <div className="flex items-center justify-between max-w-screen-2xl mx-auto relative">
          <div className="space-y-1.5">
            <h1 className="text-lg md:text-xl font-light text-white tracking-wide flex items-center gap-3">
              <span className="text-2xl">⚖️</span>
              Cross-Examination in Progress
            </h1>
            <p className="text-xs text-neutral-500 uppercase tracking-wider flex items-center gap-2">
              <span>Session</span>
              <span className="font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10">{sessionId.slice(0, 12)}...</span>
            </p>
          </div>
          <div className="flex items-center gap-3 md:gap-4">
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
              <div className={`h-2 w-2 rounded-full transition-all ${connectionStatus === 'connected' ? 'bg-green-400 shadow-[0_0_8px_rgba(74,222,128,0.6)] animate-glow' : 'bg-neutral-500'}`} />
              <span className="hidden sm:inline text-xs text-neutral-300 uppercase tracking-wider font-light">
                {connectionStatus === 'connected' ? 'Live' : 'Connecting'}
              </span>
            </div>
            <Button
              onClick={endTrial}
              variant="default"
              className="bg-white hover:bg-neutral-100 text-black text-sm font-light tracking-wide transition-smooth hover-lift shadow-lg"
            >
              End & Get Verdict
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Column: Transcript + Chat */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Transcript */}
          <div className="flex-1 overflow-y-auto px-4 md:px-8 py-8 scrollbar-thin">
            <div className="max-w-3xl mx-auto space-y-3 pb-8">
              {transcript.length === 0 && (
                <div className="text-center text-neutral-500 mt-32 space-y-4">
                  <div className="text-5xl mb-6">⚖</div>
                  <p className="text-base font-light text-neutral-400 tracking-wide">The courtroom is ready.</p>
                  <div className="h-px w-12 mx-auto bg-white/10" />
                  <p className="text-xs text-neutral-600 uppercase tracking-wider">Begin your cross-examination</p>
                </div>
              )}

              {transcript.map((entry, i) => {
                const config = getSpeakerConfig(entry.speaker);
                return (
                  <Card
                    key={i}
                    className={`p-5 ${config.cardClass} transition-smooth hover-lift animate-fade-in rounded-xl overflow-hidden relative group`}
                    style={{ animationDelay: `${Math.min(i * 50, 500)}ms` }}
                  >
                    {/* Gradient overlay on hover */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />

                    <div className="flex items-start gap-4 relative">
                      <Badge
                        variant={config.badgeVariant}
                        className={`mt-1 shrink-0 font-light text-xs uppercase tracking-wider ${config.accentColor} border-0 shadow-sm`}
                      >
                        {config.badge}
                      </Badge>
                      <div className={`flex-1 ${config.textClass} whitespace-pre-wrap leading-relaxed font-light`}>
                        {entry.content}
                      </div>
                    </div>
                  </Card>
                );
              })}

              {isLoading && (
                <div className="flex items-center gap-3 text-neutral-400 p-5 animate-fade-in">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 bg-blue-400/60 rounded-full animate-bounce shadow-[0_0_8px_rgba(96,165,250,0.4)]" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-purple-400/60 rounded-full animate-bounce shadow-[0_0_8px_rgba(192,132,252,0.4)]" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-amber-400/60 rounded-full animate-bounce shadow-[0_0_8px_rgba(251,191,36,0.4)]" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="text-xs font-light uppercase tracking-wider">Processing response</span>
                </div>
              )}

              <div ref={transcriptEndRef} />
            </div>
          </div>

          {/* Chat Section - Floating Design */}
          <div className="border-t border-white/10 glass-strong relative overflow-hidden">
            {/* Top gradient accent */}
            <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-blue-400/30 to-transparent" />

            <div className="px-4 md:px-8 py-5">
              {/* Suggested Questions */}
              {suggestedQuestions.length > 0 && (
                <div className="mb-5 space-y-3 max-w-3xl mx-auto animate-fade-in-up">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-light text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                      <span className="w-1 h-1 rounded-full bg-blue-400 animate-glow" />
                      Suggested Questions
                    </h3>
                    {loadingSuggestions && (
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-blue-400/40 border-t-blue-400" />
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {suggestedQuestions.map((suggestion, index) => (
                      <Card
                        key={index}
                        className="p-3.5 glass-subtle hover:glass cursor-pointer group transition-smooth hover-lift rounded-lg border-white/10 hover:border-blue-400/30"
                        onClick={() => handleSuggestedQuestion(suggestion)}
                      >
                        <p className="text-sm text-neutral-300 group-hover:text-white font-light leading-relaxed line-clamp-2 transition-colors">
                          {suggestion}
                        </p>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Input - Enhanced */}
              <div className="flex gap-3 items-end max-w-3xl mx-auto">
                <div className="flex-1 relative group">
                  <Textarea
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    onKeyDown={handleKeyPress}
                    className="w-full glass-strong text-white placeholder:text-neutral-500 focus-visible:ring-2 focus-visible:ring-blue-400/30 focus-visible:border-blue-400/50 resize-none min-h-[64px] max-h-[120px] font-light rounded-xl transition-smooth px-4 py-3.5 shadow-lg"
                    placeholder="Type your question to the witness... (Press Enter to send, Shift+Enter for new line)"
                    disabled={isLoading || connectionStatus !== 'connected'}
                  />
                  {/* Character count or helper text could go here */}
                </div>

                <Button
                  onClick={() => askQuestion()}
                  disabled={isLoading || !question.trim() || connectionStatus !== 'connected'}
                  size="lg"
                  className="bg-gradient-to-br from-white to-neutral-100 hover:from-neutral-50 hover:to-white text-black font-light tracking-wide h-[64px] px-8 disabled:opacity-40 disabled:cursor-not-allowed transition-smooth hover-lift shadow-lg rounded-xl"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <div className="h-4 w-4 animate-spin rounded-full border-2 border-black/20 border-t-black" />
                      Processing
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      Ask
                      <span className="text-lg">→</span>
                    </span>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <Separator orientation="vertical" className="bg-white/5" />

        {/* Feedback Panel - Right Side (Full Height) */}
        <div className="w-full md:w-[420px] glass-subtle p-6 flex flex-col border-l border-white/10 overflow-y-auto scrollbar-thin relative">
          {/* Gradient accent on left edge */}
          <div className="absolute left-0 top-0 bottom-0 w-px bg-gradient-to-b from-blue-400/20 via-purple-400/20 to-transparent" />

          <div className="space-y-5 relative">
            {/* Header */}
            <div className="space-y-2 pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-500/20 flex items-center justify-center">
                  <span className="text-lg">🎯</span>
                </div>
                <div>
                  <h2 className="text-sm font-light text-white uppercase tracking-wider">Coach Feedback</h2>
                  <p className="text-xs text-neutral-500 flex items-center gap-1.5">
                    <span className="w-1 h-1 rounded-full bg-blue-400/60" />
                    {transcript.filter(e => e.speaker === 'USER').length} questions asked
                  </p>
                </div>
              </div>
            </div>

            {/* Real-Time Feedback */}
            {latestFeedback ? (
              <div className="space-y-4 animate-fade-in">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-light text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-glow" />
                    Latest Feedback
                  </h3>
                  {latestFeedback.is_critical_moment && (
                    <Badge variant="outline" className="bg-gradient-to-r from-amber-500/20 to-red-500/20 text-amber-200 text-xs border-amber-400/40 shadow-lg animate-scale-in">
                      ⚡ Critical Moment
                    </Badge>
                  )}
                </div>

                <Card className={`glass-strong rounded-xl overflow-hidden transition-smooth ${
                  latestFeedback.is_critical_moment
                    ? 'border-amber-400/30 shadow-[0_0_20px_rgba(251,191,36,0.1)]'
                    : 'border-white/10'
                }`}>
                  {/* Strategic Assessment */}
                  <div className="p-4 space-y-2.5 border-b border-white/10 bg-gradient-to-br from-white/[0.02] to-transparent">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md bg-blue-500/20 flex items-center justify-center shrink-0">
                        <span className="text-xs">📊</span>
                      </div>
                      <p className="text-xs font-light text-neutral-400 uppercase tracking-wider">Strategic Assessment</p>
                    </div>
                    <p className="text-sm text-neutral-100 font-light leading-relaxed pl-8">
                      {latestFeedback.strategic_assessment}
                    </p>
                  </div>

                  {/* Missed Opportunities */}
                  {latestFeedback.missed_opportunities.length > 0 && (
                    <div className="p-4 space-y-2.5 border-b border-white/10 bg-gradient-to-br from-amber-500/[0.02] to-transparent">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-amber-500/20 flex items-center justify-center shrink-0">
                          <span className="text-xs">⚠️</span>
                        </div>
                        <p className="text-xs font-light text-neutral-400 uppercase tracking-wider">Missed Opportunities</p>
                      </div>
                      <ul className="space-y-2 pl-8">
                        {latestFeedback.missed_opportunities.map((opportunity, index) => (
                          <li key={index} className="text-sm text-neutral-300 font-light leading-relaxed flex gap-2.5">
                            <span className="text-amber-400/60 shrink-0 font-bold">•</span>
                            <span>{opportunity}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Next Move Suggestion */}
                  {latestFeedback.next_move_suggestion && (
                    <div className="p-4 space-y-2.5 bg-gradient-to-br from-green-500/[0.02] to-transparent">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-md bg-green-500/20 flex items-center justify-center shrink-0">
                          <span className="text-xs">💡</span>
                        </div>
                        <p className="text-xs font-light text-neutral-400 uppercase tracking-wider">Next Move</p>
                      </div>
                      <p className="text-sm text-white font-light leading-relaxed pl-8">
                        {latestFeedback.next_move_suggestion}
                      </p>
                    </div>
                  )}
                </Card>
              </div>
            ) : (
              <div className="text-center text-neutral-600 py-16 space-y-4 animate-fade-in">
                <div className="w-16 h-16 mx-auto rounded-full glass flex items-center justify-center">
                  <div className="text-3xl">💡</div>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-light text-neutral-500">Waiting for feedback</p>
                  <p className="text-xs font-light text-neutral-600 uppercase tracking-wider">Ask a question to receive coaching</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
