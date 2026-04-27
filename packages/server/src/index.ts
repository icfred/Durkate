import { PROJECT_NAME } from '@durak/shared';

export { MatchRoom } from './match-room';

interface Env {
  MATCH_ROOM: DurableObjectNamespace;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/health') {
      return new Response(`${PROJECT_NAME}: ok`, { status: 200 });
    }

    if (url.pathname === '/ws') {
      const id = env.MATCH_ROOM.idFromName('hello');
      const stub = env.MATCH_ROOM.get(id);
      return stub.fetch(request);
    }

    return new Response('not found', { status: 404 });
  },
} satisfies ExportedHandler<Env>;
