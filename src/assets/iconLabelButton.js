/**
 * 带 BC 原生图标的文字按钮：有图标时左侧显示图标、右侧显示文字；
 * 图标缺失或加载失败时仍把文字居中显示，保持按钮可读。
 */
export function drawIconLabelButton(x, y, width, height, label, color, icon, iconSize = 28, tooltip = null) {
    DrawButton(x, y, width, height, "", color, null, tooltip, false);
    const iconLoaded = Boolean(icon && typeof DrawImageResize === "function" && DrawImageResize(
        icon,
        x + 5,
        y + (height - iconSize) / 2,
        iconSize,
        iconSize
    ));
    const left = iconLoaded ? x + 5 + iconSize + 4 : x + 2;
    const textWidth = iconLoaded ? x + width - 4 - left : width - 4;
    DrawTextFit(label, left + textWidth / 2, y + height / 2 + 1, textWidth, "Black");
}
