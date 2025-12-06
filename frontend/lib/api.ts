import type { SessionConfig, TrialMessage, VerdictResponse } from '@/types';

const API_BASE = 'http://localhost:8000/api';
const WS_BASE = 'ws://localhost:8000/ws';

export async function createSession(config: SessionConfig): Promise<string> {
  const response = await fetch(`${API_BASE}/session/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config),
  });

  if (!response.ok) {
    throw new Error(`Failed to create session: ${response.statusText}`);
  }

  const data = await response.json();
  return data.session_id;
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
