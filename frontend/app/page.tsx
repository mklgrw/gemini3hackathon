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
    selected_witness: {
      name: 'John Doe',
      role: 'Eyewitness',
      deposition_summary: 'Claims to have seen the defendant at the scene around 10:30 PM.',
    },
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
    <div className="min-h-screen bg-black">
      <div className="container max-w-4xl mx-auto px-6 py-16 md:py-24">
        {/* Header */}
        <header className="mb-16 text-center space-y-6">
          <h1 className="text-6xl md:text-7xl font-light tracking-tight text-white">
            Trial Simulation
          </h1>
          <div className="h-px w-16 mx-auto bg-white/20" />
          <p className="text-lg md:text-xl text-neutral-400 font-light tracking-wide">
            AI-Powered Cross-Examination Training
          </p>
          <div className="flex items-center justify-center gap-2 text-xs text-neutral-500 uppercase tracking-wider">
            <div className="h-1 w-1 rounded-full bg-white/40" />
            <span>Powered by Google Gemini 2.5 Flash</span>
          </div>
        </header>

        {/* Main Configuration Card */}
        <Card className="border-white/10 bg-neutral-950/50 backdrop-blur-sm shadow-premium-lg">
          <CardHeader className="space-y-2 border-b border-white/5 pb-6">
            <CardTitle className="text-xl font-light text-white tracking-wide">Configure Your Trial</CardTitle>
            <CardDescription className="text-neutral-500 text-sm">
              Customize your courtroom simulation parameters
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8 pt-8">
            {/* Case Name */}
            <div className="space-y-3">
              <Label htmlFor="case-name" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Case Name</Label>
              <Input
                id="case-name"
                type="text"
                value={config.case_name}
                onChange={(e) => setConfig({ ...config, case_name: e.target.value })}
                className="bg-black border-white/10 text-white placeholder:text-neutral-600 focus-visible:ring-white/20 focus-visible:border-white/30 h-12"
              />
            </div>

            {/* Two Column Layout */}
            <div className="grid gap-6 md:grid-cols-2">
              {/* Your Role */}
              <div className="space-y-3">
                <Label htmlFor="user-side" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Your Role</Label>
                <Select
                  value={config.user_side}
                  onValueChange={(value: 'defense' | 'prosecution') =>
                    setConfig({ ...config, user_side: value })
                  }
                >
                  <SelectTrigger id="user-side" className="bg-black border-white/10 text-white h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-950 border-white/10">
                    <SelectItem value="prosecution">Prosecution</SelectItem>
                    <SelectItem value="defense">Defense</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Witness Personality */}
              <div className="space-y-3">
                <Label htmlFor="witness-personality" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Witness Personality</Label>
                <Select
                  value={config.witness_personality}
                  onValueChange={(value) =>
                    setConfig({ ...config, witness_personality: value as SessionConfig['witness_personality'] })
                  }
                >
                  <SelectTrigger id="witness-personality" className="bg-black border-white/10 text-white h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-950 border-white/10">
                    <SelectItem value="evasive">Evasive</SelectItem>
                    <SelectItem value="cooperative">Cooperative</SelectItem>
                    <SelectItem value="arrogant">Arrogant</SelectItem>
                    <SelectItem value="nervous">Nervous</SelectItem>
                    <SelectItem value="rehearsed">Rehearsed</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Witness Truthfulness */}
              <div className="space-y-3">
                <Label htmlFor="witness-truthfulness" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Witness Truthfulness</Label>
                <Select
                  value={config.witness_truthfulness}
                  onValueChange={(value) =>
                    setConfig({ ...config, witness_truthfulness: value as SessionConfig['witness_truthfulness'] })
                  }
                >
                  <SelectTrigger id="witness-truthfulness" className="bg-black border-white/10 text-white h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-950 border-white/10">
                    <SelectItem value="honest">Honest</SelectItem>
                    <SelectItem value="partially_deceptive">Partially Deceptive</SelectItem>
                    <SelectItem value="fully_deceptive">Fully Deceptive</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Judge Mode */}
              <div className="space-y-3">
                <Label htmlFor="judge-mode" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Judge Style</Label>
                <Select
                  value={config.judge_mode}
                  onValueChange={(value) =>
                    setConfig({ ...config, judge_mode: value as SessionConfig['judge_mode'] })
                  }
                >
                  <SelectTrigger id="judge-mode" className="bg-black border-white/10 text-white h-12">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-neutral-950 border-white/10">
                    <SelectItem value="strict_procedural">Strict Procedural</SelectItem>
                    <SelectItem value="balanced_realist">Balanced Realist</SelectItem>
                    <SelectItem value="lenient_flow">Lenient Flow</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Opposing Counsel - Full Width */}
            <div className="space-y-3">
              <Label htmlFor="opposing-style" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Opposing Counsel Style</Label>
              <Select
                value={config.opposing_style}
                onValueChange={(value) =>
                  setConfig({ ...config, opposing_style: value as SessionConfig['opposing_style'] })
                }
              >
                <SelectTrigger id="opposing-style" className="bg-black border-white/10 text-white h-12">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-neutral-950 border-white/10">
                  <SelectItem value="aggressive_bulldog">Aggressive Bulldog</SelectItem>
                  <SelectItem value="polished_tactician">Polished Tactician</SelectItem>
                  <SelectItem value="underqualified_rookie">Underqualified Rookie</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Background Facts */}
            <div className="space-y-3">
              <Label htmlFor="background-facts" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Background Facts</Label>
              <Textarea
                id="background-facts"
                value={config.background_facts}
                onChange={(e) => setConfig({ ...config, background_facts: e.target.value })}
                rows={4}
                className="bg-black border-white/10 text-white placeholder:text-neutral-600 focus-visible:ring-white/20 focus-visible:border-white/30 resize-none min-h-[120px]"
                placeholder="Enter the witness background and case facts..."
              />
            </div>

            {/* Start Button */}
            <Button
              onClick={startTrial}
              disabled={loading}
              size="lg"
              className="w-full bg-white hover:bg-neutral-100 text-black font-light tracking-wide transition-all duration-200 h-14 text-base disabled:bg-neutral-800 disabled:text-neutral-600"
            >
              {loading ? (
                <span className="flex items-center gap-3">
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                  Starting Trial...
                </span>
              ) : (
                'Begin Cross-Examination'
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Footer */}
        <footer className="mt-16 text-center">
          <p className="text-xs text-neutral-600 uppercase tracking-wider">
            Built for trial attorneys to sharpen cross-examination skills
          </p>
        </footer>
      </div>
    </div>
  );
}
