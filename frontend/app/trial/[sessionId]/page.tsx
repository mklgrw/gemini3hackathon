'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { connectToTrial } from '@/lib/api';
import type { TrialMessage, TranscriptEntry } from '@/types';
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
  };

  const askQuestion = () => {
    if (!question.trim() || !wsRef.current || isLoading) return;

    setTranscript((prev) => [
      ...prev,
      {
        speaker: 'USER',
        content: question,
        timestamp: Date.now(),
      },
    ]);

    wsRef.current.send(JSON.stringify({ question }));
    setQuestion('');
    setIsLoading(true);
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
        cardClass: 'bg-blue-950/40 border-blue-800/50',
        textClass: 'text-slate-100',
      },
      WITNESS: {
        badge: 'Witness',
        badgeVariant: 'secondary' as const,
        cardClass: 'bg-slate-800/50 border-slate-700',
        textClass: 'text-slate-200',
      },
      JUDGE: {
        badge: 'Judge',
        badgeVariant: 'outline' as const,
        cardClass: 'bg-purple-950/30 border-purple-800/50',
        textClass: 'text-purple-100',
      },
      OPPOSING: {
        badge: 'Opposing Counsel',
        badgeVariant: 'destructive' as const,
        cardClass: 'bg-red-950/30 border-red-800/50',
        textClass: 'text-red-100',
      },
      SYSTEM: {
        badge: 'System',
        badgeVariant: 'outline' as const,
        cardClass: 'bg-yellow-950/30 border-yellow-800/50',
        textClass: 'text-yellow-100',
      },
    };
    return configs[speaker as keyof typeof configs] || configs.WITNESS;
  };

  if (connectionStatus === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
        <Card className="max-w-md p-8 bg-slate-900/50 border-slate-700 text-center space-y-4">
          <h1 className="text-2xl font-bold text-white">Connection Error</h1>
          <p className="text-slate-300">Failed to connect to the trial session.</p>
          <Button
            onClick={() => router.push('/')}
            className="w-full"
          >
            Back to Home
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      {/* Header */}
      <header className="bg-slate-900/80 backdrop-blur-sm border-b border-slate-700/50 px-4 md:px-6 py-4">
        <div className="flex items-center justify-between max-w-screen-2xl mx-auto">
          <div className="space-y-1">
            <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">
              Cross-Examination in Progress
            </h1>
            <p className="text-xs md:text-sm text-slate-400">
              Session ID: <span className="font-mono">{sessionId.slice(0, 12)}...</span>
            </p>
          </div>
          <div className="flex items-center gap-3 md:gap-4">
            <div className="flex items-center gap-2">
              <div className={`h-2 w-2 rounded-full ${connectionStatus === 'connected' ? 'bg-emerald-500 animate-pulse' : 'bg-yellow-500'}`} />
              <span className="hidden sm:inline text-sm text-slate-300">
                {connectionStatus === 'connected' ? 'Connected' : 'Connecting...'}
              </span>
            </div>
            <Button
              onClick={endTrial}
              variant="default"
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              End & Get Verdict
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Transcript */}
        <div className="flex-1 overflow-y-auto px-4 md:px-6 py-6">
          <div className="max-w-4xl mx-auto space-y-4">
            {transcript.length === 0 && (
              <div className="text-center text-slate-400 mt-20 space-y-3">
                <div className="text-6xl mb-4">⚖️</div>
                <p className="text-lg font-medium text-slate-300">The courtroom is ready.</p>
                <p className="text-sm">Begin your cross-examination by asking your first question.</p>
              </div>
            )}

            {transcript.map((entry, i) => {
              const config = getSpeakerConfig(entry.speaker);
              return (
                <Card
                  key={i}
                  className={`p-4 ${config.cardClass} transition-all duration-200 hover:scale-[1.01]`}
                >
                  <div className="flex items-start gap-3">
                    <Badge variant={config.badgeVariant} className="mt-0.5 shrink-0">
                      {config.badge}
                    </Badge>
                    <div className={`flex-1 ${config.textClass} whitespace-pre-wrap leading-relaxed`}>
                      {entry.content}
                    </div>
                  </div>
                </Card>
              );
            })}

            {isLoading && (
              <div className="flex items-center gap-3 text-slate-400 italic p-4">
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <div className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
                <span className="text-sm">Processing response...</span>
              </div>
            )}

            <div ref={transcriptEndRef} />
          </div>
        </div>

        <Separator orientation="vertical" className="bg-slate-700/50" />

        {/* Question Input Panel */}
        <div className="w-full md:w-[400px] bg-slate-900/50 backdrop-blur-sm p-4 md:p-6 flex flex-col">
          <div className="space-y-4 flex-1 flex flex-col">
            <div>
              <h2 className="text-lg font-semibold text-white mb-1">Your Question</h2>
              <p className="text-xs text-slate-400">
                {transcript.filter(e => e.speaker === 'USER').length} questions asked
              </p>
            </div>

            <Separator className="bg-slate-700/50" />

            <div className="flex-1 flex flex-col gap-3">
              <Textarea
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={handleKeyPress}
                className="flex-1 bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-slate-600 resize-none min-h-[200px]"
                placeholder="Type your question to the witness...&#10;&#10;Press Enter to send&#10;Shift+Enter for new line"
                disabled={isLoading || connectionStatus !== 'connected'}
              />

              <Button
                onClick={askQuestion}
                disabled={isLoading || !question.trim() || connectionStatus !== 'connected'}
                size="lg"
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800"
              >
                {isLoading ? (
                  <span className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Awaiting Response...
                  </span>
                ) : (
                  'Ask Question'
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
