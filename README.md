# 🌙 Dark Night Revenge v1
Original 3D night-city action game by **Muhammed Wali**. They took everything under a black sky — tonight, the city pays it back.

![Logo](assets/logo.webp)

## Run it (30 seconds)
```bash
cd dark-night-revenge
python3 -m http.server 8080
# open http://localhost:8080
```
No build step. Three.js is vendored locally (`vendor/three.module.min.js`, MIT license included) so it works offline after download.

## What's in v1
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

## Architecture
- `index.html` + `css/style.css` + `js/game.js` (single module, ~650 lines)
- `vendor/three.module.min.js` — Three.js r160 vendored for offline use
- `assets/logo.webp` — original logo
- `RESEARCH_20_GAMES.md` — 20 top offline games feature matrix (mechanics research only)
- `GAME_DESIGN_BIBLE.md` — 653-item design checklist (controls/HUD/systems/content/audio/tech/QA/roadmap)
- `APK_BUILD.md` + `android-wrapper/` — Android 9+ (minSdk 28) WebView wrapper skeleton
- `render.yaml` — Render **Static Site** blueprint (see deploy note)

## Deploy note (Render)
Use a **Static Site**, NOT a web service: static sites don't burn the shared 750 free instance-hours pool that SKY MD depends on as the only always-awake service. `render.yaml` is ready; parent/Wali decides when to deploy. Backend/API (leaderboards, cloud save) comes later with our own API keys kept server-side only — never in the client/APK.

## Roadmap to top-notch
1. **v2 APK:** compile wrapper (JDK 17 + Android SDK), signed APK, real-device test
2. **v2.5 Content:** garage/shop, wanted/police, more weapons/vehicles, districts
3. **v3 Native:** Godot/Unity rebuild — real models, vehicle physics, day/night, weather, bigger map
4. **v4 Online:** backend API, leaderboards, events, anti-cheat, cloud save

## Honest limits
v1 is a fast web prototype (~1MB) vs 186MB–2.5GB native rivals (Payback 3/Gangstar). It proves the loop, controls and identity. AAA visuals need the native phase + real art pipeline.
