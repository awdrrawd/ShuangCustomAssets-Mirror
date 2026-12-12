/**
 * 《自定义贴贴》组员识别（纯函数，无 BC 全局依赖，便于单测）
 *
 * 严格规则：角色自己道具里的快照必须属于这个组 —— 摘掉道具、换组、重新放上的新道具
 * 都不算组员（见 group.js 的 characterInGroup）。
 *
 * 例外：进房/掉线重连后角色外观是分批到达的，某个组员道具里的快照可能还没落地，
 * 但房间内最新的组快照仍然列着他。宽限期内按快照把他补回组块，否则整组已经按锚点
 * 铺开、只剩他一个人留在原生槽位（表现为「成员分开了 / 重排不生效」）。
 * 宽限期结束后仍走严格规则，避免把已摘道具的人永久拉回。
 */

/**
 * @typedef {{ id: number, gid: string | null }} CharacterGroupState
 *   房间角色自己道具里的快照 gid；null = 没有快照/快照还没到达/快照不含自己
 */

/**
 * 从房间角色里挑出属于这份组快照的成员（返回快照里的成员记录，按传入顺序）。
 * @param {object} options
 * @param {{ gid: string, members: Array<{ id: number }> }} options.snap 房间内该 gid 的最新快照
 * @param {CharacterGroupState[]} options.characters 房间角色的自己快照状态
 * @param {boolean} [options.grace] 是否处于进房/重连宽限期
 * @returns {Array<{ id: number }>} 成员记录
 */
export function collectMembers({ snap, characters, grace = false }) {
    if (!snap?.gid || !Array.isArray(snap.members)) return [];
    const members = [];
    const seen = new Set();
    for (const character of characters ?? []) {
        const id = Number(character?.id);
        if (!Number.isInteger(id) || seen.has(id)) continue;
        const gid = typeof character.gid === "string" && character.gid ? character.gid : null;
        // 自己道具里明确写着别的组：一个角色只能属于一个组
        if (gid !== null && gid !== snap.gid) continue;
        // 快照还没到（摘道具后重新放上、或外观还在分批加载）：只在宽限期内补齐
        if (gid === null && !grace) continue;
        const member = snap.members.find((m) => Number(m?.id) === id);
        // 最新快照里没有他：已退出/被移出组（含离线被踢），不再绘制
        if (!member) continue;
        seen.add(id);
        members.push(member);
    }
    return members;
}
