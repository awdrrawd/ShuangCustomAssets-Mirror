/**
 * 自定义悬浮提示：正常字号 + 自动换行。
 * BC 自带的按钮悬浮提示会把长文本压成一行小字，这里用 DrawTextWrap 自己画。
 */

/**
 * @param {string} text - 提示内容
 * @param {number} [width] - 提示框宽度
 */
export function drawHoverTooltip(text, width = 760) {
    if (!text) return;

    const mouseX = typeof MouseX === "number" ? MouseX : 1000;
    const mouseY = typeof MouseY === "number" ? MouseY : 500;

    // 粗略估算 CJK 字符占双倍宽度，避免提示框高度不够导致文字溢出
    let units = 0;
    for (const ch of String(text)) {
        units += /[\u1100-\u11ff\u2e80-\u9fff\uac00-\ud7af\uff00-\uffef]/.test(ch) ? 2 : 1;
    }
    const unitsPerLine = Math.max(10, Math.floor((width - 24) / 15));
    const lines = Math.max(1, Math.ceil(units / unitsPerLine));
    const height = Math.min(240, lines * 32 + 20);

    const left = Math.max(10, Math.min(mouseX + 18, 1990 - width));
    const top = Math.max(10, Math.min(mouseY + 18, 990 - height));

    // 外框 + 深色底，保证在任意房间背景上可读
    DrawRect(left - 3, top - 3, width + 6, height + 6, "#fff942");
    DrawRect(left, top, width, height, "#1b1b1b");
    DrawTextWrap(text, left + 12, top + 10, width - 24, height - 20, "White", undefined, 8, 30, "Top");
}
