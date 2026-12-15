// Jest has no Web Worker/WASM layout environment. Run the same vendored Python
// pipeline natively here; the runtime and browser suites verify the real worker.
import nativeBilling from '../../../../scripts/native-billing.cjs';
import { presentBillingBundle } from './pipeline';

export function nativeBillingReport(current, previous = [], options = {}, { mode = 'real' } = {}) {
  const files = items => items.map(({name,text})=>({name,text}));
  return presentBillingBundle(nativeBilling({
    current: files(current), previous: files(previous), options, mode,
  }));
}
