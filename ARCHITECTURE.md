# APEX OS architecture

A React + Vite single-page app, installed to the iPhone home screen as a PWA and hosted on GitHub Pages. There is no server. Every push to `main` deploys through `.github/workflows/deploy.yml`.

## Data
- All saved data is one state object. `src/state/store.jsx` is the only place it is loaded and saved. Changes go through `updateMasterState(fn)`, which gets a private copy to change.
- **Where it lives** (`src/state/persist.js`):
  - Main copy: IndexedDB database `apex_os`, store `kv`, key `master`. Much more room than localStorage's ~5 MB.
  - Fallback mirror: `localStorage['apex_os_v1_master_data']` (the original location), written about 3 s after changes settle and whenever the app is hidden. If it no longer fits, nothing breaks as long as IndexedDB saved.
  - Restore points: IndexedDB store `snapshots`, one per day (newest 7) plus the newest 5 `before-import-<time>` / `before-restore-<time>` points. `looksLikeBackup` (lib/backup.js) checks a file before it is imported.
  - In-progress things (`src/lib/live.js`): `saveLive/readLive/clearLive` keep a running voice-coach run, cooking step and kitchen timers in `localStorage` (`apex_live_run|cook|timers`), outside the saved state. The one exception to "never use localStorage directly". Cleared by `eraseAllData()`.
  - Demo: `meta`-tracked demo days store what the demo wrote (`base`), so `removeDemo` takes out only that.
  - `removeDemoAutopilot` (in `demo.js`) reads the Autopilot log's undo lists to also remove groceries, favorites and tasks Autopilot made from demo data. New Autopilot rules that create things need an undo entry for this to work.
  - Optional fields added 2026-12-28 (old data without them works): task `due`, `missedTime`, `expires`, `didMilestone`; goal `manualFor`; `prepSession.shoppedFor`.
- **Loading** is async: `StoreProvider` shows a blank screen until `loadState()` finishes. It reads both copies and uses whichever has the newer `meta.savedAt`. The first time after the upgrade it copies localStorage data into IndexedDB, reads it back to check it, then moves old localStorage restore points over and frees their space. The localStorage master copy is never deleted. If IndexedDB isn't available, the app keeps working on localStorage alone (`storageMode: 'ls'`).
- **Saving**: IndexedDB writes run one at a time, newest last. If IndexedDB fails, the change goes straight to localStorage. `saveError` is set only when no copy saved, and `App.jsx` shows a banner (Save a backup / Try again).
- Loading deep-merges saved data over `defaultState()` from `src/state/defaults.js`, so a field added later is filled in without touching existing values. Day logs are merged with `emptyDay()` too.
- **Rule for new fields:** add them to `defaultState()` or `emptyDay()` with a safe empty value. Never rename or delete an existing field. Turning a module off hides it and never deletes its data. Never read or write app data in localStorage directly; go through the store.
- **Backups** (`src/lib/backup.js`): `shareBackup(state, updateMasterState)` shares the JSON backup and sets `meta.lastBackup`. Backups never contain `settings.apiKey`, `usdaKey`, the PIN or `calendar.googleUrl`; importing keeps the keys already on the phone (`keepLocalSecrets`). CSV export is unchanged.
- `eraseAllData()` in the store clears IndexedDB and localStorage and reloads.
- `src/state/derive.js` computes everything that isn't stored, such as targets, streaks, readiness, PRs, XP and CSV export.
  - Readiness steps: `stepsFinal(day)` (whole day known) and `stepsIssue(state)` (synced steps look wrong: `settings.stepsCheck` from a typed real total, or `day.stepsLog` from `applyHealth`). While there's an issue, synced yesterday steps are left out of readiness unless `day.stepsManual`.

## Layout of `src/`
- `tabs/`: screens. `Home.jsx`, `Screens.jsx` (category screens), `More.jsx` (settings), with folders per area (`today`, `train`, `horizons` = food and kitchen, `mind`, `plan`, `life`, `insights`). The `plan` and `life` folders both feed the one **Life** tab (see Navigation).
- `components/`: shared UI (`ui.jsx`: cards, sheets, toasts), the dock, timers, `QuickAdd.jsx` and `TellApex.jsx`.
- `lib/`: logic without UI. `claude.js` holds every Claude API call. `tell.js` is Tell APEX. Also `quickadd.js` (offline plain-words parser), `workout.js`, `kitchen.js`, `pantry.js`, `tasks.js`, `recur.js`, `health.js` (Apple Health links), `net.js` (`fetchWithTimeout`, use it for every network call) and `util.js`.
- `lib/viewportHeal.js` (installed in `main.jsx`): workaround for the iPhone Home Screen bug where the viewport stays shrunk or shifted after the keyboard closes and pinned things float too high. When no field is in use and things are still, it hides and re-shows `#root` for one layout pass and restores every scroll position. At most 3 tries until a field is used again. Does nothing in a browser tab.
- `data/`: built-in content: exercises, starter recipes (`meals.js`, with `visibleMeals(state)` to hide removed ones and eating-out guides), the recipe library (`data/library/`), gyms, poses and demo data.

## AI
- `lib/claude.js` calls `api.anthropic.com` straight from the browser with the user's own key, which is stored only on the phone. It asks for JSON matching a schema.
- Haiku only: `CLAUDE_MODEL` in `lib/claude.js` is the single model id, and every request uses it. Callers don't pass a model, there is no picker, and the `fallbacks` parameter is never sent. `settings.model` is kept for old backups but `normalize()` always sets it to Haiku.
- Tell APEX (`lib/tell.js`) sends the message along with the list of exercise ids, habit ids and mood tags. Claude returns one structured answer. `planItems()` turns it into review items, each with its own `apply(draft)`. Nothing is written until the user taps Add.

## Siri
iOS Shortcuts can't open a Home Screen web app or write to its storage. The "Tell APEX" shortcut copies `APEX-TELL: <what you said>` to the clipboard. `SiriPastePill` (in `components/TellApex.jsx`) reads the clipboard when you tap it and hands the text to Tell APEX. `lib/siri.js` holds the marker, the parser and the duplicate guard.

## Cross-screen events
Hosts mounted in `App.jsx` listen for window events so any screen can open them: `apex-open-recipe` (`{ id, servings? }`), `apex-plan-recipe`, `apex-open-library` (`openLibrary({ cat, focus, pick, prepOnly })`), `apex-open-prep`, `apex-cook-start` (closes the library and prep sheets) and `apex-tell` (`openTell({ text, listen, run })`).

