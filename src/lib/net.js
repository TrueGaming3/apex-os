// fetch that gives up instead of spinning forever. A timeout throws an error
// named 'TimeoutError'; the caller's own Stop still throws 'AbortError'.
export async function fetchWithTimeout(url, { signal, timeout = 20000, ...opts } = {}) {
  const ctrl = new AbortController();
  let late = false;
  const stop = () => ctrl.abort();
  if (signal?.aborted) stop();
  signal?.addEventListener('abort', stop);
  const t = setTimeout(() => {
    late = true;
    ctrl.abort();
  }, timeout);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } catch (e) {
    if (late) throw Object.assign(new Error('That took too long. Check your connection and try again.'), { name: 'TimeoutError' });
    throw e;
  } finally {
    clearTimeout(t);
    signal?.removeEventListener('abort', stop);
  }
}
