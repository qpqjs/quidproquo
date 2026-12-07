import { QPQBinaryData } from '@qpqjs/core';
import { buildTestQpqConfig } from '@qpqjs/testing';
import { defineApi } from '@qpqjs/webserver';

import * as http from 'http';
import * as net from 'net';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { processEvent } from '../logic';
import { DevServerPluginStop } from '../plugins/types/DevServerPluginStop';
import { ExpressEvent, ResolvedDevServerConfig } from '../types';
import { apiImplementation } from './apiImplementation';

// The story behind a route is not under test; only how a request is turned into the event it receives.
vi.mock('../logic', async (importOriginal: () => Promise<Record<string, unknown>>) => ({
  ...(await importOriginal()),
  processEvent: vi.fn(async () => ({
    result: { statusCode: 200, headers: { 'content-type': 'application/json' }, body: '{"handled":true}', isBase64Encoded: false },
  })),
}));

/** A port nothing else is listening on. */
const freePort = (): Promise<number> =>
  new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, () => {
      const { port } = server.address() as net.AddressInfo;
      server.close(() => resolve(port));
    });
  });

/** The events handed to the (mocked) event processor so far, in order. */
const processedEvents = (): ExpressEvent[] => vi.mocked(processEvent).mock.calls.map((call: unknown[]) => call[0] as ExpressEvent);

/** The first event handed to the event processor; fails the test if there was none. */
const firstEvent = (): ExpressEvent => {
  const [event] = processedEvents();
  if (!event) {
    throw new Error('no event reached the event processor');
  }
  return event;
};

/** The files of the first event; an empty list if it carried none. */
const firstEventFiles = (): QPQBinaryData[] => firstEvent().files ?? [];

/** The text a file part should arrive as: its bytes in base64. */
const base64Of = (bytes: Buffer | string): string => Buffer.from(bytes).toString('base64');

