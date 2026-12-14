import { preloadCachingFetch, serializeCache,initializeCache, wipeCache } from './cachingFetch';

const url = 'https://example-test.com/people';
const mockData = [{ id: 1, name: 'akshay' }];

beforeEach(() => {

  wipeCache();
  jest.spyOn(globalThis, 'fetch').mockImplementation(
    async () => new Response(JSON.stringify(mockData))
  );
});

afterEach(() => {
  jest.restoreAllMocks();
});

test('prevents duplicate concurrent API requests', async () => {
  await Promise.all([
    preloadCachingFetch(url),
    preloadCachingFetch(url),
    preloadCachingFetch(url),
  ]);

  expect(fetch).toHaveBeenCalledTimes(1);
});

test('reuses cached response', async () => {
  await preloadCachingFetch(url);
  await preloadCachingFetch(url);

  expect(fetch).toHaveBeenCalledTimes(1);
});

test('serializes and restores cache', async () => {
  await preloadCachingFetch(url);

  const serialized = serializeCache();

  wipeCache();
  initializeCache(serialized);

  await preloadCachingFetch(url);

  expect(fetch).toHaveBeenCalledTimes(1);
});

test('fetches again after clearing cache', async () => {
  await preloadCachingFetch(url);

  wipeCache();

  await preloadCachingFetch(url);

  expect(fetch).toHaveBeenCalledTimes(2);
});

test('allows retry after failed request', async () => {
  jest.mocked(fetch).mockRejectedValueOnce(
    new Error('Network error')
  );
  await expect(preloadCachingFetch(url)).rejects.toThrow();
  await preloadCachingFetch(url);

  expect(fetch).toHaveBeenCalledTimes(2);
});