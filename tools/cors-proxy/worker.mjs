/**
 * SCA 贴图加载代理（Cloudflare Pages advanced mode，部署为 `_worker.js`）。
 *
 * 只在贴图直连加载失败时才会被插件请求；请求形如：
 *   https://<项目>.pages.dev/?url=<URL 编码后的原图地址>
 *
 * 行为：
 * - 只代理 https 目标，拒绝 http / 带账号密码的地址
 * - GET / HEAD / OPTIONS，其余方法 405
 * - 上游 Content-Length 超过 25 MB 时返回 413，上游 12 秒未完成返回 502
 * - 强制返回单值 Access-Control-Allow-Origin: *，并透传 Content-Type / ETag /
 *   Last-Modified
 * - 上游响应在 Cloudflare 边缘缓存 1 小时；浏览器侧 2xx 缓存 5 分钟，
 *   这样同一房间反复渲染不会每次都回源到图床
 */

const MAX_BYTES = 25 * 1024 * 1024;
/** 必须短于插件默认的 15 秒图片超时，避免插件已经放弃、代理还占着上游连接 */
const TIMEOUT_MS = 12000;
/** 边缘缓存：同一张图在 Cloudflare 节点上只回源一次 */
const EDGE_CACHE_SECONDS = 3600;
/** 浏览器侧缓存：短一些，图片在原网址被替换后最多 5 分钟就能拿到新版本 */
const BROWSER_CACHE_SECONDS = 300;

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
                // Pages Functions 跑在 Workers 运行时，支持 fetch 的 cf 选项：
                // 即使上游回 no-cache，也在边缘缓存一份，重复请求不再回源
                cf: {
                    cacheEverything: true,
                    cacheTtl: EDGE_CACHE_SECONDS,
                    cacheTtlByStatus: { '200-299': EDGE_CACHE_SECONDS, '404': 60, '500-599': 0 },
                },
            });

            const length = Number(upstream.headers.get('Content-Length'));
            if (Number.isFinite(length) && length > MAX_BYTES) return plain('too large', 413);

            const headers = { ...CORS };
            const type = upstream.headers.get('Content-Type');
            if (type) headers['Content-Type'] = type;
            // 上游多半会回 no-cache / must-revalidate，透传会让浏览器每次都重新验证，
            // 等于每一帧渲染都再走一次网络；这里统一成短缓存
            headers['Cache-Control'] = upstream.ok
                ? `public, max-age=${BROWSER_CACHE_SECONDS}`
                : 'no-store';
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