## Gestures (`components/gestures.jsx`, `components/AppGestures.jsx`)
- `SwipeRow`: wrap a list row. Props: `onDelete`, `onEdit`, `actions` (extra swipe buttons), `menu` (extra hold-menu items), `title`. Uses pointer events with `touch-action: pan-y`, so vertical scrolling stays native. New list rows should use it.
- `Holdable`: hold-for-menu on tiles and cards that shouldn't swipe.
- `MenuHost` (mounted in `App.jsx`) shows the hold menu. Open it from anywhere with `openMenu({ rect, items, title })`.
- `withUndo(updateMasterState, message, fn)`: runs a change and offers Undo. `diffForUndo` records what `fn` changed, walking into objects such as `days`; lists of items with `id` are recorded item by item (removed, changed, added). `applyUndo` puts back only those items, so anything added or edited during the Undo window survives.
- `haptic(kind)`: `navigator.vibrate` where it exists, otherwise the iOS 18 switch-checkbox tap; silent elsewhere.
- `Sheet` (in `ui.jsx`) closes on a downward drag, using touch events so the drag can take over from the content's scroll at the top. Add `data-no-sheet-drag` to opt an element out.
- `useEdgeSwipeBack` and `usePullToRefresh` are wired in `App.jsx`. Both stand down while a sheet or menu is open; pull to refresh also waits out running timers and workouts. Add `data-no-pull` to opt out.

## Autopilot (`lib/autopilot.js`, `components/Autopilot.jsx`)
- `RULES` lists all 53 rules with a key, group, kind and wording for Settings. `autopilot.off[key] = true` turns one off; new rules are on by default.
- **Auto rules** (`AUTO`, run in `AUTO_ORDER` by `runAutopilot(draft)`) change data. Each returns `{ text, undo }`, where `undo` is a short list of id-based steps (`taskDate`, `remove`, `restore`, `groceryBack`, `planShopped`, `book`, `listDone`, `fast`, `once`, `set`). `undoEntry(draft, entry)` replays them in reverse, touching only those items, and rests that rule until tomorrow so it doesn't redo the change. Rules must be idempotent; one-time work is keyed in `autopilot.once`.
- `AutopilotHost` (mounted in `App.jsx`) runs `previewAutopilot` on a copy first and only writes when something would change. It runs on open, after 10 minutes in the background, and every 10 minutes.
- **Tips** come from `tips(state)`: cards with actions. An action is `apply(draft)` (runs through `withUndo`), `logFood`, `recipe`, `go: [cat, sub]`, `href`, or `fn` (`health`, `backup`, `tell`). Dismissed tip ids live in `autopilot.dismissed` with the date; ids include a date or week so they come back when relevant.
- Hooks in other files: `endFastOnFood(draft)` is called from `addFoodItems` and Tell APEX; `markBought(draft, item)` from the grocery check-off; `daySummary(state)` on Home.
- Adding a rule: add a line to `RULES`, then either a function in `AUTO` plus its key in `AUTO_ORDER`, or a block in `tips()` that calls `add(key, {...})`.

## Calendar (`lib/calendar.js`, `components/Calendar.jsx`)
- **Google**: Google's .ics links don't allow cross-origin reads, so APEX can't fetch them without a server. Instead the user deploys `GOOGLE_SCRIPT` (read-only Apps Script, `doGet` returns JSON of all visible calendars, declined events skipped) as a web app with access "Anyone". Apps Script web apps answer cross-origin GETs, so `fetchGoogle(url)` reads it from the phone. `checkGoogleUrl` only accepts `https://script.google.com/macros/s/…/exec`.
- **iPhone Calendar**: the "APEX Calendar Sync" shortcut copies `APEX-CAL:` and one line per event, `Title|Start ISO|End ISO|All day|Calendar`. `parseAppleClip` reads it; the paste goes through `pasteApple`.
- Every event is normalized to `{ key, uid, source, cal, title, date, time, endTime, endDate, allDay, where }` in the phone's time zone. `key` is `source:uid:date[Ttime]`. `storeEvents(draft, source, events)` replaces that source's events (yesterday to +45 days, at most 600) and records `sources[source]`.
- **Duplicates are derived, never stored**: `calendarEvents(state, from, to)` returns events with `dup` set to what they duplicate. Order: same event in another calendar (Google wins over iPhone), People birthday (date plus first name), People › Dates, Plan task (same day, same time if both have one, `sameTitle`), Upkeep due date. `calendar.keep[key]` ("Show it") overrides. `eventsOn(list, day)` gives the non-duplicates for a day, multi-day events included.
- `CalendarHost` (mounted in `App.jsx`) syncs Google on open, on return, when back online, and every 15 minutes (`googleDue` uses `sources.google.lastTry`; after 1 or 2 failures in a row (`sources.google.fails`) it retries after 2 or 5 minutes). `fetchGoogle` waits up to 90 s (`GOOGLE_TIMEOUT_MS`), because Apps Script is slow on large calendars. A timeout during a sync that overlapped time in the background doesn't count: `lastTry` is cleared so it retries on return. Home shows `googleProblem(state)` only after 3 failures. It also offers Paste after the iPhone shortcut runs. `syncGoogle` is shared so syncs never overlap.
- Home shows `CalendarCard` when `calendarSync` is on and a calendar is connected. Settings › Calendar is `CalendarSettings`.

