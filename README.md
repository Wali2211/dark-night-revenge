# 🌙 Dark Night Revenge v2
Original 3D night-city action game by **Muhammed Wali**. They took everything under a black sky — tonight, the city pays it back.

![Logo](assets/logo.webp)

## Run it (30 seconds)
```bash
cd dark-night-revenge
python3 -m http.server 8080
# open http://localhost:8080
```
No build step. Three.js is vendored locally (`vendor/three.module.min.js`, MIT license included) so it works offline after download.

## What's new in v2 (top-notch upgrade)
- **Sound:** adaptive synthesized music (menu/combat/boss/victory layers: pad, bass, kick, hats, arp), 4 weapon sounds, spatial-ish enemy fire (distance volume + stereo pan), car engine RPM layers, footsteps, rain/storm thunder, UI clicks, master/music/SFX sliders, vibration toggle
- **Themes:** 6 city themes (Neon Cyan, Crimson Revenge, Gold Empire, Toxic Green, Midnight Purple, Mono Noir) recolor UI + neon signs + fog + lights; weather (clear/rain/storm/fog); time moods (dusk/midnight/dawn)
- **Customization:** outfit/pants/hair colors, car paint/underglow/wheels/spoiler/headlights (live in menu backdrop), weapon skins, crosshair styles, HUD scale/opacity, name/tag, 3 profile slots — all persisted
- **Gameplay:** 4 weapons (pistol/SMG/shotgun/rifle, 1–4/wheel/touch), shop + upgrades, garage, 5 enemy types (grunt/rusher/sniper/heavy/boss) with strafing AI, combo system, Revenge slow-mo meter (X), daily objective, achievements, boss HP bar, hit markers, damage numbers, kill feed, photo mode (H)
- **Controls (audited):** true multi-touch (joystick + aim drag + fire simultaneously, pointer-capture per control), hold-to-fire, aim-assist toggle, sprint hold/toggle, joystick dead zone, aim curves, gamepad (sticks/RT/RB/LB/Y/X/Start), live Control Test screen in Settings
- **Optimization:** particle/tracer object pools, shared geometries/materials, instanced streetlights, collision spatial grid, capped pixel ratio, FPS-adaptive auto-quality, auto-pause on tab hide, delta-time cap
- **Fast loading:** instant splash + progress bar, logo embedded as data URI (no 404 on Render), service-worker cache for web repeat loads, single-script APK bundle

## What's in v1 (still included)
- 3D neon night city: streets, lit towers, streetlights, moon/stars, fog, rain
- On-foot + drivable car (enter/exit, boost, ramming, headlights, underglow)
- Enemy gang AI: chase, strafe-range shooting, separation, boss (Lieutenant Vex)
- 3-act revenge campaign: 6 missions (reach, waves, cash collect, boss, finale)
- HUD: HP/armor/ammo/money/XP/level/wave, mission tracker, circular minimap, toasts
- Pickups: health, armor, ammo, cash · Save progress in localStorage
- **All sound synthesized in code** (WebAudio): engine, gunshots, hits, rain/city ambience, generated dark synth music loop — zero copyrighted audio
- Controls: WASD+mouse, touch joystick+buttons, gamepad (basic)
- Settings: quality Low/Med/High (Android 9 phones → Low), camera sensitivity, left/right-handed touch layout, button size/opacity, sound, rain

## Controls
| Action | Keyboard/Mouse | Touch | Gamepad |
|---|---|---|---|
| Move/drive | WASD | Left joystick | Left stick |
| Camera | Mouse drag / Q,E | Drag screen | Right stick |
| Shoot | Click / Space | 🔥 button | RT |
| Reload | R | ↻ button | RB |
| Enter/exit car | F | 🚗 button | Y |
| Sprint/boost | Shift | ⚡ button | L3 |
| Pause | P / Esc | II button | Start |
| Weapon switch | 1–4 / Tab / wheel | 🔫 button | LB |
| Revenge slow-mo | X | 🌙 button | X button |
| Photo mode | H | 📷 button | — |

## Architecture
- `index.html` + `css/style.css` + `js/game.js` (single module, ~1,140 lines)
- `vendor/three.module.min.js` — Three.js r160 vendored for offline use
- `assets/logo.webp` — original logo
- `RESEARCH_20_GAMES.md` — 20 top offline games feature matrix (mechanics research only)
- `GAME_DESIGN_BIBLE.md` — 653-item design checklist (controls/HUD/systems/content/audio/tech/QA/roadmap)
- `APK_BUILD.md` + `android-wrapper/` — Android 9+ (minSdk 28) WebView wrapper skeleton
- `render.yaml` — Render **Static Site** blueprint (see deploy note)

## Deploy note (Render)
Use a **Static Site**, NOT a web service: static sites don't burn the shared 750 free instance-hours pool that SKY MD depends on as the only always-awake service. `render.yaml` is ready; parent/Wali decides when to deploy. Backend/API (leaderboards, cloud save) comes later with our own API keys kept server-side only — never in the client/APK.

## Roadmap to top-notch
1. **v2 APK:** ✅ compiled + signed (`DarkNightRevenge-v2.apk`, version 2.0/code 2, minSdk 28) — real-device test next
2. **v2.5 Content:** garage/shop, wanted/police, more weapons/vehicles, districts
3. **v3 Native:** Godot/Unity rebuild — real models, vehicle physics, day/night, weather, bigger map
4. **v4 Online:** backend API, leaderboards, events, anti-cheat, cloud save

## Honest limits
v1 is a fast web prototype (~1MB) vs 186MB–2.5GB native rivals (Payback 3/Gangstar). It proves the loop, controls and identity. AAA visuals need the native phase + real art pipeline.
