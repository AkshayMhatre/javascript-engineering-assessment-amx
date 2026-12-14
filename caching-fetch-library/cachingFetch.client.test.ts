/** @jest-environment jsdom */
import React, { act } from 'react';
import { createRoot, Root } from 'react-dom/client';
import { useCachingFetch, wipeCache } from './cachingFetch';

const url = 'https://example-test.com/people';
const data = [{ name: 'Ada' }];
const response = (value: unknown) => ({ ok: true, status: 200, json: async () => value }) as Response;

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => { resolve = res; });
  return { promise, resolve };
}

function Probe({ requestUrl = url }: { requestUrl?: string }) {

  const result = useCachingFetch(requestUrl);
  return React.createElement('p', null, result.isLoading ? 'Loading' : result.error ? `Error: ${result.error.message}` : JSON.stringify(result.data));
}


const probe = (requestUrl = url) => React.createElement(Probe, { requestUrl });
let container: HTMLDivElement;
let root: Root | undefined;
let fetchMock: jest.Mock;

const originalFetch = Object.getOwnPropertyDescriptor(globalThis, 'fetch');
const actGlobal = globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean };


beforeEach(() => {
  
  wipeCache();

  actGlobal.IS_REACT_ACT_ENVIRONMENT = true;

  container = document.createElement('div');

  document.body.appendChild(container);
  fetchMock = jest.fn().mockImplementation(async () => response(data));
  
  Object.defineProperty(globalThis, 'fetch', { configurable: true, writable: true, value: fetchMock });
});

afterEach(async () => {
  if (root) await act(async () => { root!.unmount(); });
  root = undefined;

  container.remove();

  wipeCache();
  if (originalFetch) Object.defineProperty(globalThis, 'fetch', originalFetch);
  else Reflect.deleteProperty(globalThis, 'fetch');

  delete actGlobal.IS_REACT_ACT_ENVIRONMENT;
});

async function mount(element: React.ReactNode) {
  root = createRoot(container);
  await act(async () => { root!.render(element); });
}

test('parallel mounted hooks show loading then share one successful response similar to StrictMode checks', async () => {
  const pending = deferred<Response>();

  fetchMock.mockReturnValueOnce(pending.promise);

  await mount(React.createElement(React.StrictMode, null, probe(), probe(), probe()));

  expect(container.textContent).toBe('LoadingLoadingLoading');
  expect(fetchMock).toHaveBeenCalledTimes(1);

  await act(async () => { pending.resolve(response(data)); });

  expect(container.textContent).toBe(JSON.stringify(data).repeat(3));
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
