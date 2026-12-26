# Popeye Lander

## Art and code

JawkGames supplied the character references from JawkGames/popeyedefender (assets/src/hero.png and assets/src/poses.png). The sailor is based on E. C. Segar's 1929 Thimble Theatre character. New transparent hero and world sheets were made with OpenAI image generation. The icon, atlas and cover are derived with Sharp. Project scaffolding, Android preparation and platform utilities are adapted from the same studio repository.

- Phaser 4.3.0, Phaser Studio, MIT. See lib/LICENSE.md.
- Lilita One by Juan Montoreano, SIL Open Font License 1.1 via @fontsource/lilita-one. See lib/Lilita-OFL.txt.

## Audio

The sound effects use [Wyzowl SFX Kit](https://github.com/wyzowl/sfx-kit), CC0 1.0, from the studio Ogg library in JawkGames/popeyedefender, originally converted for JawkGames/popeyedigdog (04d817484f50111b106ed4417ac87ad1d29a677d).

| Ogg Vorbis file | Use | Source or processing |
| --- | --- | --- |
| click.ogg | Buttons | interface/click-button-medium |
| clear.ogg | Landing | notifications/notification-success-fanfare |
| pickup.ogg | Spinach and bonus | notifications/notification-success-sparkle |
| pop.ogg | Fuel | pops/pop-large-bubble |
| die.ogg | Low fuel | notifications/notification-failure-fall |
| motor.ogg | Engine loop | impacts/impact-medium-firm, slowed, filtered and looped |
| crash.ogg | Explosion | impacts/impact-medium-firm and pops/pop-large-bubble, slowed and layered with echo |

Music is orbit.ogg, the studio's original 32-second instrumental loop made with OpenAI Sound for Popeye Rocks and reused from JawkGames/popeyedefender. This track is separate from the CC0 effects.
