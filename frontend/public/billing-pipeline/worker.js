/* global loadPyodide */
// Pyodide 0.29.4 logs a failed streaming instantiation without rejecting
// loadPyodide. Observe that same request in this single-use worker only.
// Keep native streaming, avoid a second fetch and restore the API on exit.
async function loadLocalPython() {
  const instantiate = WebAssembly.instantiateStreaming;
  if (!instantiate) throw new Error('WebAssembly streaming unavailable');
  try {
    return await new Promise((resolve, reject) => {
      WebAssembly.instantiateStreaming = (...args) => {
        const pending = instantiate(...args);
        pending.catch(reject);
        return pending;
      };
      loadPyodide({ indexURL: new URL('./runtime/', self.location.href).href }).then(resolve, reject);
    });
  } finally {
    WebAssembly.instantiateStreaming = instantiate;
  }
}

// This worker runs the existing Python producers. Uploaded values enter Python
// through a JSON string, never as code. All fetched assets are same-origin code.
self.onmessage = async ({ data }) => {
  let reviewing = false;
  const progress = (message) => self.postMessage({ type: 'progress', message, reviewing });
  try {
    progress('Preparing the analysis tools on your device…');
    importScripts('./runtime/pyodide.js');
    // Fetch only the two bundled resources alongside the local runtime.
    const loadResource = async (name) => {
      const response = await fetch(new URL(name, self.location.href));
      if (!response.ok) throw new Error('The analysis tools could not be loaded. Please try again.');
      return response.json();
    };
    const slowLoad = setTimeout(() => progress('Still loading the tools. The first review can take over a minute on a slow connection.'), 6000);
    const [python, sources, provenance] = await Promise.all([
      loadLocalPython(),
      loadResource('sources.json'),
      loadResource('provenance.json'),
    ]).finally(() => clearTimeout(slowLoad));
    progress('Loading the final checks on your device…');
    let packageFailed = false;
    await python.loadPackage('jsonschema', { errorCallback: () => { packageFailed = true; } });
    if (packageFailed) throw new Error('Analysis package unavailable');
    for (const [name, content] of Object.entries(sources.files)) {
      const destination = '/guard_pipeline/'+name;
      python.FS.mkdirTree(destination.slice(0, destination.lastIndexOf('/')));
      python.FS.writeFile(destination, content, { encoding: 'utf8' });
    }
    reviewing = true;
    progress('Reviewing your bill with FinOps Lite and Watchdog…');
    python.globals.set('guard_payload', JSON.stringify(data));
    const result = python.runPython(`
import sys
sys.path.insert(0, '/guard_pipeline')
from finops_lite.ccac_json import loads_exact, dumps_exact
from tech_spend_command_center.billing import run_billing_pipeline
try:
    guard_result = dumps_exact(run_billing_pipeline(loads_exact(guard_payload)))
except (ValueError, KeyError, TypeError) as error:
    guard_result = dumps_exact({'error': str(error)})
finally:
    del guard_payload
guard_result
`);
    const bundle = JSON.parse(result);
    if (bundle.error) { self.postMessage({type: 'error', message: bundle.error}); return; }
    bundle.source_provenance = provenance;
    self.postMessage({type: 'result', bundle});
  } catch (error) {
    // Runtime diagnostics can include source data. Keep unexpected errors local
    // and return only this plain retry instruction to the page.
    if (!reviewing) self.postMessage({ type: 'error', code: 'TOOLS_UNAVAILABLE' });
    else self.postMessage({type: 'error', message: 'The local analysis could not finish. Please try again, or use a smaller export. Your bill was not sent anywhere.'});
  }
};
