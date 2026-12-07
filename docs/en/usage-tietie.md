# Custom Cuddle

"Custom Cuddle" is a multiplayer grouping item: it arranges up to 20 players in the same room into one group with a shared position, scale and draw order, so the whole group can pose or take a screenshot together.

It is separate from the "Custom Texture" item; Custom Cuddle does not load images.

## Rules

- Equip **Custom Cuddle** from the **Misc** (ItemMisc) inventory slot.
- One item belongs to one group; a group holds at most **20 members**.
- **Wearing the item is your membership**: removing it leaves the group immediately and notifies members in the room.
- A newly equipped item is blank and does not return to the old group; create or join again.
- The group is stored in each member's own item as an `SCTGroup` snapshot and syncs with the appearance; it persists across room changes and relogging.
- When the leader leaves the group, leadership passes to another member.
- Everyone is equal: any member can edit any member's placement; members in the room can also pull players in or kick members who left the room. "Leader" is a list tag, not a special permission.

## Panel

Click the item to open the panel. The current state decides the entry page:

| Page | Contents |
|------|----------|
| Home | **Create group!** or **Join cuddle!**; shown when you are not in a group |
| Join | Joinable groups in the room: name, leader, members / 20. Click a row to join; 5 groups per page, with paging when there are more |
| Members | Member list, 10 per page: number, nickname, MemberNumber, "Leader" / "(me)" tags. Click a member to edit their position |
| Pull | Players in the room who wear the item but are not in a group; click to pull them in |
| Manage | Members not in the room (offline / moved); kick them individually |
| Edit | Position, scale, order, pivot and flip for the selected member |

Member page footer: **Manage**, **Leave group**, **Pull in**. Use the `◀` `▶` arrows at the bottom right to page.

- The group disbands when the last member leaves; the panel returns to Home.
- After leaving or removing the item, a stale group left in the room will not pull you back when you re-equip the item.
- If a kicked member returns to the room and a newer snapshot no longer contains them, their stale snapshot is cleared so the old group cannot reclaim them.

## Adjusting Positions

Click any member on the Members page to open Edit; the whole group is previewed live in the appearance area.

| Action | Effect |
|--------|--------|
| Drag inside the character box | Adjust that member's X / Y offset |
| Drag a corner of the box | Scale that member (0.1–5.0×) |
| Drag the `↻` handle above the box | Rotate the member directly around the canvas center |
| Scroll over the character box | Scale by ±0.1 |
| Scroll over the X / Y / Scale / Order / Rotation rows | Step that value |
| `−` / `+` buttons | X and Y step by 10; scale steps by 0.1; rotation steps by 15° |
| Order `▲` / `▼` | Change draw order; list numbers stay contiguous 1..N |
| Pivot: Feet / Chest / Head | Choose the member's alignment point in multi-member stacking; it does not change the scale or rotation center |
| Flip `⇔` / `⇕` | Mirror the member horizontally / vertically |
| Rotation `−` / `+` | Rotate the member around the canvas center (-180° to 180°) |
| Reset position | Restore default offset, scale, feet pivot, no rotation and no flip |

Rotation and corner scaling always use the center of the texture box; the pivot only affects multi-member stacking. The selection box tilts with the body; dragging, corner scaling and wheel hit tests use the rotated quad.

> Upgrade note: rotations saved by older versions are rendered around the new canvas center, so their position may differ after upgrading.

Edits are previewed locally and do not send network requests immediately. Clicking **Confirm & back**, the top-right back button, or closing the dialog commits the whole edit once and broadcasts it.

Clicks made while dragging do not trigger panel buttons or the top-right exit.

## Escort

- Every member row has a **Lead** button; **any member** can press it. The current escort shows **Leading**; press again to clear.
- On a room change the escort sends a leash beep to online group members and they follow; leaving to the room list first also works because `ChatRoomLeashList` survives until the next room join. A member temporarily in another room is still pulled if their local snapshot is the same group.
- Offline members, players not wearing the item, members trapped by `Tethered` / `Mounted` / `Enclosed`, and members who disabled leashing stay put.
- The native-leash restriction only applies when a Cuddle member is the target; non-lead members can still leash players outside the Cuddle group normally.
- Being escorted never blocks a member from leaving the room manually; leaving releases the current link. Changing/clearing the escort or removing the item also releases it. If the member stays in the group, a later escort room change may re-link them; clear the escort or remove the item to stop following.

