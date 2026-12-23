# Per-Action Settings (Pose / Expression / Blink)

## What It Does

Characters in the game have different poses (arms, legs, full body), facial expressions and blink states. Different actions may need different texture positions and parameters.

All conditions are stored in the texture's `ActionSettings` map, keyed by an action: a pose combination (e.g. `Yoked+Kneel`), an expression (`Expression:Eyes:Shy`), blink (`Blink`), or a linked condition combining multiple atoms (e.g. `Yoked+Kneel<separator>Expression:Eyes:Shy`). Actions that do not match fall back to the global config (the default parameters in the edit panel).

## Pose Categories

| Category | Poses (UI labels) | Count |
|----------|-------------------|-------|
| Arm Pose | Arms Down, Yoked, Over The Head, Box Tie, Elbow Touch, Back Cuffs | 6 |
| Leg Pose | Standing, Kneel, Kneeling Spread, Legs Closed, Spread | 5 |
| Full Body Pose | Hogtied, All Fours | 2; overrides arm + leg |

An arm pose and a leg pose can combine (e.g. "Yoked + Kneel"). A full-body pose overrides both arm and leg poses.

> Pose names follow the English labels shown in the "Current pose" bar at the bottom of the edit panel.

## UI

The bottom of the edit panel shows the current pose info and the per-pose toggle:

```
Current pose: Yoked + Kneel    [Per-Pose: Off]
```

- **Current pose**: shows the character's current pose combination in real time
- **Per-Pose toggle**: click to toggle per-pose config for the current pose

## Workflow

### Enabling Per-Pose

1. Switch the character to the target pose (e.g. "Yoked + Kneel")
2. The bottom of the panel shows "Current pose: Yoked + Kneel"
3. Click "Per-Pose: Off"; it becomes "Per-Pose: On" (green)
4. All parameters in the edit panel (URL, offset, scale, etc.) now edit this pose's per-pose config
5. On first enable, all parameters are inherited from the global config (same as global)
6. Modify the parameters you need; preview updates live

### Switching Poses

While per-pose is enabled, switching the character's pose:
- The edit panel **auto-follows** to the new pose
- If the new pose already has per-pose config: loads that pose's config
- If the new pose has no per-pose config: falls back to global config mode (the previous pose's config is kept and not lost)
- You can enable per-pose for the new pose separately

### Disabling Per-Pose

Click "Per-Pose: On" to disable it:
- That pose's per-pose config is deleted
- The edit panel switches back to the global config

### Saving

Click the top-right checkmark "Confirm" in the edit panel:
- Saves **both** the global config and all enabled per-pose configs at once
- All configs are written to the item property at this moment
- You still need to click "Confirm & Exit" on the list page to sync to the server

### Canceling

Directly exiting (without clicking Confirm):
- **All changes are reverted**, including global and per-pose configs
- Restores to the original state before editing

## Common Scenarios

### Scenario 1: Different images per pose

```
Global:      default.png, OffsetX=1, OffsetY=1
Yoked+Kneel: yoked_kneel.png, OffsetX=15, OffsetY=-30
Hogtied:     hogtied.png, Rotation=90
```

1. Set the default image and parameters in the global config
2. Switch to "Yoked + Kneel"
3. Enable per-pose, modify URL and offset
4. Switch to "Hogtied"
5. Enable per-pose, modify URL and rotation
6. Click "Confirm" to save all configs

### Scenario 2: Hide the texture in a specific pose

```
Global:   Visible=true
AllFours: Visible=false
```

1. Switch to "All Fours"
2. Enable per-pose
3. Set "Shown" to off (done on the list page)
4. Click "Confirm" to save

### Scenario 3: Adjust offset only

```
Global: OffsetX=1, OffsetY=1
Kneel:  OffsetY=-30 (other params unchanged, inherited from global)
```

1. Switch to "Kneel"
2. Enable per-pose (all params inherited from global)
3. Modify only the Y offset
4. Click "Confirm" to save

> Even if you change only one parameter, per-pose saves the values of all fields. During rendering, the per-pose config takes precedence.

---

## Expression / Blink / Linked Combinations

Poses, expressions and blink share one unified Action selection page instead of a separate state config page.

- Open it from "Batch" at the bottom of the layer editor. The default view preserves the original pose-selection page layout and its arm/leg/full-body sections, with an added "Expressions" switch button at the bottom.
- Clicking "Expressions" opens the expression page: vertical group tabs (Eye Expressions including Blink, Eyebrows, Mouth, Blush, Emoticon; new or modded groups discovered at runtime are appended) on the left and a multi-select value grid on the right. The bottom row returns to "Pose Actions", enters batch editing for selected actions, or confirms/exits. Both pages share the same selection set, so poses, expressions and blink can be combined into linked conditions.
- Both pose and expression value buttons pair the game's native icon with text in the active UI language. Pose icons map to `Icons/Poses/<pose>.png` and expression icons to `Icons/Expressions/<group>/<value>.png` (Blink uses `Icons/WinkBoth.png`); if an icon fails to load or is missing, the localized text remains visible instead of leaving an empty button. Expression names are localized in all seven UI languages; unknown tokens added by the game fall back to a humanized English token and remain selectable.
- "Eye Expressions" includes Blink and all eye expressions; BC `Eyes`/`Eyes2` and Echo `左眼_Luzi`/`右眼_Luzi` are treated as one eye-expression group, generating canonical `Expression:Eyes:<value>` action keys that match each other (legacy keys using other eye groups also match).
- `Fluids` and `Pussy` are no longer shown in the selection page; existing legacy entries remain in `ActionSettings` and still participate in matching.
- Selecting multiple values in the same expression group creates alternative actions (e.g. Eyes Closed / Shy); selections across different expression groups, poses and blink are combined into linked conditions that must match together. For example, selecting Yoked + Kneel and Eye Expressions = Closed creates a linked action key; you can also select only poses or only expressions/blink.
- Click "Edit Selected Actions" to enter the batch editor: the top dropdown cycles through the selected actions and edits them together; the bottom button enables/disables the current action, then "Save & Back" returns to the action selection page.
- Configs use the same fields as the global config; unspecified fields inherit from the previous layer. Precedence: global → matching single-condition actions (pose → expression group order → blink) → more specific linked actions; within the same specificity the same pose → expression group → blink order applies.
- Expression values come from each appearance item's `Property.Expression`; blink uses the game's native `CanvasBlink`; there is no hard-coded expression list, so new game expressions and modded groups work automatically.
- Preview: while batch-editing an action, the preview forces that action's config (editing Blink previews the blink texture on the normal canvas too; linked actions also preview the associated pose). It does not change the real expression and does not sync to the server.
- Data lives in `ActionSettings`; legacy `PoseSettings` and `StateSettings` are migrated automatically on receive/open, strict import/export sanitizes against the current schema, and preserve-unknown mode keeps future action-type keys.
