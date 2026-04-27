interface LobbyEntry {
  readonly matchId: string;
  readonly openedAt: number;
}

interface OpenBody {
  readonly matchId: string;
}

interface CloseBody {
  readonly matchId: string;
}

/**
 * Single Durable Object instance (keyed by `idFromName('main')`) that holds an
 * in-memory map of currently open lobbies. Match rooms call `/open` and `/close`
 * as their joinability changes; the worker proxies `GET /lobbies` to `/list`.
 *
 * In-memory only; cold start means empty list. Persistence and WSS push updates
 * are deferred until M5 / population justifies them.
 */
export class LobbyRegistry {
  private readonly lobbies = new Map<string, LobbyEntry>();

  constructor(
    private readonly _state: DurableObjectState,
    private readonly _env: unknown,
  ) {}

  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/list' && request.method === 'GET') {
      const list = [...this.lobbies.values()].sort((a, b) => a.openedAt - b.openedAt);
      return Response.json({ lobbies: list });
    }

    if (url.pathname === '/open' && request.method === 'POST') {
      const body: OpenBody = await request.json();
      if (typeof body.matchId !== 'string') return new Response('bad body', { status: 400 });
      this.lobbies.set(body.matchId, { matchId: body.matchId, openedAt: Date.now() });
      return new Response('ok');
    }

    if (url.pathname === '/close' && request.method === 'POST') {
      const body: CloseBody = await request.json();
      if (typeof body.matchId !== 'string') return new Response('bad body', { status: 400 });
      this.lobbies.delete(body.matchId);
      return new Response('ok');
    }

    return new Response('not found', { status: 404 });
  }
}
