export const origin = process.env.APP_ORIGIN;
export const stackUrl = process.env.PREVIEW_STACK_URL;
if (!origin || !stackUrl) throw new Error('APP_ORIGIN and PREVIEW_STACK_URL are not set: run preview/start.sh');
if (!['127.0.0.1', 'localhost'].includes(new URL(stackUrl).hostname)) throw new Error('The preview runs only on the local stack.');

/** An address of the stack behind the preview's own address, as this machine reaches it; any other address as it is. */
export function rerouted(url) {
  const { origin: from, pathname, search } = new URL(url);
  return from === origin && /^\/(auth|rest|storage)\/v1\//.test(pathname) ? `${stackUrl}${pathname}${search}` : url;
}
