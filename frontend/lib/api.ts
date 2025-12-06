import type { SessionConfig, TrialMessage, VerdictResponse, StructuredCase } from '@/types';

const API_BASE = 'http://localhost:8000/api';
const WS_BASE = 'ws://localhost:8000/ws';

export async function parseCase(caseInput: string): Promise<StructuredCase> {
  try {
    console.log('[API] Parsing case:', caseInput);

    const response = await fetch(`${API_BASE}/case/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ case_input: caseInput }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[API] Parse error:', errorText);
      throw new Error(`Failed to parse case: ${response.statusText}`);
    }

    const data = await response.json();
    console.log('[API] Case parsed successfully');
    return data;
  } catch (error) {
    console.error('[API] Exception in parseCase:', error);
    throw error;
  }
}

export async function createSession(config: SessionConfig): Promise<string> {
  try {
    console.log('[API] Creating session with config:', config);
    console.log('[API] Calling endpoint:', `${API_BASE}/session/create`);

    const response = await fetch(`${API_BASE}/session/create`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });

    console.log('[API] Response status:', response.status);
    console.log('[API] Response ok:', response.ok);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('[API] Error response body:', errorText);
      throw new Error(`Failed to create session: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    console.log('[API] Success! Session ID:', data.session_id);
    return data.session_id;
  } catch (error) {
    console.error('[API] Exception in createSession:', error);
    if (error instanceof TypeError) {
      console.error('[API] Network error - is backend running on http://localhost:8000?');
    }
    throw error;
  }
}

export function connectToTrial(
  sessionId: string,
  onMessage: (msg: TrialMessage) => void
): WebSocket {
  const ws = new WebSocket(`${WS_BASE}/${sessionId}`);

  ws.onmessage = (event) => {
    const data = JSON.parse(event.data);
    onMessage(data);
  };

  return ws;
}

export async function getVerdict(sessionId: string): Promise<VerdictResponse> {
  const response = await fetch(`${API_BASE}/session/${sessionId}/verdict`, {
    method: 'POST',
  });

  if (!response.ok) {
    throw new Error(`Failed to get verdict: ${response.statusText}`);
  }

  return response.json();
}

export async function getSuggestedQuestions(sessionId: string): Promise<string[]> {
  const response = await fetch(`${API_BASE}/session/${sessionId}/suggest-questions`, {
    method: 'GET',
  });

  if (!response.ok) {
    throw new Error(`Failed to get suggested questions: ${response.statusText}`);
  }

  const data = await response.json();
  return data.suggestions;
}
