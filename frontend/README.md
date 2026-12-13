# Cloud Cost Guard frontend

The public app opens with a browser-local cloud billing CSV review. Its optional invented example uses a separate, validated CCAC 1.1 report. See [supported uploads and privacy](../docs/billing-upload.md) and [architecture and trust boundaries](../docs/architecture-and-trust.md).

Use Node 24.x. Vite serves the app on the loopback interface and writes the production bundle to `build/`. Set `PORT` to change the default port (3000) or `DISABLE_HOT_RELOAD=true` to turn off file watching. The only client flag read from the environment is `REACT_APP_LUMEN_ENABLED`, which must equal `true` to enable the feature.

From this directory:

```bash
npm ci
npm start
```

The first start prepares the pinned Python/WebAssembly runtime on this machine. Uploaded billing rows are analyzed in the visitor's browser and kept in tab memory. Example-mode free-form Lumen questions use the serverless API; uploaded-report Lumen is a local prepared guide.

## Checks

```bash
CI=true npm test -- --watchAll=false --runInBand
npm run test:api
npm run test:pipeline
CI=true npm run build
npm run test:production-mount
npm run test:visual
```

The pipeline runtime's source revisions and dependency hashes are pinned in [`pipeline/sources.lock.json`](../pipeline/sources.lock.json). See [pipeline reproduction](../pipeline/README.md) before changing those snapshots. Keep credentials out of browser configuration.
