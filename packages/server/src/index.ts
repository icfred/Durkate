import { PROJECT_NAME } from '@durak/shared';
import {
  handleAwardMatch,
  handleDailyTopup,
  handleDevGrant,
  type EconomyEnv,
} from './economy/endpoints';
import { handleLootboxPurchase } from './economy/lootbox';
import { parseServiceAccount } from './firestore/serviceAccount';

export { MatchRoom } from './match-room';
export { LobbyRegistry } from './lobby-registry';

interface Env {
  readonly MATCH_ROOM: DurableObjectNamespace;
  readonly LOBBY_REGISTRY: DurableObjectNamespace;
  readonly SERVICE_ACCOUNT_JSON?: string;
  readonly FIREBASE_PROJECT_ID?: string;
}

const MATCH_PATH = /^\/match\/([A-Za-z0-9]+)\/ws$/;

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

const economyEnv = (env: Env): EconomyEnv | null => {
  if (!env.SERVICE_ACCOUNT_JSON || !env.FIREBASE_PROJECT_ID) return null;
  try {
    const sa = parseServiceAccount(env.SERVICE_ACCOUNT_JSON);
    return { serviceAccount: sa, projectId: env.FIREBASE_PROJECT_ID };
  } catch {
    return null;
  }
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

    if (
      url.pathname === '/me/award-match' ||
      url.pathname === '/me/daily-topup' ||
      url.pathname === '/me/lootbox/purchase' ||
      url.pathname === '/me/dev-grant'
    ) {
      if (request.method !== 'POST') {
        return new Response('method not allowed', { status: 405, headers: CORS_HEADERS });
      }
      const econ = economyEnv(env);
      if (!econ) {
        return new Response('economy not configured', { status: 503, headers: CORS_HEADERS });
      }
      const handler =
        url.pathname === '/me/award-match'
          ? handleAwardMatch
          : url.pathname === '/me/daily-topup'
            ? handleDailyTopup
            : url.pathname === '/me/dev-grant'
              ? handleDevGrant
              : handleLootboxPurchase;
      return handler(request, econ, CORS_HEADERS);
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
