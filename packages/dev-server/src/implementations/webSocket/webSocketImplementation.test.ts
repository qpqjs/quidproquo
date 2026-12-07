import { buildTestQpqConfig } from '@qpqjs/testing';
import { defineWebsocket, QpqWebSocketEventProcessors, WebSocketEventType } from '@qpqjs/webserver';

import { request } from 'http';
import { Socket } from 'net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WebSocket } from 'ws';

import { processEvent } from '../../logic';
import { ResolvedDevServerConfig } from '../../types';
import { WsEvent } from './types';
import { findRegisteredWebSocketServer, sendMessageToWebSocketConnection } from './webSocketConnectionRegistry';
import { webSocketImplementation } from './webSocketImplementation';

// The connect/message/disconnect stories are not under test; only the socket bookkeeping is.
vi.mock('../../logic', async (importOriginal: () => Promise<Record<string, unknown>>) => ({
  ...(await importOriginal()),
  processEvent: vi.fn(async () => undefined),
}));

const WS_PORT = 47633;

// A syntactically valid handshake key (base64 of 16 bytes), the one from RFC 6455.
const SHARED_KEY = 'dGhlIHNhbXBsZSBub25jZQ==';

const openRawSocket = (key: string): Promise<Socket> =>
  new Promise((resolve, reject) => {
    const req = request({
      host: '127.0.0.1',
      port: WS_PORT,
      path: '/test-module/api',
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Version': '13',
        'Sec-WebSocket-Key': key,
      },
    });
    req.on('upgrade', (_res, socket) => resolve(socket));
    req.on('response', (res) => reject(new Error(`handshake refused with ${res.statusCode}`)));
    req.on('error', reject);
    req.end();
  });

const waitForConnections = async (count: number): Promise<Record<string, unknown>> => {
  const registered = () => findRegisteredWebSocketServer('test-module', 'api')?.connections ?? {};
  await vi.waitFor(() => expect(Object.keys(registered()).length).toBeGreaterThanOrEqual(count), { timeout: 2000, interval: 10 });
  return registered();
};

describe('sendMessageToWebSocketConnection', () => {
  it('reports false when no matching connection is registered', async () => {
    await expect(sendMessageToWebSocketConnection('svc-a', 'api', 'unknown-conn', { hi: true })).resolves.toBe(false);
  });
});

describe('webSocketImplementation connection ids', () => {
  let stop: (() => Promise<void>) | null = null;
  const sockets: Socket[] = [];

  beforeEach(async () => {
    const qpqConfig = buildTestQpqConfig([defineWebsocket('ws', {} as QpqWebSocketEventProcessors)]);
    stop = await webSocketImplementation({
      serverDomain: 'localhost',
      webSocketPort: WS_PORT,
      qpqConfigs: [qpqConfig],
      dynamicModuleLoader: async () => undefined,
    } as unknown as ResolvedDevServerConfig);
  });

  afterEach(async () => {
    sockets.splice(0).forEach((socket) => socket.destroy());
    await stop?.();
  });

  // The handshake key is chosen by the client, so two sockets presenting the same key must
  // not share a connection id: the second would replace the first in the registry and
  // receive everything addressed to it.
  it('registers two sockets that present the same handshake key as two connections', async () => {
    sockets.push(await openRawSocket(SHARED_KEY));
    sockets.push(await openRawSocket(SHARED_KEY));

    const connections = await waitForConnections(2);

    expect(Object.keys(connections)).toHaveLength(2);
    expect(Object.keys(connections)).not.toContain(SHARED_KEY);
  });
});

/** Opens a real websocket client against the dev server and resolves once the handshake is done. */
const openClient = (path: string): Promise<WebSocket> =>
  new Promise((resolve, reject) => {
    const client = new WebSocket(`ws://127.0.0.1:${WS_PORT}${path}`);
    client.once('open', () => resolve(client));
    client.once('error', reject);
  });

/** The websocket events handed to the (mocked) event processor so far, in order. */
const processedEvents = (): WsEvent[] => vi.mocked(processEvent).mock.calls.map((call: unknown[]) => call[0] as WsEvent);

/** Waits until an event of the given type has been handed to the event processor, and returns it. */
const waitForEvent = async (eventType: WebSocketEventType): Promise<WsEvent> => {
  const find = () => processedEvents().find((wsEvent) => wsEvent.eventType === eventType);
  await vi.waitFor(() => expect(find()).toBeDefined(), { timeout: 2000, interval: 10 });
  return find()!;
};

