# ASHEN OATH 0.7.0 — Animation & Audio Pipeline

## Character animation

- All four hunters resolve to a 4×4 sheet: four columns of walk/idle cadence and four directional rows (down, left, right, back).
- Duelist uses the authored directional sheet. Warden uses a generated directional sheet. Hexer and Tinkerer use procedural pose variants derived from their class portraits.
- Runtime selects a frame from simulation time and player movement/attack/dodge state. Horizontal direction is mirrored where needed.
- Weapon presentation is class-specific: revolver for Duelist, shield/hammer for Warden, arcane focus for Hexer, mechanical tool/coil for Tinkerer.

## Enemies and bosses

- Eight enemy archetypes use a four-phase movement atlas. Frame cadence responds to chase, wind-up and recovery states. Enemy facing is mirrored to preserve target readability.
- Gravewarden, Bone Matriarch and Reaper use a dedicated four-phase boss atlas. Bosses receive unique aura color, scale, health bar and telegraph ring.
- These motion atlases use subtle procedural pose variants to provide frame cadence. They are not a substitute for final hand-animated attack/death sprite sheets.

## Spirits and combat VFX

- Ifrit: orbiting ember/flame glyphs and fire projectiles.
- Boreas: frost orbit, radial frost ring and frozen-state rim.
- Raijin: orbiting sparks and chain-lightning strokes.
- Gaia: earth shards/shield orbit.
- Dash trail, quickdraw muzzle flashes, dagger arc, hit flash, telegraph pulses and boss aura are rendered by Canvas. Effects are pooled and bounded by the run-level particle/projectile caps.

## Audio design

- AudioEngine produces an original procedural score in Web Audio. The score includes sub/low drones, a sparse minor-mode motif, soft bell accents and a Reaper tension layer. Stage transitions change the note palette and timing.
- SFX are synthesised locally: revolver, quickdraw, dagger, dodge, perfect dodge, dash, elemental hits, shield, smoke, turret, heal, soul, execution, boss and victory.
- Audio begins after a user gesture to comply with browser autoplay policy. No external audio downloads or licenses are required.
- For a commercial release, replace or layer these placeholders with recorded/mastered audio and commissioned animation.

## Performance and accessibility

- Atlas sampling disables image smoothing for crisp pixel edges.
- `prefers-reduced-motion` disables title/ambient CSS motion; gameplay telegraphs remain readable.
- Canvas draw calls remain in the existing render pass; simulation cadence is unchanged.
