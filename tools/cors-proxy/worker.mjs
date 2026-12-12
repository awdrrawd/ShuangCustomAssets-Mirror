/**
 * SCA 贴图加载代理（Cloudflare Pages advanced mode，部署为 `_worker.js`）。
 *
 * 只在贴图直连加载失败时才会被插件请求；请求形如：
 *   https://<项目>.pages.dev/?url=<URL 编码后的原图地址>
 *
 * 行为：
 * - 只代理 https 目标，拒绝 http / 带账号密码的地址
 * - GET / HEAD / OPTIONS，其余方法 405
 * - 上游 Content-Length 超过 25 MB 时返回 413，上游 20 秒未完成返回 502
 * - 强制返回单值 Access-Control-Allow-Origin: *，并透传 Content-Type / ETag /
 *   Last-Modified / 上游 Cache-Control
 */

const MAX_BYTES = 25 * 1024 * 1024;
const TIMEOUT_MS = 20000;

const CORS = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Type',
};

function plain(message, status) {
    return new Response(message + '\n', {
        status,
        headers: { ...CORS, 'Content-Type': 'text/plain; charset=utf-8' },
    });
}

export default {
    async fetch(request) {
        if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
        if (request.method !== 'GET' && request.method !== 'HEAD') return plain('method not allowed', 405);

        const target = new URL(request.url).searchParams.get('url');
        if (!target) return plain('missing url', 400);
        if (target.length > 4096) return plain('url too long', 414);

        let upstreamUrl;
        try { upstreamUrl = new URL(target); } catch { return plain('invalid url', 400); }
        if (upstreamUrl.protocol !== 'https:' || upstreamUrl.username || upstreamUrl.password) {
            return plain('invalid url', 400);
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        try {
            const upstream = await fetch(upstreamUrl.toString(), {
                method: request.method,
                redirect: 'follow',
                signal: controller.signal,
                headers: { Accept: 'image/*,*/*;q=0.8' },
            });

            const length = Number(upstream.headers.get('Content-Length'));
            if (Number.isFinite(length) && length > MAX_BYTES) return plain('too large', 413);

            const headers = { ...CORS };
            const type = upstream.headers.get('Content-Type');
            if (type) headers['Content-Type'] = type;
            headers['Cache-Control'] = upstream.headers.get('Cache-Control') || 'public, max-age=3600';
            for (const name of ['ETag', 'Last-Modified']) {
                const value = upstream.headers.get(name);
                if (value) headers[name] = value;
            }
            return new Response(request.method === 'HEAD' ? null : upstream.body, {
                status: upstream.status,
                headers,
            });
        } catch {
            return plain('upstream fetch failed', 502);
        } finally {
            clearTimeout(timer);
        }
    },
};
