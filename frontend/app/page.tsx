'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createSession } from '@/lib/api';
import type { SessionConfig } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
      <div className="container max-w-5xl mx-auto px-4 py-12 md:py-20">
        {/* Header */}
        <header className="mb-12 text-center space-y-4">
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-white">
            Trial Simulation
          </h1>
          <p className="text-xl md:text-2xl text-slate-300 font-light">
            AI-Powered Cross-Examination Training
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-slate-400">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Powered by Google Gemini 2.5 Flash</span>
          </div>
        </header>

        {/* Main Configuration Card */}
        <Card className="border-slate-700 bg-slate-900/50 backdrop-blur-sm shadow-2xl">
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-white">Configure Your Trial</CardTitle>
            <CardDescription className="text-slate-400">
              Set up your courtroom simulation with customizable parameters
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Case Name */}
            <div className="space-y-2">
              <Label htmlFor="case-name" className="text-slate-200">Case Name</Label>
              <Input
                id="case-name"
                type="text"
                value={config.case_name}
                onChange={(e) => setConfig({ ...config, case_name: e.target.value })}
                className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-slate-600"
              />
            </div>

            {/* Two Column Layout */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Your Role */}
              <div className="space-y-2">
                <Label htmlFor="user-side" className="text-slate-200">Your Role</Label>
                <Select
                  value={config.user_side}
                  onValueChange={(value: 'defense' | 'prosecution') =>
                    setConfig({ ...config, user_side: value })
                  }
                >
                  <SelectTrigger id="user-side" className="bg-slate-800/50 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="prosecution">Prosecution</SelectItem>
                    <SelectItem value="defense">Defense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Witness Personality */}
              <div className="space-y-2">
                <Label htmlFor="witness-personality" className="text-slate-200">Witness Personality</Label>
                <Select
                  value={config.witness_personality}
                  onValueChange={(value) =>
                    setConfig({ ...config, witness_personality: value as SessionConfig['witness_personality'] })
                  }
                >
                  <SelectTrigger id="witness-personality" className="bg-slate-800/50 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="evasive">Evasive</SelectItem>
                    <SelectItem value="cooperative">Cooperative</SelectItem>
                    <SelectItem value="arrogant">Arrogant</SelectItem>
                    <SelectItem value="nervous">Nervous</SelectItem>
                    <SelectItem value="rehearsed">Rehearsed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Witness Truthfulness */}
              <div className="space-y-2">
                <Label htmlFor="witness-truthfulness" className="text-slate-200">Witness Truthfulness</Label>
                <Select
                  value={config.witness_truthfulness}
                  onValueChange={(value) =>
                    setConfig({ ...config, witness_truthfulness: value as SessionConfig['witness_truthfulness'] })
                  }
                >
                  <SelectTrigger id="witness-truthfulness" className="bg-slate-800/50 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="honest">Honest</SelectItem>
                    <SelectItem value="partially_deceptive">Partially Deceptive</SelectItem>
                    <SelectItem value="fully_deceptive">Fully Deceptive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Judge Mode */}
              <div className="space-y-2">
                <Label htmlFor="judge-mode" className="text-slate-200">Judge Style</Label>
                <Select
                  value={config.judge_mode}
                  onValueChange={(value) =>
                    setConfig({ ...config, judge_mode: value as SessionConfig['judge_mode'] })
                  }
                >
                  <SelectTrigger id="judge-mode" className="bg-slate-800/50 border-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-slate-800 border-slate-700">
                    <SelectItem value="strict_procedural">Strict Procedural</SelectItem>
                    <SelectItem value="balanced_realist">Balanced Realist</SelectItem>
                    <SelectItem value="lenient_flow">Lenient Flow</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Opposing Counsel - Full Width */}
            <div className="space-y-2">
              <Label htmlFor="opposing-style" className="text-slate-200">Opposing Counsel Style</Label>
              <Select
                value={config.opposing_style}
                onValueChange={(value) =>
                  setConfig({ ...config, opposing_style: value as SessionConfig['opposing_style'] })
                }
              >
                <SelectTrigger id="opposing-style" className="bg-slate-800/50 border-slate-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-slate-800 border-slate-700">
                  <SelectItem value="aggressive_bulldog">Aggressive Bulldog</SelectItem>
                  <SelectItem value="polished_tactician">Polished Tactician</SelectItem>
                  <SelectItem value="underqualified_rookie">Underqualified Rookie</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Background Facts */}
            <div className="space-y-2">
              <Label htmlFor="background-facts" className="text-slate-200">Background Facts</Label>
              <Textarea
                id="background-facts"
                value={config.background_facts}
                onChange={(e) => setConfig({ ...config, background_facts: e.target.value })}
                rows={4}
                className="bg-slate-800/50 border-slate-700 text-white placeholder:text-slate-500 focus-visible:ring-slate-600 resize-none"
                placeholder="Enter the witness background and case facts..."
              />
            </div>

            {/* Start Button */}
            <Button
              onClick={startTrial}
              disabled={loading}
              size="lg"
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white shadow-lg shadow-blue-900/50 transition-all duration-200"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  Starting Trial...
                </span>
              ) : (
                'Begin Cross-Examination'
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Footer */}
        <footer className="mt-12 text-center">
          <p className="text-sm text-slate-500">
            Built for trial attorneys to sharpen cross-examination skills
          </p>
        </footer>
      </div>
    </div>
  );
}
