import { useState } from 'react';
import { PROJECT_NAME } from '@durak/shared';

const WORKER_URL = import.meta.env.VITE_WORKER_URL ?? 'ws://localhost:8787/ws';

type Status = 'idle' | 'connecting' | 'open' | 'closed' | 'error';

export function App() {
  const [status, setStatus] = useState<Status>('idle');
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [reply, setReply] = useState<string | null>(null);

  const ping = () => {
    setStatus('connecting');
    setLatencyMs(null);
    setReply(null);

    const ws = new WebSocket(WORKER_URL);
    let sentAt = 0;

    ws.addEventListener('open', () => {
      setStatus('open');
      sentAt = performance.now();
      ws.send('ping');
    });

    ws.addEventListener('message', (event: MessageEvent) => {
      const data = typeof event.data === 'string' ? event.data : '<binary>';
      setLatencyMs(Math.round(performance.now() - sentAt));
      setReply(data);
      ws.close();
    });

    ws.addEventListener('error', () => setStatus('error'));
    ws.addEventListener('close', () => setStatus((prev) => (prev === 'open' ? 'closed' : prev)));
  };

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem', maxWidth: 480 }}>
      <h1>{PROJECT_NAME}</h1>
      <p style={{ color: '#666', fontSize: 14 }}>
        Worker: <code>{WORKER_URL}</code>
      </p>

      <button
        onClick={ping}
        disabled={status === 'connecting' || status === 'open'}
        style={{ padding: '0.5rem 1rem', fontSize: 14 }}
      >
        ping
      </button>

      <pre style={{ marginTop: '1rem', background: '#f5f5f5', padding: '0.75rem', fontSize: 13 }}>
        status:  {status}
        {'\n'}reply:   {reply ?? '—'}
        {'\n'}latency: {latencyMs !== null ? `${latencyMs.toString()} ms` : '—'}
      </pre>
    </main>
  );
}
