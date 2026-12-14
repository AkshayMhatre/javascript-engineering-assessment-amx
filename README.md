# People Directory - Caching Fetch Library

A React and TypeScript based people directory with the server as fastufy and an MSW mock API. This solution completes the given caching library and adds repository tooling for development, testing and production builds.

Use Node.js 22 and npm. From the project root:

```bash
npm ci
npm start
```

Open http://localhost:3000 to access/visit both the application routes. MSW provides mock data without requiring a live people API.

## Task 1 - Repository Configuration

| The Configuration | Reason |
| --- | --- |
| Jest, ts-jest and jsdom | Automated tests for the caching library, SSR and React hooks. |
| TypeScript compiler | Type-checking independently of esbuild, which transpiles TypeScript without full type validation. |
| ESLint and Prettier | Static code checks and consistent formatting. |
| Cross-platform build | Retain the original esbuild approach, using Node.js filesystem operations instead of Unix-only commands. Copy the service worker from the installed MSW package to avoid version mismatches. |
| Nodemon and cross-env | Automatic rebuild and restart in development, with consistent environment settings on different operating systems. |
| Development dependencies | Build and test tools are separated from application runtime dependencies. |
| Fastify logging | Retain structured request logs, with configurable log levels and redaction of authorization and cookie headers. |
| Gitignore and Node version | Exclude generated files and local artifacts; use a consistent Node version and commit the npm lockfile. |

### Available commands

| Npm command | Purpose |
| --- | --- |
| `npm run dev` | Rebuild and restart on source changes. |
| `npm run build` | Build the minified server and production client bundles. |
| `npm run start:prod` | Start an existing build in production mode. |
| `npm test` | Run Jest tests. |
| `npm run test:watch` | Rerun tests during development. |
| `npm run test:coverage` | Generate a coverage report. |
| `npm run typecheck` | Run TypeScript validation. |
| `npm run lint` | Run ESLint checks. |
| `npm run format:check` | Check formatting with Prettier. |
| `npm run verify` | Run type-checking, lint, tests and the production build. |

Install development dependencies for the build stage. A runtime deployment can then use `node dist/server.js` with `NODE_ENV=production` set by the hosting environment, without relying on development-only command-line tools.


## Task 2 - Caching library

The implementation preserves the five original public functions in `caching-fetch-library/cachingFetch.ts`.

- Two module-level Maps store completed responses and in-flight promises, keyed by URL. Concurrent callers requesting the same URL reuse one promise instead of starting duplicate fetches.
- `useCachingFetch` reads completed data synchronously, fetches missing data in an effect and returns loading, data and error states. Effect cleanup prevents obsolete updates after a URL change or unmount.
- `preloadCachingFetch` uses the same fetching logic to populate the server cache before rendering.
- `serializeCache` and `initializeCache` transfer completed responses using encoded JSON, allowing the browser to restore data before hydration. Pending promises are not serialized.
- In here the `wipeCache` clears both Maps. Promise identity checks prevent older pending requests from repopulating cleared entries or deleting newer requests. Failed requests are removed from the pending Map so they can be retried.


## Testing and verification

The final Jest suite contains six core focused tests covering cache reuse, independent URLs, HTTP failure and retry, cache clearing, server rendering and cache restoration, and concurrent React hook consumers under StrictMode.

Local verification completed successfully: six tests passed across two suites, TypeScript reported no errors, esLint reported no errors (there's one `prefer-const` warning), and both bundles built were successfully.

The following browser scenarios were also manually checked:

| Route | Browser JavaScript  | Expected and observed UI |people API calls from browser |
| --- | --- | --- | --- |
| `/appWithoutSSRData` | Enabled | People directory | 1 |
| `/appWithoutSSRData` | Disabled | Loading... | 0 |
| `/appWithSSRData` | Enabled | People directory | 0 |
| `/appWithSSRData` | Disabled | People directory | 0 |

The API call counts exclude document, script and service worker requests.

## Known issues and next steps

- **Concurrent SSR requests:** The given framework clears a process-wide cache at the start of each page request. Now the overlapping SSR requests may interfere with one another. Request-scoped caching would isolate users and concurrent requests.

- **Cache lifecycle:** TTL, eviction, reactive invalidation and background refresh are not implemented; they were outside the requested functionality. 

- **Production logging:** Avoid logging complete API payloads in production. Keep structured operational logs and configure environment-specific debug logging.

- **Dependency security:** The latest local npm audit reported 25 findings (23 moderate and 2 high). Review runtime findings separately with `npm audit --omit=dev` and test dependency upgrades before deployment.
CI/CD and Deployment: A GitHub Actions workflow can execute dependency installation, TypeScript validation, linting, automated tests, and production builds on pushes and pull requests. Remote CI execution has not yet been verified.
For an enterprise production environment, this could be extended to a complete GitLab CI/CD pipeline with feature, release, and main branches, merge approval gates, versioned build artifacts, automated deployments, and one-click rollback capabilities.

Integration with Jira using ticket-based branch naming conventions, commit references, merge request updates, and automated test result reporting would improve traceability across development, testing, and release cycles. This would also provide better visibility into ticket progression throughout the sprint.

Docker and k8s-based packaging and environment-specific deployment automation could be introduced once the deployment infrastructure is defined.

- **Reliability and monitoring:** We can add health/readiness endpoints, graceful shutdown, fatal-error reporting and supervised restarts. Centralized logs, metrics, alerts and load testing (for example, Autocannon) would help validate production behaviour.

- **Live API:** MSW remains enabled for this assessment. A real deployment would require environment-specific API configuration and a review of how data is exposed and cached.

- **Local Development Environment:** A Docker-based development environment could ensure consistent Node.js versions, dependencies, and runtime configurations across Windows, Linux, and macOS. Source code changes could trigger automatic rebuilds and restarts through volume mounting and file watching, providing a consistent development experience across the team.

- **Monitoring and Observability:** Integrate Datadog APM or Prometheus and Grafana to monitor API latency, error rates, throughput, memory consumption, CPU utilization, and application availability. Configure alerts for abnormal behaviour and performance degradation.

- **Centralized Logging:**  Integrate Fastify's structured logs with Elasticsearch and Kibana for centralized log aggregation, searching, troubleshooting, and request tracing. Configure environment-specific log levels, sensitive data redaction, log retention policies, and automated deletion of expired logs.

- **Component Development:** Introduce Storybook for isolated development, documentation, and testing of reusable React UI components, including visual regression and accessibility testing.

- **Performance Testing:**  Introduce Autocannon for backend load testing and Lighthouse for frontend performance and accessibility assessments.

- **Technical Documentation:** Introduce JSDoc and TypeDoc for automated documentation of reusable libraries, public APIs, custom hooks, function contracts, and TypeScript interfaces. Swagger/OpenAPI could be introduced for REST API documentation, while Storybook could provide interactive documentation for reusable React UI components. Documentation generation could also be integrated into the CI pipeline to keep it synchronized with code changes.
