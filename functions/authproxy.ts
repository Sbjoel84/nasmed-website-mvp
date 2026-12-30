// Relay between the site's /neon-auth rewrite (Render) and Neon Auth.
// Render adds "X-Forwarded-Host: <our domain>", which Neon Auth rejects with
// INVALID_HOSTNAME, and a static site can't remove it. This function does.
const authBase = process.env.NEON_AUTH_BASE_URL!.replace(/\/+$/, '');

const DROP = /^(host|forwarded|x-forwarded-host|x-forwarded-port|x-forwarded-proto|x-forwarded-server|x-real-ip|true-client-ip|cf-.*|cdn-loop|rndr-.*|connection|content-length|accept-encoding)$/i;

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const headers = new Headers(request.headers);
    for (const name of [...headers.keys()]) if (DROP.test(name)) headers.delete(name);

    const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
    const upstream = await fetch(`${authBase}${url.pathname}${url.search}`, {
      method: request.method,
      headers,
      body: hasBody ? await request.arrayBuffer() : undefined,
      redirect: 'manual',
    });

    // fetch() has already decompressed the body. Cookies pass through unchanged.
    const replyHeaders = new Headers(upstream.headers);
    replyHeaders.delete('content-encoding');
    replyHeaders.delete('content-length');
    return new Response(upstream.body, { status: upstream.status, headers: replyHeaders });
  },
};
