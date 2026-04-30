Sprite naming convention for custom block art:

- File pattern: `t{type}_l{level}.png`
- Type range: `0..4`
- Level range: `1..5`
- Total files for full coverage: `25`

Examples:

- `t0_l1.png`
- `t2_l4.png`
- `t4_l5.png`

Recommended asset specs:

- Format: PNG with transparency.
- Suggested size: 128x128 or 256x256.
- Keep visual padding inside the image to avoid clipping on rounded tile corners.

Behavior:

- If a sprite exists and loads, it is rendered for its exact `type+level`.
- If missing or failed, the game automatically falls back to the default colored block style.
