# Art, Animation & Audio Direction

## Visual direction

**Dark Gothic Pixel-Art target with high-contrast magical VFX.** The current canvas renderer uses procedural geometric forms and color-coded silhouettes. It is an implementation scaffold and not yet final sprite art.

Principles:
- Playfield stays dark and low-frequency; danger, player, projectiles and interactables have controlled high contrast.
- Every enemy needs a distinguishable silhouette and wind-up tell. Use shape + motion + icon/label, not color alone.
- Keep VFX readable when a large horde is visible; reduce flashes setting scales particles down.
- Player, enemy and boss hit states should communicate invulnerability, bleed, burn, freeze, stun and attack readiness.

## Sprite/animation asset plan

Target sprite sheets after the combat prototype is approved:

| Asset | Minimum states |
|---|---|
| Four player characters | Idle, 8-way walk/run, dodge, hit, death, attack, skill, perfect-dodge/riposte |
| Eight common enemies | Idle/move, wind-up, attack, recovery, hit, death; Hound charge and Wraith phase need distinct states |
| Three bosses | Idle/move, 3 phase attacks, wind-up, recovery, hit, death/defeat |
| Four Spirits | Idle/follow, attack/action, level-up/evolution effect |
| Environment | Floor tiles, boundary props, shrine, mimic, Mark, chest, portal |
| UI | Icons for resource, skill, Spirit, Relic, status and boss affix |

Animations should be short and readable. Perfect Dodge needs a clear flash/afterimage, sound cue, and attacker recovery. Sprite animation must not hide telegraphs.

## Visual effects

- Revolver: muzzle flash, projectile streak, impact spark.
- Dagger: short white arc, impact spark, bleed droplets.
- Dash: afterimage/trail, once-per-target hit marker, ring finisher.
- Ifrit: ember projectile fan and burn marker.
- Boreas: blue lane, visible Frost stacks, freeze ring.
- Raijin: chain line/arc from target to target.
- Gaia: orbiting stones, projectile impact and brief barrier pulse.
- Shrine/Mimic: different flame behavior and a readable cancel warning.

## Audio direction

The current audio is generated at runtime using Web Audio oscillators/noise: placeholder SFX and ambient tonal layers that change by stage and Reaper. It is not a final soundtrack or licensed recording.

SFX vocabulary: dry revolver crack, restrained blade swish, hollow dodge whoosh, distinct metallic perfect-dodge chime, short heavy Riposte impact, elemental signatures, Shrine hum, Mark contract sting, boss arrival cue, portal and Reaper final bell.

Mix priorities:
1. Telegraph and perfect-dodge cues remain audible over ambience.
2. Music must duck/leave spectral space for SFX.
3. Provide master/music/SFX sliders.
4. Add no sound that depends only on stereo position for critical gameplay information.
5. Ensure repeated hits are rate-limited to prevent audio spam during horde events.

## Final production requirements

Replace procedural placeholders with authored/licensed sprite sheets and audio; record source/license attribution; check frame consistency, loops, dimensions, compression, and mobile decode performance. Keep fallback procedural visuals if asset loading fails.
