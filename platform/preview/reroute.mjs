// Loaded into the application's process before it starts (NODE_OPTIONS=--import, see start.sh).
//
// In the preview the browser reaches everything through one private address, files included, so
// SUPABASE_URL is that address. The server itself cannot go through it (it would have to sign
// in to GitHub first), so its own calls to the stack are sent straight to this machine.
// Nothing in the application changes for this.
import { rerouted } from './addresses.mjs';

const original = globalThis.fetch;
globalThis.fetch = (input, init) => {
  if (input instanceof Request) {
    const url = rerouted(input.url);
    return original(url === input.url ? input : new Request(url, input), init);
  }
  return original(rerouted(String(input)), init);
};
