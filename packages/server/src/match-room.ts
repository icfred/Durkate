import { PROJECT_NAME } from '@durak/shared';

export class MatchRoom {
  constructor(
    private readonly _state: DurableObjectState,
    private readonly _env: unknown,
  ) {}

  fetch(request: Request): Response {
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('expected websocket upgrade', { status: 426 });
    }

    const pair = new WebSocketPair();
    const client = pair[0];
    const server = pair[1];

    server.accept();
    server.send(`${PROJECT_NAME}: connected`);
    server.addEventListener('message', (event: MessageEvent) => {
      const data = typeof event.data === 'string' ? event.data : '<binary>';
      server.send(`${PROJECT_NAME}: hello, ${data}`);
    });

    return new Response(null, { status: 101, webSocket: client });
  }
}