/** Waits for one registered connection and returns its id. */
const waitForConnectionId = async (): Promise<string> => {
  const [connectionId] = Object.keys(await waitForConnections(1));
  if (!connectionId) {
    throw new Error('no connection was registered');
  }
  return connectionId;
};

describe('webSocketImplementation over a real websocket client', () => {
  let stop: (() => Promise<void>) | null = null;
  const clients: WebSocket[] = [];

  beforeEach(async () => {
    vi.mocked(processEvent).mockClear();
    const qpqConfig = buildTestQpqConfig([defineWebsocket('ws', {} as QpqWebSocketEventProcessors)]);
    stop = await webSocketImplementation({
      serverDomain: 'localhost',
      webSocketPort: WS_PORT,
      qpqConfigs: [qpqConfig],
      dynamicModuleLoader: async () => undefined,
    } as unknown as ResolvedDevServerConfig);
  });

  afterEach(async () => {
    clients.splice(0).forEach((client) => client.terminate());
    await stop?.();
  });

  it('raises a connect event for a client that completes the handshake', async () => {
    clients.push(await openClient('/test-module/api'));

    const connect = await waitForEvent(WebSocketEventType.Connect);
    const connectionId = await waitForConnectionId();

    expect(connect).toMatchObject({ service: 'test-module', apiName: 'api', connectionId, sourceIp: '127.0.0.1', body: undefined });
  });

  it('raises a message event carrying the exact bytes of a text frame', async () => {
    const client = await openClient('/test-module/api');
    clients.push(client);

    client.send(JSON.stringify({ hello: 'wörld' }));

    const message = await waitForEvent(WebSocketEventType.Message);
    expect(Buffer.isBuffer(message.body)).toBe(true);
    expect((message.body as Buffer).toString('utf8')).toBe('{"hello":"wörld"}');
  });

  it('raises a message event carrying the exact bytes of a binary frame', async () => {
    const client = await openClient('/test-module/api');
    clients.push(client);
    const bytes = Buffer.from([0, 255, 16, 128, 10, 13]);

    client.send(bytes);

    const message = await waitForEvent(WebSocketEventType.Message);
    expect(Buffer.from(message.body as Buffer)).toEqual(bytes);
  });

  it('keeps the events of one connection in the order they arrived', async () => {
    const client = await openClient('/test-module/api');
    clients.push(client);

    client.send('first');
    client.send('second');
    client.close();

    await waitForEvent(WebSocketEventType.Disconnect);
    const seen = processedEvents().map((wsEvent) => (wsEvent.body ? `${wsEvent.eventType}:${wsEvent.body.toString()}` : wsEvent.eventType));
    expect(seen).toEqual([
      WebSocketEventType.Connect,
      `${WebSocketEventType.Message}:first`,
      `${WebSocketEventType.Message}:second`,
      WebSocketEventType.Disconnect,
    ]);
  });

  it('delivers a sent payload to the client as a JSON text frame', async () => {
    const client = await openClient('/test-module/api');
    clients.push(client);
    const connectionId = await waitForConnectionId();
    const received = new Promise<{ text: string; isBinary: boolean }>((resolve) => {
      client.once('message', (data, isBinary) => resolve({ text: data.toString(), isBinary }));
    });

    await expect(sendMessageToWebSocketConnection('test-module', 'api', connectionId, { n: 1, nested: { ok: true } })).resolves.toBe(true);

    await expect(received).resolves.toEqual({ text: '{"n":1,"nested":{"ok":true}}', isBinary: false });
  });

  it('forgets a connection and raises a disconnect event when the client closes', async () => {
    const client = await openClient('/test-module/api');
    clients.push(client);
    const connectionId = await waitForConnectionId();

    client.close();

    const disconnect = await waitForEvent(WebSocketEventType.Disconnect);
    expect(disconnect.connectionId).toBe(connectionId);
    expect(findRegisteredWebSocketServer('test-module', 'api')?.connections).toEqual({});
    await expect(sendMessageToWebSocketConnection('test-module', 'api', connectionId, {})).resolves.toBe(false);
  });

  it('refuses a handshake on a path no websocket is served at', async () => {
    await expect(openClient('/test-module/unknown')).rejects.toBeDefined();
    expect(processedEvents()).toEqual([]);
  });

  it('sends connected clients a close frame when it stops', async () => {
    const client = await openClient('/test-module/api');
    clients.push(client);
    await waitForConnections(1);
    const closed = new Promise<number>((resolve) => {
      client.once('close', (code) => resolve(code));
    });

    await stop?.();
    stop = null;

    // 1005 is "closed with a close frame that carried no status code"; a dropped socket reports 1006.
    await expect(closed).resolves.toBe(1005);
  });
});
