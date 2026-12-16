# Per-Pose Settings

## What It Does

Characters in the game have different poses (arms, legs, full body). Different poses may need different texture positions and parameters.

Per-pose settings let you set different texture parameters for each pose combination. Poses without a per-pose config fall back to the global config (the default parameters in the edit panel).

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

## State Binding (Expression / Blink)

Each layer can also bind to the game's facial expressions or blink state and use another set of texture parameters while that state matches.

- Open it from the "State" button at the bottom right of the layer editor.
- Available groups:
  - **Blink**: the game's native blink frame (`CanvasBlink`); it blinks for about 400ms roughly every 4–8 seconds and is disabled in photo mode. Useful for open-eye / closed-eye textures.
  - **Expression groups**: Eyebrows, Eyes (left/right), Mouth, Blush, Fluids, Emoticon, Pussy, and expression groups added by mods. Values are read at runtime from the game's `AllowExpression`, so new game expressions or modded expressions work without updating the plugin.
- Selecting a state value creates and enables its own config. The bottom bar switches to the state bar, where you can enable / disable it, reopen the state page, or go back to global.
- State configs support the same parameters as global configs (URL, offset, scale, rotation, opacity, mirror, background removal, visibility, etc.); unspecified fields inherit from global.
- Preview: while editing a state, the character preview forces that state as matched (editing Blink previews the blink texture on the normal canvas too). It does not change the character's real expression and does not sync to the server.
- Precedence: global → pose settings → matched expression states (merged in a fixed group order) → blink state (blink canvas only).
- When multiple expression states match, they override fields in fixed order (Eyebrows → Eyes → Eyes2 → Mouth → Blush → Fluids → Emoticon → Pussy, then modded groups); Blink applies last.
- Bindings are stored in each texture's `StateSettings` field and are preserved by import/export, item syncing, and the texture studio.
