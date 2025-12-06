'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { parseCase, createSession } from '@/lib/api';
import type { SessionConfig, StructuredCase, CaseWitness } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type WizardStep = 'case_input' | 'configuration';

export default function HomePage() {
  const router = useRouter();
  const [step, setStep] = useState<WizardStep>('case_input');
  const [caseInput, setCaseInput] = useState('Heard vs Depp - Defamation Trial');
  const [parsingCase, setParsingCase] = useState(false);
  const [structuredCase, setStructuredCase] = useState<StructuredCase | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedWitness, setSelectedWitness] = useState<CaseWitness | null>(null);
  const [config, setConfig] = useState<Partial<SessionConfig>>({
    user_side: 'prosecution',
    witness_personality: 'evasive',
    witness_truthfulness: 'partially_deceptive',
    memory_quality: 0.7,
    hostility_level: 0.5,
    judge_mode: 'balanced_realist',
    opposing_style: 'polished_tactician',
  });

  const handleParseCase = async () => {
    setParsingCase(true);
    try {
      const parsed = await parseCase(caseInput);
      setStructuredCase(parsed);
      if (parsed.witnesses.length > 0) {
        setSelectedWitness(parsed.witnesses[0]);
      }
      setStep('configuration');
    } catch (error) {
      console.error('Failed to parse case:', error);
      alert('Failed to parse case. Please try again or check backend connection.');
    } finally {
      setParsingCase(false);
    }
  };

  const startTrial = async () => {
    if (!structuredCase || !selectedWitness) return;

    setLoading(true);
    try {
      const fullConfig: SessionConfig = {
        case_name: structuredCase.case_name,
        user_side: config.user_side!,
        structured_case: structuredCase,  // Pass full case context
        selected_witness: selectedWitness,
        witness_personality: config.witness_personality!,
        witness_truthfulness: config.witness_truthfulness,
        memory_quality: config.memory_quality,
        hostility_level: config.hostility_level,
        background_facts: selectedWitness.deposition_summary,
        judge_mode: config.judge_mode!,
        opposing_style: config.opposing_style!,
      };

      const sessionId = await createSession(fullConfig);
      router.push(`/trial/${sessionId}`);
    } catch (error) {
      console.error('Failed to create session:', error);
      alert('Failed to start trial. Please check backend connection.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black">
      <div className="container max-w-5xl mx-auto px-4 py-12 md:py-20">
        <header className="mb-12 text-center space-y-4">
          <h1 className="text-5xl md:text-6xl font-light tracking-tight text-white">
            Trial Simulation
          </h1>
          <div className="h-px w-16 mx-auto bg-white/20" />
          <p className="text-xl md:text-2xl text-neutral-400 font-light">
            AI-Powered Cross-Examination Training
          </p>
          <div className="flex items-center justify-center gap-2 text-sm text-neutral-500">
            <div className="h-1.5 w-1.5 rounded-full bg-white/40 animate-pulse" />
            <span>Powered by Google Gemini 2.5 Flash Lite</span>
          </div>
        </header>

        <div className="flex items-center justify-center gap-4 mb-8">
          <div className={`flex items-center gap-2 ${step === 'case_input' ? 'text-white' : 'text-neutral-600'}`}>
            <div className={`h-8 w-8 rounded-full flex items-center justify-center border ${
              step === 'case_input' ? 'border-white bg-white/10' : 'border-neutral-700 bg-neutral-900'
            }`}>1</div>
            <span className="font-light">Select Case</span>
          </div>
          <div className="h-px w-12 bg-neutral-800" />
          <div className={`flex items-center gap-2 ${step === 'configuration' ? 'text-white' : 'text-neutral-600'}`}>
            <div className={`h-8 w-8 rounded-full flex items-center justify-center border ${
              step === 'configuration' ? 'border-white bg-white/10' : 'border-neutral-700 bg-neutral-900'
            }`}>2</div>
            <span className="font-light">Configure Trial</span>
          </div>
        </div>

        {step === 'case_input' && (
          <Card className="border-white/10 bg-neutral-950/50 backdrop-blur-sm shadow-2xl">
            <CardHeader className="space-y-2 border-b border-white/5 pb-6">
              <CardTitle className="text-2xl text-white font-light">Enter Case Name</CardTitle>
              <CardDescription className="text-neutral-500">
                Enter a famous case name or describe a trial scenario. Gemini will parse it into a structured case.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 pt-6">
              <div className="space-y-2">
                <Label htmlFor="case-input" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Case Name or Description</Label>
                <Input
                  id="case-input"
                  type="text"
                  value={caseInput}
                  onChange={(e) => setCaseInput(e.target.value)}
                  placeholder="e.g., Heard vs Depp, Elizabeth Holmes, State v. Johnson robbery"
                  className="bg-black border-white/10 text-white placeholder:text-neutral-600 focus-visible:ring-white/20 focus-visible:border-white/30 h-12"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !parsingCase) {
                      handleParseCase();
                    }
                  }}
                />
              </div>

              <div className="bg-black/30 rounded-lg p-4 border border-white/10">
                <p className="text-sm text-neutral-400 mb-2">Examples:</p>
                <ul className="text-sm text-neutral-500 space-y-1">
                  <li>• Heard vs Depp - Defamation Trial</li>
                  <li>• Elizabeth Holmes / Theranos vs US - Fraud</li>
                  <li>• State v. Johnson - Armed Robbery</li>
                  <li>• People v. Simpson - Murder Trial</li>
                </ul>
              </div>

              <Button
                onClick={handleParseCase}
                disabled={parsingCase || !caseInput.trim()}
                size="lg"
                className="w-full bg-white hover:bg-neutral-100 text-black font-light tracking-wide transition-all duration-200 h-14 disabled:bg-neutral-800 disabled:text-neutral-600"
              >
                {parsingCase ? (
                  <span className="flex items-center gap-2">
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                    Analyzing Case with Gemini...
                  </span>
                ) : (
                  'Parse Case'
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 'configuration' && structuredCase && (
          <div className="space-y-6">
            <Card className="border-white/10 bg-neutral-950/50 backdrop-blur-sm shadow-2xl">
              <CardHeader className="space-y-2 border-b border-white/5 pb-6">
                <CardTitle className="text-2xl text-white font-light">{structuredCase.case_name}</CardTitle>
                <CardDescription className="text-neutral-500">Case Overview</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 pt-6">
                <div>
                  <h3 className="text-sm font-light text-neutral-300 mb-2 uppercase tracking-wider">Fact Narrative</h3>
                  <p className="text-sm text-neutral-400">{structuredCase.fact_narrative}</p>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-sm font-light text-neutral-300 mb-2 uppercase tracking-wider">Prosecution Theory</h3>
                    <p className="text-sm text-neutral-400">{structuredCase.prosecution_theory}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-light text-neutral-300 mb-2 uppercase tracking-wider">Defense Theory</h3>
                    <p className="text-sm text-neutral-400">{structuredCase.defense_theory}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="border-white/10 bg-neutral-950/50 backdrop-blur-sm shadow-2xl">
              <CardHeader className="space-y-2 border-b border-white/5 pb-6">
                <CardTitle className="text-2xl text-white font-light">Configure Your Trial</CardTitle>
                <CardDescription className="text-neutral-500">
                  Select witness, your role, and courtroom parameters
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6 pt-6">
                <div className="space-y-2">
                  <Label htmlFor="witness-select" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Select Witness to Cross-Examine</Label>
                  <Select
                    value={selectedWitness?.name || ''}
                    onValueChange={(name) => {
                      const witness = structuredCase.witnesses.find(w => w.name === name);
                      if (witness) setSelectedWitness(witness);
                    }}
                  >
                    <SelectTrigger id="witness-select" className="bg-black border-white/10 text-white h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-neutral-950 border-white/10">
                      {structuredCase.witnesses.map((witness) => (
                        <SelectItem key={witness.name} value={witness.name}>
                          {witness.name} - {witness.role}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {selectedWitness && (
                    <p className="text-sm text-neutral-500 mt-2">
                      {selectedWitness.deposition_summary}
                    </p>
                  )}
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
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

                  <div className="space-y-2">
                    <Label htmlFor="witness-personality" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Witness Personality</Label>
                    <Select
                      value={config.witness_personality}
                      onValueChange={(value: any) =>
                        setConfig({ ...config, witness_personality: value })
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

                  <div className="space-y-2">
                    <Label htmlFor="witness-truthfulness" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Witness Truthfulness</Label>
                    <Select
                      value={config.witness_truthfulness}
                      onValueChange={(value: any) =>
                        setConfig({ ...config, witness_truthfulness: value })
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

                  <div className="space-y-2">
                    <Label htmlFor="judge-mode" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Judge Style</Label>
                    <Select
                      value={config.judge_mode}
                      onValueChange={(value: any) =>
                        setConfig({ ...config, judge_mode: value })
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

                <div className="space-y-2">
                  <Label htmlFor="opposing-style" className="text-neutral-300 text-sm font-light uppercase tracking-wider">Opposing Counsel Style</Label>
                  <Select
                    value={config.opposing_style}
                    onValueChange={(value: any) =>
                      setConfig({ ...config, opposing_style: value })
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

                <div className="flex gap-4 pt-4">
                  <Button
                    onClick={() => setStep('case_input')}
                    variant="outline"
                    size="lg"
                    className="flex-1 border-white/10 bg-black hover:bg-neutral-900 text-neutral-300 h-14"
                  >
                    Back
                  </Button>
                  <Button
                    onClick={startTrial}
                    disabled={loading || !selectedWitness}
                    size="lg"
                    className="flex-1 bg-white hover:bg-neutral-100 text-black font-light tracking-wide transition-all duration-200 h-14 disabled:bg-neutral-800 disabled:text-neutral-600"
                  >
                    {loading ? (
                      <span className="flex items-center gap-2">
                        <div className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
                        Starting Trial...
                      </span>
                    ) : (
                      'Begin Cross-Examination'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        <footer className="mt-12 text-center">
          <p className="text-sm text-neutral-600">
            Built for trial attorneys to sharpen cross-examination skills
          </p>
        </footer>
      </div>
    </div>
  );
}
