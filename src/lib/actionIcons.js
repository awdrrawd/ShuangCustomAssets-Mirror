/** BC 原生动作图标路径：姿势 Icons/Poses/<名>.png，表情 Icons/Expressions/<组>/<值>.png */

export const BLINK_ACTION_ICON = "Icons/WinkBoth.png";

export function poseIconPath(poseName) {
    if (!poseName) return null;
    return `Icons/Poses/${encodeURIComponent(String(poseName))}.png`;
}

export function expressionIconPath(group, value) {
    if (!group || !value) return null;
    return `Icons/Expressions/${encodeURIComponent(String(group))}/${encodeURIComponent(String(value))}.png`;
}