## Game mode (`lib/game.js`, `components/Game.jsx`)
- `simulate(state)` replays history one day at a time, from the first activity day to today, and returns everything shown: level and rank, coins, HP, KO, streak and shields, the 5 stats (with rust and win-back debt), today's quests, this week's boss, recent events and badges with dates. It's cached per state object, so Home, the host and Autopilot share one run. It works on a copy whose `days` is frozen, which lets `latestWeight` cache.
- Base XP is `dayXP` exactly as before; parts map to stats (Workouts and Workout score to Strength or Endurance by cardio share, Food logging to Fuel, Check-in and Reflection to Mind, the rest to Discipline). Game bonuses and all consequences only apply from `game.startedAt`.
- Stored in `state.game`: settings, `quests[date]` and `bosses[weekStart]` frozen once shown (by `freezeToday` in `GameHost`), `rerolls`, `rewards`, `redeemed` and `seen` (celebrations already shown). Coins are earned minus `redeemed` minus what bosses stole, so cashing in is just adding a `redeemed` row (with Undo).
- Quests live in `QUESTS` (stat, module gate, title, `check(state, day)`); `pickQuests` picks a body quest, one for the weakest stat over the last 7 days and one more, seeded by date. Bosses come from `pickBoss` (`BOSS_PARTS`), and every part weighs the same in the boss's health.
- Tuning lives at the top of `lib/game.js`: `INTENSITY`, `XP`, `COINS`, `STATS` (grace days), `RANKS`, `BADGES`.
- `GameHost` (mounted in `App.jsx`) freezes picks, opens the sheet on `apex-open-game` (`openGame(tab)`), and queues celebrations by comparing with `game.seen`. The Autopilot tip `gameNudge` uses `nudge(state)` and opens the sheet with `fn: 'game'`.
- Cardio: a workout counts as cardio when `source` is `health` or `manual`, `type`/`kind` is `cardio`, or all its exercises are cardio. It reads `durationMin`, `distanceMi`/`distanceKm` and `effort` (1 to 10). Sets read `feel` (`easy`/`good`/`hard`/`max`).
## Gyms and equipment (`data/gyms.js`, `tabs/train/GymSheet.jsx`, `components/EquipmentArt.jsx`, `lib/geo.js`)
- `EQUIPMENT` lists 94 items, each `{ id, label, group, kind, desc, v, provides? }`. Ids are stored in saved gyms: never rename or remove one. `v` is the list version that added the item (`EQUIPMENT_VERSION` is 2); a gym's `eqVersion` is the version it was last reviewed at, so the editor can show "N new machines" (`newSinceGym`).
- `provides` lets one item count as others (power rack → rack and pull-up bar, cable crossover → cable). `gymEquipmentSet(gym)` returns what a gym can use now: owned items plus what they provide, minus anything with `details[id].out`. `isAvailable` in `data/exercises.js` uses it (cached per gym object).
- **Gym shape**: `{ id, name, preset, equipment[], dbMin, dbMax, dbStep, barWeight, plates[], machineStep, kbWeights (null = standard set), details: { [equipmentId]: { max, step, note, out } }, location: { lat, lng, address, source } | null, radius, eqVersion }`. Gyms live in an array, which the load-time deep merge doesn't reach, so `normalize()` in the store runs `normalizeGym` on each one. It only fills missing fields.
- Loads: `machineFor(ex, gym)` in `lib/workout.js` finds the gym item an exercise runs on (including through `provides`). `roundLoad` and `increment` use its `step` and cap at its `max`; dumbbells respect `dbMin`; kettlebells snap to `kbWeights`. The active workout shows that item's note under the exercise name.
- Pictures: `EquipmentArt` draws every item as inline SVG made for APEX (64x48 viewBox, text color lines, accent blue for weight). No image files, no licenses, works offline. Unknown ids fall back to a dumbbell.
- Location: `lib/geo.js` parses coordinates from pasted text and Google/Apple Maps links (`parseLatLng`), searches places and looks up addresses with OpenStreetMap Nominatim (`searchPlaces`, `addressFor`; one request per tap, cached), and has the tile math for `MapPicker`, which draws OpenStreetMap tiles with the pin and the auto-pick radius. Short share links (maps.app.goo.gl) can't be resolved without a server, so the app asks for the name instead. All of this needs a connection; a saved pin works offline.
- `autoPickGym` switches to the nearest gym whose `radius` (default 400 m, plus up to 150 m of GPS error) contains the phone.

## Fitness extras (`lib/fitness.js`, `tabs/train/Fitness.jsx`)
- Everything reads `state.workouts`. A run is a finished workout with a cardio item (`outdoor-run`, `treadmill-run`, `walk`, ...) whose sets carry `minutes`, `distance` (miles) and `kcal`; `w.effort` is 1 to 10 or null. Apple Health imports (built by the recovery/scoring work) use the same shape with `source: 'health'`. `makeRunWorkout()` builds one.
- `cardioSessions(state)` flattens cardio items. `runRecords` estimates best mile/5K/10K/half from whole-run pace (runs at least that long, pace slower than 3:30/mi). `weekMiles`, `shoeMiles` (own `shoeId`, else the default shoe from its `added` date; walks only when picked).
- Week streak: `weekStreak` counts Monday to Sunday weeks with at least `fitness.weeklyGoal` training days (any finished workout). The current week counts once met and never breaks the streak while it's running.
- Strength goals: `liftGoalStatus` compares the best estimated 1RM (`e1rm`) with the goal's, and projects an ETA from a least-squares slope over the last 70 days (needs 3+ sessions).
- Run plans: `fitness.runPlan = { goal, start (Monday), days (0=Mon), done: { sessionId: workoutId } }`. `planSessions` rebuilds the sessions from `RUN_GOALS`; each has `steps` of `{ kind, sec }` used by the voice coach. `RunPlanCard` links new runs dated on or after `start` to the next unfinished sessions in order, and drops links to deleted runs.
- Voice coach (`GuidedRun`): wall-clock timing (start time and paused total), so it stays right after the screen locks; `speechSynthesis` for cues, `chime` for beeps, Screen Wake Lock where supported.
- Photos: `idbGetKey/idbSetKey/idbDeleteKey` in `state/persist.js` store images as `photo:<id>` in the `kv` store; `fitness.photos` holds only `{ id, date, pose }`.
- Screens: Train › Run (`RunPlanCard`, `RunsCard`), Progress (Goals = `WeekGoalCard` + `LiftGoalsCard`, Strength = `ProgressCard`, Recap = `RecapCard`), Body › Measure (`MeasureCard`).
## Alcohol (`lib/alcohol.js`, `components/drinks.jsx`)
- A drink is a food log item with `alcohol: { type, oz, abv, std }` (type is one of `DRINK_TYPES`; `std` = US standard drinks per serving, 14 g of alcohol). Always build one with `makeDrink(...)`, which fills in carbs and calories (`estimateKcal`: 7 kcal per g of alcohol + 4 per g of carbs) when they're missing. `isDrink(item)` tells them apart.
- Because drinks sit in `day.food`, `dayTotals`, CSV, insights and fasting all count them with no extra code. `alcoholOn(day)` and `alcoholWeek(state)` (last 7 days) give the alcohol-only numbers; `drinkLimit(state)` reads `profile.drinkLimit` or the guideline by sex.
- `AlcoholSection` is rendered inside `FuelCard` when `alcoholTracker` is on, and the food list then filters drinks out. When the module is off, drinks fall back into the food list.
- Ways in: presets and `DrinkSheet` (in `drinks.jsx`); the `drink` mode in `SCAN_MODES` (`lib/claude.js`) plus `abv`/`oz` on meal and label items (`scannedToLog` in `food.jsx`); barcode `product.drink` from `toProduct` in `lib/pantry.js` and `drinkFromProduct`; Tell APEX food items with `abv > 0` (kind `drink` in `planItems`).
- Autopilot tips `drinkLimit`, `drinkWater`, `drinkMorning`. `autoFavorite` and `usualFood` skip drinks on purpose.


