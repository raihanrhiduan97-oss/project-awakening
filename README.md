# PROJECT AWAKENING — THE HUNTER SYSTEM
## Version 0.8: Special Mission Board

This is the first frontend prototype. It is designed mobile-first and uses only HTML, CSS and JavaScript.

### Included
- Hunter dashboard, level, rank and XP bar
- Daily quest checklist
- Worship goals: five daily prayers and minimum one Quran page
- Basic health counters (manual/prototype)
- Shadow Discipline: streak, weekly offense escalation, two random attribute debuffs
- Recovery Mission: 20 minutes safe physical activity + 10 minutes reflection
- AFK Dungeon offline-time simulation (prototype)
- Local browser storage
- PWA manifest and service worker

### Important prototype limitations
- Data is stored in the browser on this device only. It is not synced to Google Sheets.
- Do not use this prototype for sensitive personal records.
- AFK combat is calculated when the app is reopened; no background process runs while the app is closed.
- AFK simulation is capped at 12 hours per return in this prototype.
- The recovery and debuff logic is a prototype, not final balancing. Debuff expiry/clearing is not implemented yet.
- Prayer times, GPS, camera food analysis, automatic step tracking, cloud backup, authentication, equipment inventory, pets, skills and full battle engine are not yet implemented.
- Google Fonts is optional and uses an external connection; the app remains readable with system fallback fonts.

### Test locally
Open `index.html` in a modern browser. PWA installation and service worker require HTTPS or localhost. For a real PWA deployment, publish these files to an HTTPS host such as GitHub Pages.

### Next development stage
1. Confirm the UI and core interactions.
2. Add structured data model and settings.
3. Connect Google Apps Script + Google Sheets securely.
4. Add health, worship and mission modules.
5. Expand AFK combat, dungeon, inventory, equipment, pets and skill tree.


### Opening the v0.3.1 package
1. Download the ZIP file.
2. Right-click it and choose **Extract All**.
3. Open the extracted `PROJECT_AWAKENING_v0.3.1` folder.
4. Double-click `index.html` inside that folder.
5. Keep `index.html`, `styles.css` and `app.js` together in the same folder.

This hotfix also fixes loading saved data from earlier v0.1/v0.2 builds. The previous build could fail if the browser had an older saved profile without the new worship fields.


### v0.4 Hunter Daily Training
- Push-ups: 10 reps
- Sit-ups: 10 reps
- Pull-ups: 3 reps (assisted pull-ups or resistance-band rows can substitute)
- Indoor cycling: 10 minutes
- Indoor stepper: 5 minutes

These are starter targets, not a requirement to train intensely every day. Start with 2–3 strength sessions per week, allow recovery, and build gradually. Stop if an exercise causes pain. The app currently awards the configured activity XP when each item is checked; later builds can add editable targets and workout history.


### v0.5 Attribute Allocation
- Completing all five Hunter Conditioning targets awards 1 Attribute Point once per calendar day.
- The user manually allocates points to ATK, DEF, HP or MP.
- Prototype conversion: ATK +2, DEF +2, HP +10, MP +10 per point.
- Attribute points are not automatically assigned.
- Completing the program again on the same day does not award another point.
- This reward is separate from Worship tracking and Daily Completion Bonus.


### v0.6 Hunter Skill Tree
- Three branches: Assault, Guardian and Arcane.
- Earn 1 Skill Point for every 5 Hunter levels (Level 5, 10, 15, ...).
- Skill unlocks require the stated Hunter level, allocated attribute minimums, and prerequisite skills.
- Skills in this prototype are passive and modify Hunter attributes immediately.
- Active skills and cooldowns will be connected to the Hybrid Battle Engine later.
- Initial skills: Power Strike, Battle Instinct, Iron Wall, Vital Core, Mana Well and Arcane Focus.


