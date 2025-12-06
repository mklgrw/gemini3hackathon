'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { connectToTrial } from '@/lib/api';
import type { TrialMessage, TranscriptEntry } from '@/types';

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

  const getSpeakerStyle = (speaker: string) => {
    const styles = {
      USER: 'bg-blue-100 border-blue-300',
      WITNESS: 'bg-gray-100 border-gray-300',
      JUDGE: 'bg-purple-100 border-purple-300',
      OPPOSING: 'bg-red-100 border-red-300',
      SYSTEM: 'bg-yellow-100 border-yellow-300',
    };
    return styles[speaker as keyof typeof styles] || 'bg-gray-100 border-gray-300';
  };

  const getSpeakerLabel = (speaker: string) => {
    const labels = {
      USER: 'You',
      WITNESS: 'Witness',
      JUDGE: 'Judge',
      OPPOSING: 'Opposing Counsel',
      SYSTEM: 'System',
    };
    return labels[speaker as keyof typeof labels] || speaker;
  };

  if (connectionStatus === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        <div className="text-center">
          <h1 className="text-2xl font-bold mb-4">Connection Error</h1>
          <p className="text-slate-300 mb-6">Failed to connect to the trial session.</p>
          <button
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-slate-900">
      {/* Header */}
      <header className="bg-slate-800 border-b border-slate-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">Cross-Examination in Progress</h1>
            <p className="text-sm text-slate-400">Session: {sessionId.slice(0, 8)}...</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-green-500' : 'bg-yellow-500'}`} />
              <span className="text-sm text-slate-300">
                {connectionStatus === 'connected' ? 'Connected' : 'Connecting...'}
              </span>
            </div>
            <button
              onClick={endTrial}
              className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium transition-colors"
            >
              End & Get Verdict
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Transcript */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {transcript.length === 0 && (
            <div className="text-center text-slate-400 mt-12">
              <p className="text-lg">The courtroom is ready.</p>
              <p className="text-sm mt-2">Begin your cross-examination by asking your first question.</p>
            </div>
          )}

          {transcript.map((entry, i) => (
            <div
              key={i}
              className={`p-4 rounded-lg border-2 ${getSpeakerStyle(entry.speaker)}`}
            >
              <div className="font-bold text-sm text-slate-700 mb-1">
                {getSpeakerLabel(entry.speaker)}
              </div>
              <div className="text-slate-900 whitespace-pre-wrap">
                {entry.content}
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex items-center gap-3 text-slate-400 italic p-4">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              <span>Processing response...</span>
            </div>
          )}

          <div ref={transcriptEndRef} />
        </div>

        {/* Question Input Panel */}
        <div className="w-96 bg-slate-800 border-l border-slate-700 p-6 flex flex-col">
          <h2 className="text-xl font-bold text-white mb-4">Your Question</h2>

          <div className="flex-1 flex flex-col">
            <textarea
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              onKeyPress={handleKeyPress}
              className="flex-1 bg-slate-700 text-white border border-slate-600 rounded-lg p-4 resize-none focus:outline-none focus:border-blue-500 transition-colors"
              placeholder="Type your question to the witness...&#10;&#10;Press Enter to send, Shift+Enter for new line"
              disabled={isLoading || connectionStatus !== 'connected'}
            />

            <div className="mt-4 space-y-3">
              <button
                onClick={askQuestion}
                disabled={isLoading || !question.trim() || connectionStatus !== 'connected'}
                className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition-colors"
              >
                {isLoading ? 'Awaiting Response...' : 'Ask Question'}
              </button>

              <div className="text-xs text-slate-400 text-center">
                {transcript.filter(e => e.speaker === 'USER').length} questions asked
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
