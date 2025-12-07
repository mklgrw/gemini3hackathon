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
        cardClass: 'bg-white/5 border-white/10',
        textClass: 'text-white',
      },
      WITNESS: {
        badge: 'Witness',
        badgeVariant: 'outline' as const,
        cardClass: 'bg-neutral-950/50 border-white/10',
        textClass: 'text-neutral-200',
      },
      JUDGE: {
        badge: 'Judge',
        badgeVariant: 'secondary' as const,
        cardClass: 'bg-neutral-900/50 border-white/5',
        textClass: 'text-neutral-100',
      },
      OPPOSING: {
        badge: 'Opposing Counsel',
        badgeVariant: 'outline' as const,
        cardClass: 'bg-neutral-950/30 border-white/10',
        textClass: 'text-neutral-300',
      },
      SYSTEM: {
        badge: 'System',
        badgeVariant: 'outline' as const,
        cardClass: 'bg-neutral-900/30 border-white/5',
        textClass: 'text-neutral-400',
      },
    };
    return configs[speaker as keyof typeof configs] || configs.WITNESS;
  };

  if (connectionStatus === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Card className="max-w-md p-8 bg-neutral-950/50 border-white/10 text-center space-y-6">
          <h1 className="text-2xl font-light text-white tracking-wide">Connection Error</h1>
          <p className="text-neutral-400 text-sm">Failed to connect to the trial session.</p>
          <Button
            onClick={() => router.push('/')}
            className="w-full bg-white hover:bg-neutral-100 text-black"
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
      <header className="bg-neutral-950/50 backdrop-blur-sm border-b border-white/5 px-4 md:px-6 py-5">
        <div className="flex items-center justify-between max-w-screen-2xl mx-auto">
          <div className="space-y-1">
            <h1 className="text-lg md:text-xl font-light text-white tracking-wide">
              Cross-Examination in Progress
            </h1>
            <p className="text-xs text-neutral-500 uppercase tracking-wider">
              Session <span className="font-mono">{sessionId.slice(0, 12)}...</span>
            </p>
          </div>
          <div className="flex items-center gap-3 md:gap-4">
            <div className="flex items-center gap-2">
              <div className={`h-1.5 w-1.5 rounded-full ${connectionStatus === 'connected' ? 'bg-white animate-pulse' : 'bg-neutral-500'}`} />
              <span className="hidden sm:inline text-xs text-neutral-400 uppercase tracking-wider">
                {connectionStatus === 'connected' ? 'Live' : 'Connecting'}
              </span>
            </div>
            <Button
              onClick={endTrial}
              variant="default"
              className="bg-white hover:bg-neutral-100 text-black text-sm font-light tracking-wide"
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
                    className={`p-5 ${config.cardClass} transition-all duration-150 hover:border-white/20 shadow-premium`}
                  >
                    <div className="flex items-start gap-4">
                      <Badge variant={config.badgeVariant} className="mt-1 shrink-0 font-light text-xs uppercase tracking-wider">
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
                <div className="flex items-center gap-3 text-neutral-500 p-5">
                  <div className="flex gap-1.5">
                    <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-1.5 h-1.5 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                  <span className="text-xs font-light uppercase tracking-wider">Processing response</span>
                </div>
              )}

              <div ref={transcriptEndRef} />
            </div>
          </div>

          {/* Chat Section */}
          <div className="border-t border-white/5 bg-neutral-950/50 backdrop-blur-sm">
            <div className="px-4 md:px-8 py-4">
              {/* Suggested Questions */}
              {suggestedQuestions.length > 0 && (
                <div className="mb-4 space-y-3 max-w-3xl mx-auto">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-light text-neutral-400 uppercase tracking-wider">Suggested Questions</h3>
                    {loadingSuggestions && (
                      <div className="h-3 w-3 animate-spin rounded-full border-2 border-white/30 border-t-transparent" />
                    )}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {suggestedQuestions.map((suggestion, index) => (
                      <Card
                        key={index}
                        className="p-3 bg-white/5 border-white/10 hover:bg-white/10 hover:border-white/20 transition-all cursor-pointer group"
                        onClick={() => handleSuggestedQuestion(suggestion)}
                      >
                        <p className="text-sm text-neutral-300 group-hover:text-white font-light leading-relaxed line-clamp-2">
                          {suggestion}
                        </p>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Input */}
              <div className="flex gap-3 items-end max-w-3xl mx-auto">
                <Textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={handleKeyPress}
                  className="flex-1 bg-black border-white/10 text-white placeholder:text-neutral-600 focus-visible:ring-white/20 focus-visible:border-white/30 resize-none min-h-[60px] max-h-[120px] font-light"
                  placeholder="Type your question to the witness... (Press Enter to send, Shift+Enter for new line)"
                  disabled={isLoading || connectionStatus !== 'connected'}
                />

                <Button
                  onClick={() => askQuestion()}
                  disabled={isLoading || !question.trim() || connectionStatus !== 'connected'}
                  size="lg"
                  className="bg-white hover:bg-neutral-100 text-black font-light tracking-wide h-[60px] px-8 disabled:bg-neutral-900 disabled:text-neutral-600"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-black border-t-transparent" />
                      Processing
                    </span>
                  ) : (
                    'Ask'
                  )}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <Separator orientation="vertical" className="bg-white/5" />

        {/* Feedback Panel - Right Side (Full Height) */}
        <div className="w-full md:w-[420px] bg-neutral-950/30 backdrop-blur-sm p-6 flex flex-col border-l border-white/5 overflow-y-auto">
          <div className="space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-light text-white uppercase tracking-wider">Coach Feedback</h2>
              <p className="text-xs text-neutral-600">
                {transcript.filter(e => e.speaker === 'USER').length} questions asked
              </p>
            </div>

            <Separator className="bg-white/5" />

            {/* Real-Time Feedback */}
            {latestFeedback ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-light text-neutral-400 uppercase tracking-wider">
                    Latest Feedback
                  </h3>
                  {latestFeedback.is_critical_moment && (
                    <Badge variant="outline" className="bg-white/10 text-white text-xs border-white/20">
                      Critical Moment
                    </Badge>
                  )}
                </div>

                <Card className={`p-4 ${latestFeedback.is_critical_moment ? 'bg-white/10 border-white/20' : 'bg-white/5 border-white/10'} space-y-3`}>
                  {/* Strategic Assessment */}
                  <div className="space-y-2">
                    <p className="text-xs font-light text-neutral-400 uppercase tracking-wider">Strategic Assessment</p>
                    <p className="text-sm text-neutral-200 font-light leading-relaxed">
                      {latestFeedback.strategic_assessment}
                    </p>
                  </div>

                  {/* Missed Opportunities */}
                  {latestFeedback.missed_opportunities.length > 0 && (
                    <div className="space-y-2">
                      <Separator className="bg-white/10" />
                      <p className="text-xs font-light text-neutral-400 uppercase tracking-wider">Missed Opportunities</p>
                      <ul className="space-y-1.5">
                        {latestFeedback.missed_opportunities.map((opportunity, index) => (
                          <li key={index} className="text-sm text-neutral-300 font-light leading-relaxed flex gap-2">
                            <span className="text-neutral-500 shrink-0">•</span>
                            <span>{opportunity}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Next Move Suggestion */}
                  {latestFeedback.next_move_suggestion && (
                    <div className="space-y-2">
                      <Separator className="bg-white/10" />
                      <p className="text-xs font-light text-neutral-400 uppercase tracking-wider">Next Move</p>
                      <p className="text-sm text-white font-light leading-relaxed">
                        {latestFeedback.next_move_suggestion}
                      </p>
                    </div>
                  )}
                </Card>
              </div>
            ) : (
              <div className="text-center text-neutral-600 py-12 space-y-3">
                <div className="text-3xl">💡</div>
                <p className="text-xs font-light uppercase tracking-wider">Feedback will appear here</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