## v0.7 — Hunter Armory
- Added a dedicated Armory tab with seven equipment slots.
- Added limited inventory capacity (20 item slots), equipment rarity, level requirements and set labels.
- Added equip/unequip and dismantle actions; equipped gear is protected from dismantling.
- Added chance-based upgrades from +0 to +10. Upgrade failure consumes the listed coins/stones but does not destroy the item or reduce its current level.
- Added Rookie Set and Shadow Monarch Set bonus framework. Two matching pieces grant +5 ATK/+5 DEF; four or more grant +10 ATK/+10 DEF/+50 HP.
- Added AFK dungeon material and equipment drop rolls. Drops are limited by available inventory capacity.
- Equipment and set bonuses affect Hunter ATK, DEF, HP and Combat Power.

### Upgrade chance and costs (prototype balance)
- Success chance starts at 90% and decreases by 6 percentage points per current upgrade level, with a 35% floor.
- Coin cost starts at 20 and increases by 25 per current upgrade level.
- Upgrade Stone cost starts at 1 and increases every three upgrade levels.
- Failure consumes the attempt cost but preserves the item and its current upgrade level.

### Important limitations
- This is still a local browser prototype. Inventory, equipment, coins and materials are stored in localStorage on this device only; there is no cloud sync or account login.
- Item catalogue, drop rates, upgrade odds and stat values are initial balancing values and can be tuned after playtesting.
- AFK drops are simulated on return to the app; the browser does not run combat while closed.


## v0.8 — Special Mission Board
- Added a dedicated Missions navigation tab.
- Create and edit custom missions with category, rank, objective, XP reward and deadline.
- Track mission progress from 0–100%.
- Optional image evidence upload (image under 700 KB); evidence is stored in local browser storage.
- Completing 100% moves a mission to Awaiting Review; the user must explicitly confirm before claiming XP.
- XP rewards are guarded against duplicate claims and are recorded in Mission History.
- Missions can be marked failed and archived without an XP reward.
- Mission data is stored locally in this browser and is not cloud-synced.

### Special Mission limitations
- Evidence and mission data are local to this browser/device. Clearing browser storage may remove them.
- Mission verification is a self-review step in this prototype, not an external AI or human review.
- No automatic deadline failure is applied; overdue missions remain visible and can be reviewed or archived.


## v1.0 — Personal Hunter Identity & Visual Armory
- Added a Hunter character preview in the Armory.
- Added a face-photo upload control. On mobile browsers, the file picker may offer the front camera via `capture="user"`.
- Photo processing runs locally in the browser: center crop, contrast/saturation adjustment, posterized tones, vignette and blue frame.
- The processed image is stored in localStorage and shown in the Hunter preview.
- Added reset avatar control.
- Added illustrated slot glyphs and larger item-art panels in the equipment inventory.
- No external AI API, paid service or image upload server is used.

### Avatar limitations and privacy
- This is a local cartoon-like filter, not generative AI face-to-anime conversion. It does not automatically synthesize a new full-body face-matched character.
- Original photo is read locally and transformed in the browser; the resulting compressed JPEG is stored in this browser's localStorage.
- Avoid very large images; maximum upload size is 8 MB. Clearing browser storage removes the saved avatar.
- Equipment item artwork currently uses stylized slot symbols; dedicated illustrated item assets and dynamic armor compositing are future enhancements.


## v1.0 — Clean Hunter Armory
- Removed Personal Hunter Avatar, face upload, camera capture and placeholder character artwork.
- Retained equipment slots, rarity, upgrades, inventory capacity, dismantling and set bonuses.
- Refined the Armory into a compact, image-free RPG equipment interface using clean slot glyphs and rarity styling.


## v1.1 — Qibla Compass
- Added an in-app Qibla Compass entry in the Islamic Lifestyle/Worship area.
- Uses device geolocation to calculate the initial Qibla bearing and device orientation sensors for live compass direction where supported.
- Requires HTTPS (or localhost), location permission, and a compatible phone/browser orientation sensor. Desktop browsers may show the bearing without live compass movement.
- Sensor readings can be affected by calibration, nearby metal/magnets and magnetic declination; verify direction if sensor accuracy is poor.
