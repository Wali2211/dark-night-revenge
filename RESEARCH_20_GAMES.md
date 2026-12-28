# Dark Night Revenge — Research: 20 Top Offline Games
*Public listings/mechanics research only (Dec 2026 sources below). We adopt genre mechanics as ORIGINAL equivalents — no assets, code, music, maps, names or art copied from any game.*

## Sources actually checked
- TellGamer, "Best GTA-Like Games for Android (2026): Free Picks That Work Offline" — https://tellgamer.com/best-gta-like-games-for-android-free-offline/
- VG Sources, "5 Best GTA-Like Games on Android" — https://vgsources.com/best-gta-like-games-on-android-for-open-world-crime/
- RockForge, "7 Best Games Like Sheru Bhai on Android" — https://rockforgestudios.com/blog/best-games-like-sheru-bhai-android
- GamerDP, "Best Offline Android Games in 2026" — https://gamerdp.com/best-offline-games-for-android-2026/
- AndroidGamesIn, "15 Best Android Games Without Internet in 2026" — https://androidgamesin.com/blog/android-games-without-internet
- VG Sources, "15 Free Offline Android Games" — https://vgsources.com/15-free-no-internet-games-for-android-that-you-can-play-offline/
- CloudsPress, "The 20 Best Offline Games on Android" — https://www.cloudspress.com/the-20-best-offline-games-on-android-that-dont-need-internet/
- Payback 3 test report (our own extraction analysis): `../advanced-engineering-scraper/test-payback3/REPORT.md` — custom native C/C++ engine, Vulkan, ~186MB XAPK, Pairip protection, ad SDKs. Lesson: top games are native + huge; our v1 web build is the fast prototype, native engine is the roadmap.

## Key findings from sources
- Gangstar Vegas = closest free GTA-style story campaign, 80+ missions, offline core (TellGamer/VG Sources).
- MadOut2 = biggest world, up to 200-player online, deep car tuning, offline solo mode.
- Payback 2 = lightweight (150–200MB, 2GB RAM), 50 campaign events, 7 cities, 9 modes — best for weak phones.
- Dude Theft Wars = ragdoll sandbox chaos, wanted stars, offline story + online.
- Shadow Fight 2 = silhouette fighting, six worlds, equipment upgrades, bosses, offline campaign.
- Dead Cells = premium roguelike, fully offline, permanent unlocks between runs.
- Asphalt Legends/8 = arcade racing spectacle, drifts/jumps, offline career portions.
- Traffic Rider = first-person bike traffic racing, 34 bikes, 90+ missions, day/night, offline tag.
- Premium paid titles = most reliable true-offline; F2P often needs setup/ads/IAP checks.

## The 20-game matrix
| # | Game | Genre | Core loop | Standout mechanics | Our ORIGINAL equivalent in Dark Night Revenge |
|---|---|---|---|---|---|
| 1 | Payback 3 | Open-world action | Story + gang territory + multiplayer modes | Custom native engine, Vulkan, huge city | Night-city arena, gang waves, revenge acts; native phase later |
| 2 | Payback 2 | Battle sandbox | Short events: races, turf wars, chases | 50 events, 7 cities, tanks/choppers, light size | Mission/wave structure, low-end quality tier |
| 3 | GTA San Andreas | Open-world crime | Story missions + free roam, stats | Three cities, character stats, huge map | District progression + XP/level stats (original city/story) |
| 4 | GTA Vice City | Open-world crime | Story + property empire | Neon 80s identity, businesses | Neon night identity (our own palette), territory income later |
| 5 | Gangstar Vegas | Open-world crime | 80+ story missions, gang wars | Closest free GTA campaign, offline core | 3-act revenge campaign structure |
| 6 | Gangstar New Orleans | Open-world crime | District missions | District-based gang progression | District unlocks on minimap (phase 2) |
| 7 | MadOut2 | Open-world racing/RP | Solo + 200-player RP, tuning | Deep car customization, crash physics | Car boost/ramming now; garage tuning phase 2 |
| 8 | Los Angeles Crimes | Sandbox crime | Free roam + community worlds | Extra modes, user worlds | Side activities list; editor far future |
| 9 | Dude Theft Wars | Ragdoll sandbox | Chaos sandbox, wanted stars | Physics comedy, mini-games | Wanted/heat system design (bible), physics props phase 2 |
| 10 | Rope Hero | Superhero sandbox | Swing/rope traversal + crime fighting | Grapple traversal identity | Grapple/zipline traversal idea (original) phase 3 |
| 11 | Shadow Fight 2 | Fighting RPG | Duels, gear upgrades, bosses | Silhouette art, timing combat | Boss fights (Lt. Vex), gear/armor progression |
| 12 | Dead Cells | Roguelike action | Runs, death, permanent unlocks | Branching routes, replayability | Wave escalation + permanent XP/level between runs |
| 13 | Asphalt Legends | Arcade racing | Career races, car collection | Drift/boost spectacle, jumps | Boost + drift feel, car collection phase 2 |
| 14 | Asphalt 8 | Arcade racing | Career + stunts | Nitro, barrel rolls, offline career | Nitro boost (Shift), stunt ramps phase 2 |
| 15 | Extreme Car Driving | Driving sim sandbox | Free drive, stunts, traffic | Open driving playground | Free-roam driving between missions |
| 16 | Traffic Rider | Bike racing | Traffic missions, unlock bikes | First-person speed, day/night | Night driving mood; bike vehicle phase 2 |
| 17 | Off The Road 2 | Off-road driving | Terrain exploration, vehicles | Physics terrain, boats/helicopters | Terrain district + vehicle variety roadmap |
| 18 | Rally Horizon | Rally racing | Stage rally, tuning | Realistic handling focus | Handling settings/sensitivity options |
| 19 | Minecraft | Sandbox survival | Build/mine/craft, survival | Infinite creativity, offline worlds | Crafting/upgrades design (bible); base hideout phase 3 |
| 20 | Stardew Valley | Life sim RPG | Farm, relationships, seasons | Deep self-contained offline loop | Safehouse/rest + NPC reputation design (bible) |

*Also noted from sources: Into the Dead 2 (chapter campaign), Eternium (offline ARPG loot), ATSS2/BattleOps-style offline shooters — chapter structure + loot drops adopted as pickups/mission acts.*

## What "very advanced" means for us (honest tiers)
- **v1 (this build):** playable 3D night city, car + on-foot, waves/boss, missions, minimap, synthesized audio, touch+keyboard+gamepad, quality tiers, save. ~1MB total vs 186MB–2.5GB rivals.
- **v2:** APK (Android 9+, minSdk 28), bigger map districts, garage/shop, wanted system, more weapons/vehicles, voiced cutscene cards.
- **v3 native:** Godot/Unity rebuild with real models, physics, day/night, weather, multiplayer backend with our own server-side API keys.