describe('apiImplementation request bodies', () => {
  let port: number;
  let stop: DevServerPluginStop;

  const routeUrl = (routePath: string) => `http://127.0.0.1:${port}/api/test-module${routePath}`;

  /** Sends a body exactly as given, for requests fetch would refuse to build or would tidy up. */
  const postRaw = (routePath: string, contentType: string, body: Buffer): Promise<number> =>
    new Promise((resolve, reject) => {
      const request = http.request(
        routeUrl(routePath),
        { method: 'POST', headers: { 'content-type': contentType, 'content-length': body.length } },
        (response) => {
          response.resume();
          response.on('end', () => resolve(response.statusCode ?? 0));
        },
      );
      request.on('error', reject);
      request.end(body);
    });

  beforeAll(async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    port = await freePort();
    stop = await apiImplementation({
      serverDomain: 'localhost',
      serverPort: port,
      qpqConfigs: [buildTestQpqConfig([defineApi('api')])],
      dynamicModuleLoader: async () => undefined,
    } as unknown as ResolvedDevServerConfig);
    const isListening = () =>
      fetch(`http://127.0.0.1:${port}/admin/service/log/list`)
        .then((response) => response.ok)
        .catch(() => false);
    await vi.waitFor(async () => expect(await isListening()).toBe(true), { timeout: 2500, interval: 50 });
  });

  beforeEach(() => {
    vi.mocked(processEvent).mockClear();
  });

  afterAll(async () => {
    await stop?.();
    vi.restoreAllMocks();
  });

  it('hands a multipart request to the route as json fields plus its files', async () => {
    const form = new FormData();
    form.append('title', 'Quarterly report');
    form.append('first', new Blob(['first file'], { type: 'text/plain' }), 'first.txt');
    form.append('note', 'two files');
    form.append('second', new Blob(['{"second":true}'], { type: 'application/json' }), 'second.json');

    const response = await fetch(routeUrl('/documents?draft=true'), { method: 'POST', body: form });

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ handled: true });
    const event = firstEvent();
    expect(event).toMatchObject({ method: 'POST', path: '/documents', query: { draft: 'true' }, isBase64Encoded: false });
    expect(JSON.parse(event.body)).toEqual({ title: 'Quarterly report', note: 'two files' });
    expect(event.files).toEqual([
      { base64Data: base64Of('first file'), filename: 'first.txt', mimetype: 'text/plain' },
      { base64Data: base64Of('{"second":true}'), filename: 'second.json', mimetype: 'application/json' },
    ]);
  });

  it('keeps the bytes of a binary file unchanged', async () => {
    const bytes = Buffer.from([0, 255, 16, 128, 10, 13, 45, 45, 0]);
    const form = new FormData();
    form.append('upload', new Blob([bytes], { type: 'application/octet-stream' }), 'data.bin');

    await fetch(routeUrl('/documents'), { method: 'POST', body: form });

    expect(firstEvent().files).toEqual([{ base64Data: base64Of(bytes), filename: 'data.bin', mimetype: 'application/octet-stream' }]);
  });

  it('keeps a file name that is plain ASCII with spaces and dots as it was sent', async () => {
    const form = new FormData();
    form.append('upload', new Blob(['x']), 'Final report v2.1 (signed).pdf');

    await fetch(routeUrl('/documents'), { method: 'POST', body: form });

    expect(firstEventFiles()[0]?.filename).toBe('Final report v2.1 (signed).pdf');
  });

  it('takes a file of several megabytes, as no size limit is set', async () => {
    const bytes = Buffer.alloc(3 * 1024 * 1024, 7);
    const form = new FormData();
    form.append('upload', new Blob([bytes]), 'large.bin');

    const response = await fetch(routeUrl('/documents'), { method: 'POST', body: form });

    expect(response.status).toBe(200);
    expect(Buffer.from(firstEventFiles()[0]?.base64Data ?? '', 'base64').equals(bytes)).toBe(true);
  });

  it('gives a multipart request with fields only an empty list of files', async () => {
    const form = new FormData();
    form.append('title', 'No attachments');

    await fetch(routeUrl('/documents'), { method: 'POST', body: form });

    const event = firstEvent();
    expect(JSON.parse(event.body)).toEqual({ title: 'No attachments' });
    expect(event.files).toEqual([]);
  });

  it('collects a repeated field into a list and a bracketed field into an object', async () => {
    const form = new FormData();
    form.append('tag', 'red');
    form.append('tag', 'blue');
    form.append('owner[name]', 'Sam');
    form.append('owner[team]', 'ops');

    await fetch(routeUrl('/documents'), { method: 'POST', body: form });

    expect(JSON.parse(firstEvent().body)).toEqual({ tag: ['red', 'blue'], owner: { name: 'Sam', team: 'ops' } });
  });

  it('leaves a json body as the exact text that was sent, with no files', async () => {
    const text = '{ "spaced" :  "as sent" }';

    await fetch(routeUrl('/documents'), { method: 'POST', headers: { 'content-type': 'application/json' }, body: text });

    const event = firstEvent();
    expect(event.body).toBe(text);
    expect(event.files).toBeUndefined();
  });

  it('gives a request with no body an undefined body and no files', async () => {
    await fetch(routeUrl('/documents'));

    const event = firstEvent();
    expect(event.body).toBeUndefined();
    expect(event.files).toBeUndefined();
  });

  it('refuses a field value larger than a megabyte without running the route', async () => {
    const form = new FormData();
    form.append('title', 'x'.repeat(2 * 1024 * 1024));

    const response = await fetch(routeUrl('/documents'), { method: 'POST', body: form });

    expect(response.status).toBe(500);
    expect(processedEvents()).toEqual([]);
  });

  it('refuses a multipart body that stops before its closing boundary without running the route', async () => {
    const cutShort = Buffer.from('--edge\r\nContent-Disposition: form-data; name="upload"; filename="cut.txt"\r\n\r\nhalf a fi');

    const status = await postRaw('/documents', 'multipart/form-data; boundary=edge', cutShort);

    expect(status).toBe(500);
    expect(processedEvents()).toEqual([]);
  });

  it('refuses a multipart request that names no boundary without running the route', async () => {
    const status = await postRaw('/documents', 'multipart/form-data', Buffer.from('anything'));

    expect(status).toBe(500);
    expect(processedEvents()).toEqual([]);
  });
});
