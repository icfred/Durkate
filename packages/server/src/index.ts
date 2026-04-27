import { PROJECT_NAME } from '@durak/shared';

export { MatchRoom } from './match-room';
export { LobbyRegistry } from './lobby-registry';

interface Env {
  readonly MATCH_ROOM: DurableObjectNamespace;
  readonly LOBBY_REGISTRY: DurableObjectNamespace;
}

const MATCH_PATH = /^\/match\/([A-Za-z0-9]+)\/ws$/;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/health') {
      return new Response(`${PROJECT_NAME}: ok`, { status: 200 });
    }

    if (url.pathname === '/lobbies') {
      const id = env.LOBBY_REGISTRY.idFromName('main');
      const stub = env.LOBBY_REGISTRY.get(id);
      const resp = await stub.fetch(new Request('http://internal/list', { method: 'GET' }));
      const body = await resp.text();
      return new Response(body, {
        status: resp.status,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    const match = MATCH_PATH.exec(url.pathname);
    if (match) {
      const matchId = match[1];
      if (!matchId) return new Response('bad match id', { status: 400 });
      const id = env.MATCH_ROOM.idFromName(matchId);
      const stub = env.MATCH_ROOM.get(id);
      return stub.fetch(request);
    }

    return new Response('not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