## Recipe library (`data/library/`, `lib/recipes.js`, `tabs/horizons/RecipeLibrary.jsx`)
- 1,000 recipes generated at load time from short notes. `ing.js` is the ingredient table (shopping name, aisle, macros per 100 g, grams per unit, diet flags). `build.js` turns notes into the normal recipe shape: `ing("1½ lb chicken-thigh, note")`, `st(text, 'medhigh 8m #Label', done, tip)`, macros, diet tags (keto, carnivore, low-carb, high-protein, healthy...), categories, storage (`store: { prep: 'great'|'good'|'fresh', fridge, freeze, reheat }`) and beginner explanations (`learn`). Builders: `mains.js` (protein × flavor × side), `wok.js`, `mexican.js`, `fried.js`, `everyday.js`, `classics1.js`, `classics2.js` (hand-written). `index.js` assembles exactly 1,000 (`LIBRARY`), dropping the heaviest generated mains.
- Library recipes have ids `lib-<slug>` (from the name: renaming a recipe changes its id, so don't rename) and `library: true, builtIn: true`, plus `blurb`, `cuisine`, `cats`, `level`, `store`.
- `index.js` is only reached through `loadLibrary()` (a dynamic import, its own chunk). `App.jsx` preloads it 1.2 s after start; `useLibrary()` re-renders when it arrives. Always look recipes up with `findRecipe(state, id)` (own recipes, then `MEALS`, then the library) and choose from `myRecipes(state)` (imports + saved library + visible starters, no eating out).
- Saving stores only ids in `state.savedLibrary`. The prep session is `state.prepSession`; `addToPrep(d, recipe, servings)`; "Shop for everything" calls `addIngredientsToGrocery` per recipe, which merges matching items.
- Browsing: `searchLibrary(lib, { q, cat, diets, prepOnly, sort })`, categories `LIB_CATS`, diets `LIB_DIETS`. `prepOrder()` puts oven dishes first, then stovetop, then no-cook.
- To add recipes: write notes in a builder (or a new file added to `index.js`), keep the total at 1,000 (the trim in `index.js` handles generated mains), add any new ingredient to `ing.js` with grams for every unit used. An unknown key or unit throws while building.

## Muscles, recovery and scoring (`lib/muscles.js`, `state/derive.js`)
- `data/exercises.js` keeps its 10 base muscles (the workout builder uses them). `lib/muscles.js` splits them into 19 `DETAIL` regions with `detailFor(ex)` → `[{ m, w }]` (w 1 = main, < 1 = helper), derived from the base muscles plus the exercise's `pattern`/`id` (rows → upper back + lats + rear delts, pulldowns → lats, hinges → lower back, laterals → side delts, sumo → adductors...). New exercises need no extra data.
- `FEELS` (set feel: `load` scales fatigue, `effective` scales weekly sets), `effortFactor(effort)` (cardio 1-10, null = 5) and `cardioLoad(exId)` (leg load per minute relative to running).
- One fatigue model (`fatigueModel`, private) feeds `recovery()` (10 base muscles, unchanged shape) and `muscleRecovery()` (19 regions with `pct`, `hoursLeft` and the top 3 `sources`). Strength: sets × feel × 11 per main muscle. Cardio: minutes (or miles × 10) × `cardioLoad` × `effortFactor` × 0.9, capped at 60 per session. Fatigue fades linearly over each region's `window`.
- `weeklyEffective(state)` = feel-weighted sets per region in the last 7 days vs `WEEKLY_TARGET`.
- `workoutScore(state, w)` → `{ score, label, parts }` (4 × 25 points), memoized per `state.workouts` array. `dayXP` adds `round(score / 5)` per workout as the "Workout score" part; the levels game reads that part instead of re-deriving effort.
- `targetFor` (lib/workout.js) reads the top sets' `feel` from last time.

## Strava (`lib/strava.js`, `components/Strava.jsx`)
- APEX → the Google script (`calendar.googleUrl`, `GOOGLE_SCRIPT` v3 in `lib/calendar.js`) → Strava. Script params: `strava=status|setup|activities|disconnect`. A request with `code` and `scope` is Strava's OAuth redirect (the redirect URI is the script's /exec URL, and the callback domain is script.google.com). Keys and tokens live in the script's Script Properties, and the secret never stays in APEX.
- `callScript` throws `.old` when the script is older than v3. `StravaHost` (App.jsx) syncs on open and every 15 minutes (`stravaDue`). `syncAfter` starts at the newest Strava start minus 1 day, or 30 days back the first time.
- `importStrava(draft, activities)` maps sport types (`kindFor`), skips ones it has already seen (`stravaId`), and links to a hand-logged twin of the same family ending within 30 minutes. A twin keeps its numbers and gains hr, climb and map. Anything else is added as `source: 'strava'`, then `absorbWatchDay` runs.
- `RouteMap` draws `polyline` (Google-encoded, from `decodePolyline`).

## Health app export import (`lib/healthExport.js`, `components/HealthImport.jsx`)
- `zipEntries(file)` reads the central directory from the end of the file, with zip64 support. `entryStream` unzips one entry with `DecompressionStream('deflate-raw')`. `scanWorkouts` streams export.xml and cuts out `<Workout>…</Workout>` blocks, and `parseWorkoutBlock` reads attributes, `WorkoutStatistics` (distance, energy, HR) and `MetadataEntry` (HKIndoorWorkout, HKElevationAscended). GPX routes from the last 90 days become polylines (`gpxToPolyline` and `encodePolyline` in lib/strava.js).
- Saved through `importDetailed(draft, items, { source: 'health', idField: 'hkId' })`, the shared importer in lib/strava.js. Strava goes through it too, with idField `stravaId`. It dedupes by id and links to a twin of the same family ending within 30 minutes.

## Run log (`components/RunLog.jsx`)
- `RunLogSheet({ open, onClose, editId })` is the only manual cardio entry and edit sheet (Train, Runs card, the apex-log-cardio event). `parseClock` and `solveRun` in `lib/fitness.js` work out distance, time and pace from each other. Saving uses `makeRunWorkout` plus `avgHr`, `set.hr` and `notes`. An edit keeps the old fields (`...old`), turns it into `source: 'manual'` and clears `healthWindow`. `EffortScale` and `afterEffortToast` live here too.

## Health shortcut install link (`lib/health.js`, `HealthInstall` in `tabs/insights/Settings.jsx`)
- `healthInstallLink(state)` = `settings.shortcutLinks.health` if set, else the built-in `HEALTH_SHORTCUT_LINK`. `cleanShortcutLink(text)` extracts and normalizes an `https://www.icloud.com/shortcuts/<32 hex>` link. `installShortcut(link)` opens it.
- Unsigned `.shortcut` files can't be imported on iOS, and signing needs a Mac signed into iCloud, so APEX can't generate the shortcut file itself.