## Room Layout

- The group arrangement takes effect only when at least **2 members** of the group are present.
- Members form a contiguous block in the room's character list. The block starts at the current slot of the lowest-order present member, members are ordered inside the block, and new members append at the end.
- Order is draw order: **member 1 is drawn first (furthest back), higher numbers are drawn later and in front**.
- The group anchors on the top-row slots of the current page, then centers horizontally using all present members so the lower row is not pushed off-screen.
- The adjustment only changes drawing, not the character's real room slot; name labels stay at their native slots.
- In two-page rooms (more than 10 players), if the current page contains part of the group, missing members are drawn in order before or after the visible block. Supplemented members draw bodies only, without names. A group entirely on the other page is not supplemented.
- `/focus`, character details, item details and dialog views skip cross-page supplementation.

## Room Hover Halo and Body Click

- When a Cuddle group (2+ members) is in the room, hovering a Cuddle member's **actually drawn body** outlines it with a cyan halo. Ordinary players are not highlighted.
- With **Click cuddled bodies** enabled (default), clicking a body that Cuddle moved or rotated selects that player; transparent pixels pass through to the player behind, and overlapping bodies resolve to the topmost opaque one.
- Native room slots still work: clicking a member's original slot or their pinned name label selects them as before. Native behavior wins; the halo only previews who a click would select.
- Only active in the chat room character view: character/item dialogs and `/focus` disable it. Members supplemented from the other page are not clickable.
- Both toggles live under **Settings → Cuddle settings** and are independent: "Cuddle hover halo" and "Click cuddled bodies".
- While a member is highlighted, their name label (pinned at the native slot) gains a halo-colored outer outline while its fill keeps the original color; it returns to normal when the pointer moves away.
- **Settings → Cuddle settings → Customize style** opens a separate page: a live preview of the halo on your current character on the left, and color / edge thickness / glow blur / opacity on the right. **Reset to defaults** restores cyan / 1px / 1px / 50%.
- **Other cuddle mods** (off by default): when enabled, the hover halo and body click also apply to bodies positioned by other mods (e.g., Echo's cuddle), and clicking the body opens that character's interaction; when off, only this plugin's groups are affected.
- The halo only samples character bodies (furniture and background are always drawn before characters); while the pointer rests on one spot, the composed halo is cached instead of recomputed every frame.

## Sync Rules

Each member stores a full group snapshot in their own Cuddle item (group ID, version, members and each member's own placement parameters). Three hidden messages speed up synchronization:

- `SCT_Group`: broadcast the latest snapshot after create, join, pull, edit or kick;
- `SCT_GroupSync`: request the latest snapshot after entering a room or reconnecting;
- `SCT_Leave`: instant notice when a member removes the item.

The higher version wins; equal versions compare the operator's MemberNumber. Every edit bumps the version and writes the operator's copy; other clients scan the room and adopt the newest snapshot instead of letting a sender overwrite their state directly, which avoids lost updates when several members edit at once. Appearance sync remains the durable channel; the instant messages only make state arrive sooner.

## FAQ

**No Create / Join buttons after equipping?**
Make sure the item is in the Misc slot and open the panel by clicking the item.

**Joined but the room looks unchanged?**
At least 2 members must be in the same room; a one-person group does not rearrange. The other client may still be waiting for appearance sync; reopen the item or change rooms to refresh.

**Can't remove the item while restrained by something else?**
Custom Cuddle is not a restraint. When you cannot interact, its menu offers **Remove** instead of **Struggle**; clicking it takes the item off directly without starting the struggle minigame.

**A player is missing from the Pull list?**
They must equip Custom Cuddle first and not already be in a group.

**An offline member stays in the list?**
Offline members are kept so the group survives relogging; kick them from **Manage** if needed.

**Need to debug placement?**
Run `SCA_TietieDebug()` in the browser console to get the current anchors, natural slots and cross-page plan.
