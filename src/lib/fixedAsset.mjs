/**
 * 固定资源（插件自身 CDN）的多源选择逻辑。
 *
 * 拆成纯函数，方便 Node 单测：真实运行时的图片状态由 getImage(url) 提供，
 * 这里只负责尝试顺序、「加载中先用它」的提前返回，以及结果是否已经可以缓存。
 */

/**
 * @param {string} filename
 * @param {readonly string[]} bases
 * @param {(url: string) => { loaded: boolean, failed: boolean }} getImage
 * @returns {{ url: string, settled: boolean }} settled=true 表示结果不会再变，可以缓存
 */
export function chooseFixedAssetUrl(filename, bases, getImage) {
    let lastUrl = `${bases[0]}/${filename}`;
    for (const base of bases) {
        const url = `${base}/${filename}`;
        lastUrl = url;
        const entry = getImage(url);
        if (entry.failed) continue; // 这个来源已确认失败，尝试下一个
        if (entry.loaded) return { url, settled: true };
        // 仍在加载中：先用这个来源，不提前尝试优先级更低的其余来源
        return { url, settled: false };
    }
    // 所有来源都已确认失败：返回最后一个 URL 作为兜底
    return { url: lastUrl, settled: true };
}

/**
 * 带缓存的解析器工厂；cache 可注入，方便测试缓存命中/未命中。
 * @param {readonly string[]} bases
 * @param {(url: string) => { loaded: boolean, failed: boolean }} getImage
 * @param {Map<string, string>} [cache]
 * @returns {(filename: string) => string}
 */
export function createFixedAssetResolver(bases, getImage, cache = new Map()) {
    return function resolve(filename) {
        if (cache.has(filename)) return cache.get(filename);
        const { url, settled } = chooseFixedAssetUrl(filename, bases, getImage);
        if (settled) cache.set(filename, url);
        return url;
    };
}