## Health sync paste (`lib/health.js`, `lib/healthPaste.js`)
- `pasteHealth(getState, updateMasterState)` is the only paste path (sync message, Readiness, Settings). It reports missing fields (`missingFrom`) and why a paste was empty (`healthClipProblem`).
- `setAwait(key)` / `takeAwait(key)` remember "a shortcut was just started" in localStorage for 15 minutes (`apex_await_health`, and Calendar's key), checked on start and on return.
- The shortcut's text grows on the clipboard field by field, so it can end early; `parseHealth` accepts any subset, any key case, thousands separators, units and `h:mm:ss` sleep.

## Ready-made shortcuts (`scripts/make-shortcuts.py`, `public/shortcuts/`, `components/ShortcutInstall.jsx`)
- The script writes both shortcuts and signs them with the free service sign.shortcuty.app (iPhone refuses unsigned ones). Run it with `--sign` after changing a shortcut and commit the files. The file name is the shortcut's name on the phone and must match `SHORTCUT_NAME` / `SIRI_SHORTCUT_NAME`.
- In the Home Screen app the install link opens in Safari through `x-safari-https:`. `sw.js` never handles `.shortcut` files.
- Lists in the Health text look like `[daysteps]`, `[daydates]`, `[sleepstages]`, `[sleeplengths]`, one entry per line, closed by `[end]`. `parseHealth` turns them into yesterday's steps and hours asleep.

## Apple Watch workouts (`lib/health.js`, `components/EffortPrompt.jsx`)
- One shortcut (APEX Health Sync) carries everything: `steps, weight, sleep, active_cal` plus `wmin, wmi, wkcal` (exercise minutes, walking+running miles and active energy summed over the last 1 day, because Shortcuts' filter has no hours option). `parseWorkouts` turns `wmin >= 10` into an item flagged `window: true`; `importWindow` (in `importWorkouts`) subtracts every workout that ended in the 24 hours before the sync, keeps at most one `healthWindow: true` workout per day (`healthId: window:<date>`, grown on re-sync, never shrunk), ignores under 10 minutes left over, skips while a workout is in progress, drops distance when the pace isn't believable (then the kind is `walk`), and stores no calories. `countNewWorkouts(state, list)` previews how many a paste adds, for toasts.
- `parseWorkouts(text | URLSearchParams)` also still reads the older `APEX-WORKOUT:` lines and `workout=Type|min|mi|kcal|end` params; `parseHealth` returns them as `parsed.workouts` and `applyHealth(draft, values, date, workouts)` imports them.
- `importWorkouts(draft, list, source)` adds finished cardio workouts in the same shape as `makeRunWorkout` (lib/fitness.js), deduped by `healthId` or same exercise ending within 20 minutes.
- `EffortHost` (mounted in `App.jsx`) shows the effort card for `needsEffort(state)` (cardio-only workouts from the last 48 h with `effort == null`), hidden during an active workout. It also hosts `CardioLogSheet`, opened with `openCardioLog()` (the `apex-log-cardio` event).

## Body map and exercise figure
- `components/BodyMap.jsx`: each region is one path for the figure's right half, mirrored for the left. `BodyMap({ values, color, onPick, selected, label })`; `recoveryColor`, `weekColor`, and `TargetMap({ work })` for exercise pages.
- `components/Mannequin.jsx`: `framesAt` returns the pose plus `phase` (0..1 through the rep), `curl` (spine flexion for `SPINE_CURL` patterns) and `breath`. `skeleton` adds a lumbar and chest point, shoulder girdle (`girdle`), turned pelvis, heels, balls of the feet and hands. `figurePrims` draws limb capsules, torso slabs and torso muscle patches, each tagged with detail muscles; `paint` colors them by `detailFor(ex)` weight × the rep `phase`.

## Adaptive calories (`state/derive.js`, `DayTarget`/`AdaptiveSection` in `tabs/today/FuelCard.jsx`)
- `targets(state, key)` computes the plain target (`baseKcal` = TDEE × phase) as before. With `settings.adaptiveCalories !== false` it then sets `kcal = (TDEE − TYPICAL_EXERCISE[activity] + day.burn) × (1 + phase adj)`, rounded to 10. `TYPICAL_EXERCISE` is the daily exercise the activity multiplier already assumes (sessions a week × ~350 / 7).
- Below the plain target it is limited to `max(safeFloor(bmr, sex), 85% of baseKcal)`; it never pushes a target that was already lower than that further down. `safeFloor` = max(BMR, 1,500 men / 1,200 women).
- Protein and fat are worked out from weight and `baseKcal`, so only carbs move.
- `dayActivity(state, key)` → `{ kind: rest|active|training|big, burn, fromWorkouts, fromHealth, ... }`. `fromWorkouts` sums `workoutKcal(w)` (logged `w.kcal` or set `kcal`, else run/walk miles × kg × 1.6/0.85, other cardio by minutes and effort, strength 4.5 METs for its duration). `fromHealth` = `day.activeCal` minus the median active calories of rest days in the last 28 (needs 4). `burn` = the bigger one, capped at 1,000. Workouts are indexed by date per `state.workouts` array (WeakMap), so Game mode's replay stays fast.
- `targets().day` adds `typical`, `floor`, `floored`, `delta` (vs `baseKcal`) and, on rest days, `ifTrain` (target after a typical 45-minute lift). `DAY_KINDS` holds labels and colors.
- Every caller of `targets()` gets the day's target; there is no separate "adaptive" path to keep in sync.

## Social recipe links (`lib/social.js`)
- `readPost(url, { googleUrl })` gets a post's caption before Claude is called: TikTok and YouTube oEmbed (CORS-open) in the browser; Instagram and Facebook through the user's Apps Script (`GOOGLE_SCRIPT` in `lib/calendar.js`, `?post=<url>`, version 2+, allow-listed to social sites; it reads Instagram's public `/embed/captioned/` page). An older script answers with calendar events, which sets `needsUpdate`.
- `ImportSheet` (Kitchen.jsx): caption of 60+ characters goes straight to `rewriteRecipe`; otherwise, or if that finds no recipe, `findRecipeText({ post })` gets the caption as context. Failures on social links show `SocialHelp`.
- `GOOGLE_SCRIPT` is a `String.raw` template so its regexes keep their backslashes. Bump `GOOGLE_SCRIPT_VERSION` and the `apex` value it returns together. The Gemini models in `askGemini` are tried in order when one is busy or gone; check that they still exist when touching it.

## Pantry matching and basics (`lib/pantry.js`, `BasicsSheet` in `tabs/horizons/Pantry.jsx`)
- `pantryMatches(pantryItem, ingredient)` compares the food part only: text after the first comma, anything in brackets and " in water/brine" are dropped. "A or B" lines are tried as each choice ("chicken or vegetable broth" becomes chicken broth and vegetable broth).
- Two names match when one's words are all in the other, the last word (the food) is the same, and the extra words don't change the product. `CHANGES_MEANING` (powder, sauce, milk, oil...) and `QUALIFIERS` (ground for meat, brown, green, smoked, bell, crushed, cheese types...) block a match. One protein word covers its cuts ("chicken" matches "chicken thighs", via `PROTEINS` and `CUTS`).
- `findInPantry` skips `leftover` items: a cooked meal never counts as an ingredient.
- Basics: `state.basics` (array of names, or `null` for `DEFAULT_BASICS`). Read it with `basicsOf(state)`. `isBasic(basics, name)` is true when every "and" part is a basic. `isStaple(ing, basics)` = marked `have` or a basic. Anything else, including unusual spices, is needed unless it's in the pantry.
- Every shopping path uses `shopSkip(pantry, basics)`: recipe sheet "Add to groceries", prep session "Shop for everything", Week "Shop". Autopilot `planShop` also skips basics unless the item is on the always-in-stock `staples` list (that one restocks separately).
- `recipeCoverage(recipe, pantry, basics)` powers Cook with what I have and Pick dinner.
- Test the matcher against the whole library before changing the word lists; false "In your pantry" is worse than a missed match.

## Amounts, pieces and servings (`lib/portions.js`)
- `pieceOf(name)` gives a typical piece for foods sold in pieces (`PIECES`: salmon fillet 6 oz, chicken breast 8 oz, boneless thigh 4 oz, ribeye 14 oz, egg, potato...). `NOT_PIECES` (powder, broth, ground, smoked...) rules out things that aren't whole pieces.
- `convertFor` in `lib/pantry.js` uses it, so pantry and recipe amounts convert between weight and count ("1.67 lb" ↔ fillets). AfterCook's "what's left" uses this too.
- `portionNote(qty, unit, name)`: "about 4 to 5 fillets (6 oz each)" for a weight, "about 1.5 lb" for a count. Shown on pantry rows, the pantry Amount field and recipe ingredient rows.
- `fmtHave(qty, unit)` shows a typed amount as typed (1.67 lb, not 1¾ lb).
- `stretch(pantryItem, ing, baseServings)` = what you have in the recipe's unit and how many servings it covers. RecipeSheet shows it on each pantry ingredient, plus "Cook what I have: N servings" (the smallest coverage among pantry ingredients with amounts).
- `shopSkip(pantry, basics)(ing, need)` returns `{ qty }` when the pantry has some but not enough; `addIngredientsToGrocery` then adds only the shortfall (counted items round up).

## Eating, prep planning, swaps and prices
- `groceryKey` keeps leading cuts ("boneless, skinless chicken thighs") and drops the rest after a comma. In library recipes, never put a comma in a `key=shown name`: everything after it becomes the note.
- `swapOnList` (`swaps.js`) replaces the old ingredient on the grocery list, only when that line belongs to this recipe alone.
- Prepped meals are pantry items with `leftover: true`; `qty` is the servings left. `preppedMeals(state)` lists them and `eatPrepped(d, id)` in `lib/eat.js` is the only place one is logged and counted down. UI: `components/Meals.jsx` (`MealsCard` on Home, key `meals`; `EatNowHost`, opened by `openEatNow()`).
- `eatOptions(state, lib)`: prepped meals, then recipes missing 2 or fewer ingredients, ranked by calories and protein left.
- `lib/prepPlan.js`: `planPrep(state, lib, { perDay, days, diet }, { keep, avoid })` scores library recipes with `store.prep === 'great'`. `usePlan(d, picks)` (RecipeLibrary.jsx) replaces the session and calls `shopPrep`; lines only the replaced plan needed come off the list. The `apex-cooked` event opens `AfterCookSheet` for a session dish, and `prepSession.done[id]` marks it.
- `lib/swaps.js`: `SWAPS` is the table, keyed by `data/library/ing.js` keys. That table loads with the library (`lib/ingTable.js`), so there are no swaps until then. A saved swap in `state.recipeSwaps[recipeId][ingredient]` carries its own amount and macro change; `findRecipe` applies it, so always look recipes up with `findRecipe`. A swapped recipe keeps only the high-protein and healthy tags.
- `components/ClaudeIdeas.jsx` (new meal ideas) is shared by `EatNowHost` and Cook with what I have. `smartSwaps` in `lib/claude.js` returns swaps in the same shape as `swapsFor`, with the macro change worked out in code. Answers are kept in memory until the app closes, never saved.
- `lib/prices.js`: `state.prices[groceryKey]` = `{ name, price, qty, unit, pack, at }`. `recipeCost(state, r)` returns `{ perServing, priced, total, missing }`.
- `ScannerOverlay purpose="shop"` sets grocery `inPantry` to the new pantry item's id, so "Move to pantry" and Autopilot `boughtToPantry` don't add it twice. Unticking the line removes that pantry item (`markBought`).
- `productAisle(tags, generic, name)` in `lib/pantry.js` picks the aisle from exact Open Food Facts category tags first.

## Saved workouts and favorite meals (`lib/saved.js`, `tabs/train/SavedWorkouts.jsx`)
- A saved workout lives in `state.templates`: `{ id, name, exercises: [{ exId, sets, minutes? }], fav, createdAt }`. Only exercises and set counts are stored. `workoutFromTemplate(state, t)` runs `buildItem` for each, so weights and reps come from `targetFor` (progression); warm-ups go on the first two compound weight lifts when `settings.warmups` is on. The started workout gets `templateId`.
- `templateFrom(name, items, extra)` turns workout items (builder plan, history, active workout) into the saved shape, skipping warm-ups. `templateStats(state)` counts finished workouts per saved workout (by `templateId`, or by title for workouts without one), memoized per `workouts` array. `sortedTemplates` = favorites, then most recently done, then newest.
- `startSaved(state, update, t)` is the only way to start one: it confirms before replacing an active workout and toasts any exercises `missingAtGym`.
- Train › Workout shows `LibraryCard` (the exercise library pill, always) and `SavedWorkoutsCard` (above the builder when there's a favorite, below it otherwise). There is no Train › Library screen any more; an unknown sub falls back to the first screen.
- `SavedWorkoutHost` (mounted in `App.jsx`) is the editor sheet. Open it with `openSaveWorkout(draft)` (event `apex-save-workout`); if the draft's id isn't in `templates`, Save adds it. `draftFrom(name, items)` builds a new draft. Used by the builder, `FinishSheet` (which instead updates the template a workout came from) and History.
- Favorite meals are recipe ids in `state.favRecipes`, newest first. `setFavRecipe(d, r, on)` (also saves a library recipe to `savedLibrary`), `isFavRecipe`, and `favRecipes(state)` (resolved with `findRecipe`, dropping missing, eating-out and hidden starter recipes). Deleting or removing a recipe from the Kitchen list also unfavorites it.
- `logRecipeServing(update, r)` in `components/food.jsx` logs one serving in one tap (the Fuel favorite chips). Kitchen's Log buttons, including Favorite meals, open the portion sheet (`openRecipeLog`) instead. `FavoriteChips` shows favorite meals first, then quick foods (`state.favorites`, unchanged).

## Logging a recipe with a portion (`components/RecipeLog.jsx`)
- Every Kitchen "Log" (recipe list +, swipe "Log it", recipe sheet Log) calls `openRecipeLog(recipe, made)`; `<RecipeLogSheet />` (mounted in `KitchenCard`) shows it. `made` = the recipe sheet's servings (the batch size).
- "I'm eating" stepper and ½/1/1½/2 chips; `MacroTiles` show the portion's totals live.
- "What went in": ingredients that move the macros (`nutritionOf` in `lib/portions.js`, per-ounce USDA averages for fish, meat, eggs, rice, pasta, potatoes, butter, oil, cheese, cream). Each takes the amount you actually used, in pieces, oz, lb, g or the recipe's own unit (`ingredientOz`, with `cupOz` for cups and spoons). `amountDelta` changes the batch macros; per serving = recipe + delta / made.
- Logged as one food entry: per-serving macros, `qty` = servings eaten, `portion` "1½ servings" (+ ", your amounts" when changed), `source: 'recipe'`, `recipeId`.
- Edit food (`FoodEntrySheet` in `components/food.jsx`) shows the total for the servings live, and a recipe's portion text follows the servings.
- `servingText(q)` lives in `lib/kitchen.js`.

## Recipe videos (Gemini, `watchPost` in `lib/social.js`, `watchVideo` in the Google script v4+)
- Import order for a social link: caption (oEmbed or script `?post=`) → if no recipe and `settings.geminiKey` is set, `watchPost` → Claude web search (`findRecipeText`) → `SocialHelp`.
- `watchPost` POSTs `{ watch: url, gk: key }` as text/plain to J's Apps Script (`doPost`). The script finds the video file (Instagram embed pages: `video_url`, `<video src>`, `og:video`; TikTok `playAddr`; Facebook `playable_url`), then, for Instagram, `igGraphql` (POST `instagram.com/graphql/query`, `doc_id` 8845758582119845, `X-IG-App-ID` header; v7+), only from `VIDEO_HOSTS`, downloads it (≤45 MB), uploads it to the Gemini Files API, asks `gemini-flash-latest` (fallback `gemini-2.5-flash`) to write the recipe from what's said and shown, then deletes the file. YouTube links go to Gemini directly.
- Errors come back as codes (`nokey`, `badkey`, `busy`, `novideo`, `toolarge`, `upload`, `gemini`, `update`, `offline`); `WATCH_ERRORS` has the plain words. An old script (no `doPost`) → `update`. v7 also returns `detail` (each try and its HTTP status, e.g. `embed 200, graphql 401`), shown under the error as "What happened".
- The transcript plus caption go to `rewriteRecipe`; the recipe gets `source.kind = 'video'` and shows "Written from the video by Google Gemini".
- `settings.geminiKey`: Settings › API keys (`GeminiCard`, `testGemini`). Left out of backups like the other keys.
- Script version is 7 (`GOOGLE_SCRIPT_VERSION`; 6 adds backup Gemini models, 7 the Instagram GraphQL fallback, so their note shows just to people with a Gemini key). If Instagram changes `doc_id`, `igGraphql` answers `graphql 200 empty` or 400: update the id; Settings › Calendar shows the update guide for older ones.

## Navigation (`lib/nav.js`, `state/ui.jsx`)
- `CATEGORIES` lists the bottom-bar categories and their screens. Plan and Life were merged into one category, key `life`: `agenda`, `goals`, `people`, `upkeep`, `meds`, `lists`.
- `go(cat, sub, view)`: `view` opens a screen on one of its segments (`Views` in `Screens.jsx` picks it up through `nav.view` and `nav.stamp`).
- `resolveNav` maps old addresses (`plan.today`, `plan.upcoming`, `plan.inbox`, `plan.goals`, `plan.review`, `life.books`) to the new ones. `go` and the saved "last screen" memory both run through it, so old Autopilot tips and links still land somewhere real.

## Agenda (`tabs/life/Agenda.jsx`, `tabs/life/agendaParts.jsx`, `tabs/today/PlanCard.jsx`)
- `AgendaView` = `PlanCard` (titled Today) + `ComingUpCard` (next `AGENDA_DAYS` = 14 days, then later dated tasks, then Someday).
- `useAgendaExtras()` gives `{ events, dates }`: `calendarEvents()` (duplicates already marked) and `upcomingDates()` for the same 14 days. Calendar rows (`EventLine`) are read-only; date rows (`DateLine`) open People › Birthdays or Dates.
- The timeline puts timed events in their hour rows (before 6 AM goes in the first row); all-day events stay in "On your calendar".

## Birthdays from calendars (`lib/birthdays.js`)
- `birthdayFromEvent(ev)` reads a name, day and optional age from an all-day event with a birthday word, a Google `type: 'BIRTHDAY'`, or a calendar named like "Birthdays". Parties, dinners, "call", "buy" and "My birthday" are skipped.
- `importBirthdays(draft, events)` runs inside `storeEvents` (every Google sync and iPhone paste) and on the weekly 12-month scan. It only adds people or fills an empty `birthday`; it never changes a typed one. `calendar.bdaySeen["name|MM-DD"]` remembers every birthday seen so a deleted person isn't re-added. New people get `birthdayFrom: 'google' | 'apple' | 'demo'`. Sample events never change real people. Off when `calendar.birthdays === false` or People is switched off.
- Script v5 answers `?birthdays=1` with birthday events for the next 367 days (cached 1 h). `birthdayScanDue` runs it once every 7 days after a sync (`calendar.bdayScanAt`), only for v5 scripts. Older scripts still get birthdays through the normal 45-day sync.

## Graphics
- **Exercise figure**: `lib/figure.js` holds the motion only (poses to joints, gait, `buildProps` for what is held or sat on). `lib/body3d.js` draws it: `loadBody()` fetches `assets/body.bin` once (App.jsx preloads it 2.5 s after launch so it is cached offline), `solve()` puts the mesh's 25 bones plus helper bones on the pose, and `drawFigure(canvas, {...})` renders a frame. One hidden WebGL canvas is shared by all figures because iOS limits how many can exist. No 3D library.
- **Poses** (`data/poses.js`): `POSES[pattern]` plus `poseFor(ex)` variations by prop and mod. A pose is keyframes of hand, foot, elbow, knee and toe targets: plain arrays are pelvis space, `T()` torso, `S()` shoulder, `P()` pelvis, `W()` world. `grip` turns the forearm (0 palms facing, 80 palms down, -80 palms up). `arc: 'arm' | 'leg'` swings limbs around the joint instead of moving hands in a straight line. `oneHand` leaves the left hand empty. Hands with a `W()` target near the floor are planted flat.
- **Joints**: `ik()` returns a `hinge` axis for each elbow and knee and `solve()` builds the limb bones around it, so they can't flip. After changing a pose or `solve()`, run `node scripts/body/check.mjs [ids or patterns]`: it lists overlaps in cm, joints past their limits, jumps, floor contact and missed targets.
- `components/Mannequin.jsx` owns the controls and animation (it draws to the canvas directly, without React renders). `FlatFigure` in the same file is the backup when WebGL2 or DecompressionStream is missing, and shows until the body has loaded.
- New poses go in `data/poses.js` as before. A new prop needs a `shape` in `buildProps` (`plate` or `box`) to be solid in 3D; plain lines become rods.
- **Muscle map**: `components/BodyMap.jsx` with shapes in `data/bodyArt.js`, grouped into the 19 muscles of `lib/muscles.js`. `recoveryColor` and `weekColor` are the scales.
- **Game art**: `components/GameArt.jsx` has `RankEmblem`, `BossArt` (looked up by the boss names in `lib/game.js`; an unknown name gets the Warden), `BadgeMedal` (metal per badge id in `TIERS`), `Coin` and `Burst`.
- **Licenses**: `body.bin` and `bodyArt.js` are CC BY-SA 4.0 and need the credit in Settings > About. Rebuild steps are in `scripts/body/README.md`.

## Workout in progress (`tabs/train/ActiveWorkout.jsx`)
- `settings.workoutView`: `'one'` (default, one exercise plus the pinned `NextBar`) or `'list'` (every exercise stacked). Both render the same exercise card.
- `NextBar` picks the one next step: superset partner with fewer sets done, then the next open set, then the next unfinished exercise, then Finish.
- Reordering always goes through `moveExercise()` in `lib/workout.js`, which unlinks supersets that stop being neighbors.
- Pinned bars use `position: sticky` with `useFloatingCount()` (`components/Timers.jsx`) so they sit above running timers. This needs `body { overflow-x: clip }`; `hidden` breaks every sticky element.

## Drag to reorder (`components/DragList.jsx`)
`<DragList items keyOf onMove>{(item, i, grip) => …}</DragList>`. Put `grip(name)` in the row. Saves once, on drop. Works in sheets (opts out of drag-to-close) and with arrow keys.

## Food on other days (`tabs/today/FuelCard.jsx`, `FoodSheets.jsx`)
Fuel keeps the shown day in local state (empty = today, so it follows midnight) and passes `dayKey` to every logger. `addFoodItems(draft, items, dayKey)` is still the only way food gets in; only food on today can end a fast.

## Not feeling 100% (`lib/ease.js`, `components/Ease.jsx`)
- `state.easeOff = [{ id, reason: sick|sore|busy, from, to }]`, never overlapping. `easeOn(state, key)` is the one question to ask.
- Starting an easy day also calls `softenToday` (`game.js`), because today's quests are already saved by then. `sessionItems` shortens program workouts itself.
- `habitDue` is false on an eased day, `streak()`, `habitStreak()` and `weekStreak()` hold through it, and `game.js` skips HP loss, streak loss, rust and boss theft. Anything new that punishes a missed day must check `easeOn`.
- Ending early sets `to` to yesterday, so past easy days keep protecting history.

## Week menus (`tabs/horizons/WeekMenus.jsx`)
`state.weekMenus = [{ id, name, weekday, meals: [{ day: 0-6, recipeId, servings }], createdAt }]`. Applying one writes fresh `mealPlan` entries (no `shopped` flag), skipping a recipe already planned that day.

## Home layout (`tabs/HomeLayout.jsx`)
`settings.home = { order, hidden }`. Home builds a `cards` map by key; add new cards to both the map and `HOME_CARDS`. Unknown keys are ignored and new cards slot in next to their built-in neighbor. The Siri paste pill, the easing-off banner and "Back to your workout" can't be hidden.

## Replan my day (`lib/replan.js`, `tabs/today/Replan.jsx`)
Pure function over today's open timed tasks and calendar events. Only shows when a task is more than 5 minutes past its time. The day ends half an hour before the bedtime implied by wake time and sleep goal.

## Look back (`tabs/life/LookBack.jsx`)
The one calendar for past days: Life › Agenda › Look back (`go('life', 'agenda', 'back')`), also from the Home date and Train › History. Read from the same `derive.js` helpers as everything else, no saved data of its own. It edits a day only through `habits` and by opening Fuel on that day (`openFuelOn(key)` then `go('food', 'fuel', 'fuel')`). The planned training calendar should grow from this screen, not a new one.

## Guided sessions (`components/Guided.jsx`, `components/Mobility.jsx`, `data/mobility.js`)
`openGuided(session)` plays timed steps (stretches, warm-ups, intervals) with voice (`lib/voice.js`). It saves itself under the live key `guided`, so it resumes after iPhone closes APEX. Finished ones go to `fitness.sessions` `{ id, date, at, kind: stretch|warmup|interval, name, minutes }`; minutes are real time, not skipped time.

## Lifting programs and the training calendar (`lib/programs.js`, `lib/schedule.js`, `tabs/train/Programs.jsx`)
A program is stored as settings only (`fitness.program = { id, key, start, days, moved, skipped }`); sessions are worked out from it. A finished workout links back through `programKey` and `programSession`. `trainingDays(state)` merges done workouts, program sessions, run-plan sessions and `fitness.planned` into one map by date with a status; move, skip and add go through that file. Nothing is lost for missing a day: `catchUp` lines the open sessions up again from today.

## Lift ranks, soreness, lift voice (`lib/ranks.js`, `lib/soreness.js`, `lib/liftVoice.js`)
Ranks compare the best estimated one-rep max to bodyweight on that day, with APEX's own yardsticks (not competition standards). `goldAt` feeds the Gold badges. Soreness (`days[k].sore = { muscle: 1-3 }`) caps recovery in derive.js and trims sets in `lib/workout.js`. Voice is off unless `settings.liftVoice`.

## Learned calorie target (`learnedBurn` in `state/derive.js`)
Average calories eaten minus the weight trend, over days with enough logging. Used by `targets()` only when `settings.learnedFrom` is set, and only from that date, so past days never change.

## Game unlocks (`lib/unlocks.js`, `lib/game.js`)
Looks, titles, badges and medals are all worked out by the replay; only the choice is saved (`game.look`, `game.title`). A badge is `{ count, at }` over `sim.counts`; ids are saved, never rename them. Anything new that could change an already played day needs a start date: quests use `since`, bosses a third entry in `BOSS_NAMES`, medals `MEDALS_FROM`. A new boss needs art in `GameArt.jsx`.

## Search (`lib/search.js`, `lib/searchWords.js`, `lib/openItem.js`, `components/Search.jsx`)
`searchAll(state, q, { library, pages })` returns groups of `{ title, sub, open }`. `open` is a screen (`go`), a thing on it (`item: [kind, id]`), a day, or a sheet that opens on top. A card supports being opened from search with `useOpenItem(kind, fn)`. New kinds of saved things should get an `add(...)` line; new screens get extra words in searchWords.js.

## Routine timing (`lib/routine.js`)
`trimSteps(steps, seconds)`: shrink to no less than half, then drop the longest unpinned step until it fits. A trim only changes the run in progress.

## Year of moods (`tabs/mind/YearMoods.jsx`)
Reads `days[k].mood` with the colors from `MOODS` in CheckinCard. Nothing new is stored.

## Forecast (`lib/weather.js`, `components/Weather.jsx`)
Open-Meteo (free for personal use, no key), asked for at most once an hour while a card shows it, cached in localStorage `apex_weather`. `settings.weather`: null = not asked, false = no thanks, else `{ name, lat, lon }` rounded to 2 decimals. `demo: true` uses made-up weather and never goes online. Place search uses the same Nominatim helper as gyms.
