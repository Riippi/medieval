# Fior di Battaglia

A 16-bit style side-scrolling beat 'em up inspired by Fiore dei Liberi's *The Flower of Battle*.

**Play it: https://moriest.fi/medieval/**

Or open `index.html` in a browser. There is nothing to install or build.

| Action | Keys | Gamepad |
| --- | --- | --- |
| Move (double-tap to run) | Arrows / WASD | D-pad / stick |
| Strike | J / Z | X |
| Heavy (hold for posta di donna) | K / X | Y |
| Guard (time it to parry) | L / C | B, RB, RT |
| Jump | Space | A |
| Tutta volta (half the blue meter) | I / V | LB, LT |
| Start / pause | Enter / P | Start / Back |
| Mute, scanlines | M, T | |

## Testing

Add `?level=1` to `?level=4` to the address to start at that level (4 is the boss), for example `https://moriest.fi/medieval/?level=4`.
You start with full health and three lives, and a new game after a game over starts at the same level.

## Code

- `src/gfx.js`: pixel rasteriser, palettes, font, title lettering
- `src/rig.js`: characters, poses and animations
- `src/scenery.js`: the four painted stages
- `src/audio.js`: synthesised music and effects
- `src/game.js`: combat, enemies, boss, waves (tuning tables are at the top)
- `src/ui.js`: rendering, HUD, manuscript pages, game flow
- `src/main.js`: keyboard, gamepad, touch, main loop
- `music-test.html`: music player, including the unused tracks "Baccanale" and "Ferro e Fuoco"
