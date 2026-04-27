import { PROJECT_NAME } from '@durak/shared';

export { MatchRoom } from './match-room';

interface Env {
  readonly MATCH_ROOM: DurableObjectNamespace;
}

const MATCH_PATH = /^\/match\/([A-Za-z0-9]+)\/ws$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return new Response(`${PROJECT_NAME}: ok`, { status: 200 });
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
