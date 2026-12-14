import { useState, useEffect } from 'react';
// You may edit this file, add new files to support this file,
// and/or add new dependencies to the project as you see fit.
// However, you must not change the surface API presented from this file,
// and you should not need to change any other files in the project to complete the challenge
let lg: typeof console.log =
  process.env.NODE_ENV === 'production' ? ()=> undefined :console.log;
const cacheStore = new Map<string, unknown>();

const reqCacheStore = new Map<string, Promise<unknown>>();

type UseCachingFetch = (url: string) => {
  isLoading: boolean;
  data: unknown;
  error: Error | null;
};

function fetchDatafromUrl(incomingUrl: string): Promise<unknown> {
  lg("incoming url is >>>", incomingUrl);
  lg("cacheStore url hit ? ", cacheStore.has(incomingUrl));
  if (cacheStore.has(incomingUrl)) {
    // if the incomingUrl is already in the cache, we returned the cached data wid promise.resolve
    lg("hit url response datais >>>", cacheStore.get(incomingUrl));
    return Promise.resolve(cacheStore.get(incomingUrl));
  }

  const fetchPromisefromReqCache = reqCacheStore.get(incomingUrl);
  lg(" url from promisecache storeis ->", reqCacheStore.get(incomingUrl))
  if (fetchPromisefromReqCache) {
    // if the incomingUrl is already in the reqCacheStore, we returned the cached promise-
    // so multiple requests to the same url will not trigger multiple fetches api calls

    return fetchPromisefromReqCache;
  }

  const fetchPromise: Promise<unknown> = fetch(incomingUrl).then(res=> res.ok ?  res.json() : Promise.reject(new Error(`http error occured: ${res.status} `)) ).then(data => {
    
    if (reqCacheStore.get(incomingUrl) === fetchPromise) {
      lg(" data available data is?",data)

      // we set data after api call is done so other request with same url will read from cacheStore-
      //  and return from the first if itself
      cacheStore.set(incomingUrl, data);
      lg(" key added in cache store >>>?",cacheStore);
    }

    return data;

  }).finally(() => {
    lg("finally reached? url available ::>", reqCacheStore.get(incomingUrl));
    if (reqCacheStore.get(incomingUrl) === fetchPromise) {
      reqCacheStore.delete(incomingUrl);
    }
  });
  lg(" promise pending is?",fetchPromise);
  // now in here setting the promise in the reqCacheStore so that if another request comes in- 
  // for the same url, we can return the cached promise instead of making another fetch call
  reqCacheStore.set(incomingUrl, fetchPromise);
  return fetchPromise;
}


/**
 * 1. Implement a caching fetch hook. The hook should return an object with the following properties:
 * - isLoading: a boolean that is true when the fetch is in progress and false otherwise
 * - data: the data returned from the fetch, or null if the fetch has not completed
 * - error: an error object if the fetch fails, or null if the fetch is successful
 *
 * This hook is called three times on the client:
 *  - 1 in App.tsx
 *  - 2 in Person.tsx
 *  - 3 in Name.tsx
 *
 * Acceptance Criteria:
 * 1. The application at /appWithoutSSRData should properly render, with JavaScript enabled, you should see a list of people.
 * 2. You should only see 1 network request in the browser's network tab when visiting the /appWithoutSSRData route.
 * 3. You have not changed any code outside of this file to achieve this.
 * 4. This file passes a type-check.
 *
 */
export const useCachingFetch: UseCachingFetch = (url) => {

  const [data, setData] = useState<{url: string; result: ReturnType<UseCachingFetch> } | null>(null);
  const hasCachedData = cacheStore.has(url);

  useEffect(() => {
    // Skip fetching and state updates if this render already had cached data.
    // If the cache was filled after rendering, the miss path still updates state.
    if (hasCachedData) return;

    let active = true;

    setData(null);
    lg("in useff ", data);

    fetchDatafromUrl(url)
      .then(resis => {
        lg("getting resis?", resis);
        if (active) {
          setData({url, result: {
                            data: resis,
                            isLoading: false,
                            error: null,
                          },
          });
        }
      })
      .catch(error => {
        lg("reached catched :: error is ??", error)
        if (active) {
          setData({ url, result: {
                          data: null,
                          isLoading: false,
                          error: error instanceof Error
                            ? error
                            : new Error(String(error)),
                         },
          });
        }
      });

    return () => {
      lg("in cleanup useeff is:: activeis", active)
      active = false;
    };
  }, [url, hasCachedData]);

    // for sync cache checks on ssr as useff is not available on ssr
      if (hasCachedData) {
        return {
          data: cacheStore.get(url),
          isLoading: false,
          error: null,
        };
      }
    
  if (data?.url === url) {
    return data.result;
  }

  return {
    data: null,
    isLoading: true,
    error: null,
  };
};

/**
 * 2. Implement a preloading caching fetch function. The function should fetch the data.
 *
 * This function will be called once on the server before any rendering occurs.
 *
 * Any subsequent call to useCachingFetch should result in the returned data being available immediately.
 * Meaning that the page should be completely serverside rendered on /appWithSSRData
 *
 * Acceptance Criteria:
 * 1. The application at /appWithSSRData should properly render, with JavaScript disabled, you should see a list of people.
 * 2. You have not changed any code outside of this file to achieve this.
 * 3. This file passes a type-check.
 *
 */
export const preloadCachingFetch = async (url: string): Promise<void> => {
  await fetchDatafromUrl(url);
  // throw new Error(
  //   'preloadCachingFetch has not been implemented, please read the instructions in DevTask.md',
  // );
};

/**
 * 3.1 Implement a serializeCache function that serializes the cache to a string.
 * 3.2 Implement an initializeCache function that initializes the cache from a serialized cache string.
 *
 * Together, these two functions will help the framework transfer your cache to the browser.
 *
 * The framework will call `serializeCache` on the server to serialize the cache to a string and inject it into the dom.
 * The framework will then call `initializeCache` on the browser with the serialized cache string to initialize the cache.
 *
 * Acceptance Criteria:
 * 1. The application at /appWithSSRData should properly render, with JavaScript enabled, you should see a list of people.
 * 2. You should not see any network calls to the people API when visiting the /appWithSSRData route.
 * 3. You have not changed any code outside of this file to achieve this.
 * 4. This file passes a type-check.
 *
 */
export const serializeCache = (): string => {
  // The framework embeds this string in a single-quoted inline script.
  return encodeURIComponent(JSON.stringify(Array.from(cacheStore.entries())))
    .replace(/'/g, '%27');
};

export const initializeCache = (serializedCache: string): void => {
  const entries: [string, unknown][] = JSON.parse(decodeURIComponent(serializedCache));
  wipeCache();
  entries.forEach(([url, data]) => cacheStore.set(url, data));
};

export const wipeCache = (): void => {
  cacheStore.clear();
  reqCacheStore.clear();
};
