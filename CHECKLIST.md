# APEX OS — Build Checklist

Every requirement from [SPEC.md](SPEC.md), one line each.

**Status (2026-12-01):** `[x]` built and checked in a browser at iPhone width. `[~]` built, but it needs your iPhone, your API key or hosting to confirm. `[ ]` not started.

## A. Look & feel (Liquid Glass)
- [x] A1 Obsidian `#050507` background
- [x] A2 Two slow-drifting light orbs (blue top-left `rgba(10,132,255,.14)`, green bottom-right `rgba(48,209,88,.10)`), GPU-accelerated
- [x] A3 `.liquid-glass` cards: 145° white gradient, `blur(24px) saturate(180%)` (+ `-webkit-`), 1px rim border, inset top highlight + drop shadow
- [x] A4 No blur nested inside blur; inner pills use `rgba(255,255,255,.06)`
- [x] A5 Floating capsule dock with safe-area margin and an active-tab pill that glides between tabs; GPU-accelerated
- [x] A6 Capsule/squircle buttons (16px–9999px radius) with 0.97 press-scale
- [x] A7 White primary text; `tabular-nums` on every timer, weight and macro number
- [x] A8 430px max width centered on desktop, full width on phone, no horizontal scroll
- [x] A9 Every tappable control at least 44×44px
- [x] A10 Every input/select at least 16px font (no iOS zoom)
- [x] A11 Smooth modals/sheets and loading states
- [x] A12 Only 3 custom CSS classes (`.liquid-glass`, `.liquid-dock`, `.ambient-orb`) + utilities

## B. Engineering
- [x] B1 One master state object, changed only through `updateMasterState(fn)`
- [x] B2 Auto-saves to `localStorage['apex_os_v1_master_data']` with quota-error protection
- [x] B3 UI-only state (tab, open modal) kept separate from saved data
- [x] B4 Saved data deep-merged with defaults on load, so new fields never wipe history
- [x] B5 Turning a module off hides it and never deletes its data
- [x] B6 Error boundary with "Reset UI" and "Export Emergency JSON"
- [x] B7 Charts, rings, bars and grids are hand-built SVG/CSS (no chart libraries)
- [x] B8 Lucide icons only, every icon name verified to exist
- [x] B9 No TODOs, stubs, "coming soon" or fake built-in history; real empty states
- [x] B10 "Load Demo Day" button in Settings
- [x] B11 No API key in the code
- [~] B12 Installable to iPhone home screen as "APEX OS" *(needs the iPhone install test)*

## C. Module switchboard (12 toggles, all on by default)
- [x] C1 `macrosAndMFP` calories/macros, goal phase, autopilot meals
- [x] C2 `aiVisionScanner` 4-mode camera
- [x] C3 `fitbodWorkouts` recovery map, split generator, PRs, express mode, rest timer
- [x] C4 `appleHealthSync` steps, sleep, weight, active calories, readiness
- [x] C5 `habitHeatmaps` contribution grids + count-based habits
- [x] C6 `badHabitReset` clean-streak counter + replacement swaps
- [x] C7 `routineryAndTimers` routine runner + focus timer + category hours
- [x] C8 `lumasGentleGuide` "Feeling stuck?" 3-step breakdown + calm timer
- [x] C9 `horizonGoals` weekly/monthly/yearly goals linked to tasks
- [x] C10 `tickTickTimeline` daily timeline + Top 3 priorities
- [x] C11 `daylioAndBearable` mood, energy, factor tags, journal
- [x] C12 `existAndGamification` correlations + XP/level bar

## D. Data vault & privacy
- [x] D1 Optional 4-digit PIN lock on launch
- [x] D2 CSV export with exactly these columns: `Date, Phase, Weight_lbs, Steps, Sleep_Hrs, Calories, Protein_g, Carbs_g, Fat_g, Mood_Score, Energy_Score, Habits_Completed, Tasks_Completed, Focus_Minutes, Workouts_Completed, XP_Earned, Daily_Note`
- [x] D3 Full JSON backup export
- [x] D4 JSON import (restore)
- [x] D5 URL hook `?steps=&weight=&sleep=&active_cal=` saves to today, shows "✅ Synced from Apple Health", cleans URL
- [~] D6 URL hook `?autosave=1` copies CSV to clipboard, shows "📋 Auto-Copied CSV for iCloud Backup", cleans URL *(fallback button verified; the automatic copy needs an iPhone test)*

## E. AI vision scanner
- [x] E1 Direct call to `api.anthropic.com/v1/messages` with the user's saved key and the browser-access header *(Test connection passed on iPhone, 2026-12-01)*
- [~] E2 Photos shrunk to max 1024px with canvas before sending *(needs a real photo test)*
- [x] E3 One camera/upload button (`accept="image/*" capture="environment"`)
- [~] E4 Mode: meal photo (portions, kcal, P/C/F) *(needs your API key)*
- [~] E5 Mode: nutrition label / food-diary screenshot (exact numbers) *(needs your API key)*
- [~] E6 Mode: ingredient grade 0–100, green/yellow/red badge, flags dyes/preservatives/seed oils, 2 cleaner swaps *(needs your API key)*
- [~] E7 Mode: restaurant menu, top 3 high-protein calorie-smart picks *(needs your API key)*
- [~] E8 Confirmation sheet to adjust portions, then "Add to Log" *(needs your API key)*
- [x] E9 Model toggle (fast/cheap vs. smarter)

## Tab 1 — Command Center
- [x] T1.1 Consecutive-day streak counter
- [x] T1.2 XP/level bar (when gamification on)
- [x] T1.3 "💾 Save Today to iCloud (.csv)" pill once a workout is logged OR ≥85% of tasks/calories logged
- [x] T1.4 Daily timeline
- [x] T1.5 Top 3 non-negotiable priorities
- [x] T1.6 Tasks can link to horizon goals
- [x] T1.7 "🪄 Break Down Task" → 3 tiny steps + shared focus timer
- [x] T1.8 Habit checklist preloaded with: Hit Protein, Step Goal, Workout/Recovery, 80oz+ Water, 7+ Hrs Sleep, Deep Focus/Study, No Late Caffeine; add/delete/rename; count-based goals
- [x] T1.9 Mini contribution grid
- [x] T1.10 Bad-habit clean-streak tracker + healthy replacement prompts
- [x] T1.11 Customizable Morning/Workout/Evening routines with timed steps, 1-tap launch
- [x] T1.12 Focus countdown timer logging hours to Deep Work, Gym/Health, Study/Career, Recovery
- [x] T1.13 Mood 1–5 and Energy 1–5 taps
- [x] T1.14 Factor tags: Great Sleep, Stressed, Sore, Locked In, Social, Solo, High Energy
- [x] T1.15 One-line daily win / brain dump
- [x] T1.16 Weight, sleep, steps, active calories (synced or typed)
- [x] T1.17 Daily Readiness Score 0–100%
- [x] T1.18 Calorie / protein / carbs / fat progress bars
- [x] T1.19 Goal phase switcher (Cut / Lean Bulk / Recomp / Maintenance) using Mifflin-St Jeor + activity multiplier
- [x] T1.20 "+8oz Water" button
- [x] T1.21 AI camera button
- [x] T1.22 Manual food log
- [x] T1.23 1-tap Autopilot favorites
- [x] T1.24 Today's food log with macros and quality badges

## Tab 2 — Workouts & PRs
- [x] T2.1 Recovery % bars for Chest, Back, Quads, Hamstrings, Shoulders, Arms, Core; drop after workouts, recover over 48–72h
- [x] T2.2 Split picker: Push/Pull/Legs, Upper/Lower, Full Body, Auto from recovered muscles
- [x] T2.3 Equipment filter: Full Gym, Dumbbells Only, Bodyweight
- [x] T2.4 Low-energy Express Mode → top 3 compound lifts
- [x] T2.5 Set logger shows last session's weight × reps above the inputs
- [x] T2.6 Double-progression targets
- [x] T2.7 PR detection with badge
- [x] T2.8 1-tap exercise swap
- [x] T2.9 Floating rest timer 60s/90s/2m/3m with visual + vibration alert

## Tab 3 — Horizons & Kitchen
- [x] T3.1 Weekly / monthly / yearly goals, numeric and milestone
- [x] T3.2 Progress bars auto-increment when linked Tab 1 tasks are done
- [x] T3.3 High-protein clean meal templates, filter by prep time (<10 min, Batch Prep, Eating Out) and dietary rules *(now full recipes in the Kitchen, see K)*
- [x] T3.4 1-tap "Log Meal" to today
- [x] T3.5 Auto grocery checklist with checkboxes

## Tab 4 — Insights & Settings
- [x] T4.1 Module switchboard at the top
- [x] T4.2 Plain-English correlations: mood workout vs rest days, sleep on high-protein days, focus vs sleep, best streak triggers
- [x] T4.3 Searchable journal archive
- [x] T4.4 Full-year contribution grid
- [x] T4.5 Weight trend with 7-day moving average
- [x] T4.6 Daily steps chart
- [x] T4.7 Mood/energy trend
- [x] T4.8 Weekly workout volume chart
- [x] T4.9 API key box + model toggle + "Test Connection"
- [x] T4.10 iOS Shortcut URL helper card showing this app's real URL with `?steps=&weight=&sleep=&autosave=1`
- [x] T4.11 Editable profile: age, height, weight, goal weight, activity level, step goal, protein per lb
- [x] T4.12 PIN on/off
- [x] T4.13 Buttons: Export CSV, Export JSON, Import JSON, Load Demo Day

## F. Strength-training engine (every Fitbod-style feature a phone app can do, under APEX OS's own names and design)
Gyms & equipment
- [x] F1 Multiple gym profiles, each with its own equipment list (barbell, rack, bench, dumbbells, cables, machines, kettlebells, bands, pull-up bar, etc.)
- [x] F2 Presets to start from (Commercial Gym, Home Gym, Dumbbells Only, Bodyweight/Travel, Hotel Gym), then edit freely
- [x] F3 Per-gym available dumbbell weights and plate increments, so suggested weights are ones you can actually load
- [~] F4 1-tap gym switcher at the top of the workout tab, plus optional auto-pick by location (saved gym spot + GPS) *(needs location permission on iPhone)*
Workout generation
- [x] F5 Generator uses recovery, goal (strength / muscle / endurance / general), experience level, split, target duration, the current gym's equipment, your history, favorites and exclusions
- [x] F6 Target-duration slider sets the number of exercises and sets
- [x] F7 Choose today's target muscles yourself, or let it auto-pick
- [~] F8 Auto warm-up sets before heavy lifts; optional warm-up and cool-down mobility routine *(warm-up sets done; mobility uses the Workout routine on Today)*
- [x] F9 Express mode (top 3 compound lifts)
- [x] F10 Cardio suggestions and logging (time, distance, calories)
Exercise library & control
- [x] F11 Built-in library of 200+ exercises tagged by muscles, equipment and movement
- [x] F11a Every exercise has a how-to: setup, steps, form cues, common mistakes
- [x] F11b Animated 3D figure per exercise you can spin with your finger (front, side, back, any angle), target muscles highlighted
- [~] F11c Form video plays inside the app (YouTube player): checked videos for the common lifts; for the rest, the app finds one the first time you tap it (uses your API key, about a cent) and remembers it; videos that won't play are skipped automatically *(video finder built (needs your API key); a pre-checked video list is not done yet)*
- [x] F12 Swap exercise: alternatives for the same muscles using the current gym's equipment
- [x] F13 Exclude an exercise, favorite it, or ask for it more or less often
- [x] F14 Create custom exercises
- [x] F15 Edit a generated workout: add, remove, reorder, add or remove sets, supersets and circuits
- [x] F16 Save any workout as a template; build your own from scratch *(now My workouts: favorites, editor, save from builder/finish/history, done count)*
Logging
- [x] F17 Log weight × reps, bodyweight reps, timed holds, distance
- [x] F18 Set types: warm-up, working, drop set, to failure
- [x] F19 Last session shown per set; target weight and reps from estimated 1-rep max + double progression
- [x] F20 Rest timer starts automatically after each set, adjustable per exercise
- [x] F21 Per-exercise notes
- [x] F22 lbs / kg
- [x] F23 Plate calculator (plates per side)
Progress
- [x] F24 Estimated 1-rep max per exercise with a trend chart
- [x] F25 PRs (heaviest weight, best estimated max, most reps at a weight, best set volume) with badges
- [x] F26 Strength score per muscle group and overall
- [x] F27 Workout history calendar; edit or delete past workouts
- [x] F28 End-of-workout summary: duration, volume, PRs, muscles worked, estimated calories
- [x] F29 Weekly sets and volume per muscle group
- [x] F30 Front/back body map showing recovery per muscle
- [~] F31 Share a workout summary through the iPhone share sheet *(built; needs an iPhone to see the share sheet)*

## G. Real-app setup (no server, nothing to maintain)
- [~] G1 Installs to the home screen: full screen, app icon, splash screen, no browser bars *(needs the iPhone install test)*
- [~] G2 Works offline *(built; not tested offline yet)*
- [~] G3 Updates itself: every change deploys automatically and the phone picks it up on next launch *(needs hosting)*
- [~] G4 Free hosting on GitHub Pages with automatic deploys *(deploy workflow written; not published yet)*
- [x] G5 Asks the iPhone to keep the app's data permanently, plus automatic on-device daily snapshots
- [x] G6 All personal data stays on the phone; only scan photos and task text go to Anthropic, using your own key

## H. Native upgrade (phase 2, optional; same code wrapped as a real iPhone app)
- [ ] H1 Installed through TestFlight, built in the cloud (no Mac needed)
- [ ] H2 Apple Health read automatically (steps, sleep, weight, active calories) and workouts written back
- [ ] H3 Rest-timer alert on the lock screen, real vibration/haptics
- [ ] H4 Automatic backups to iCloud Drive
- Needs: Apple Developer Program ($99/year)

## K. Kitchen (requested 2026-12-01)
Beginner recipes
- [x] K1 All 16 home meals are full recipes: servings, equipment, ingredients with amounts and a store aisle, one action per step with exact heat, °F oven temps, times, what "done" looks like, safe internal temps, and plain-word technique explanations the first time each appears
- [x] K2 The 6 eating-out meals have a "how to order" guide instead of cooking steps
Recipe import (new `recipes` list, saved on the phone)
- [~] K3 Paste a link (recipe sites, Instagram, TikTok, YouTube): Claude Haiku 5.5 reads it with web fetch, searches for the creator's written recipe when the post itself has none, and resumes when the server pauses a long search *(full flow verified with simulated replies; needs your API key for a real import)*
- [~] K4 Up to 4 screenshots, shrunk to 1568px on the long side before sending *(needs your API key)*
- [~] K5 Pasted caption or recipe text *(needs your API key)*
- [x] K6 When no reliable recipe turns up, the app says what was found and asks for screenshots or the caption *(verified with a simulated reply)*
- [x] K7 Every import is rewritten in the same beginner style, with per-serving macro estimates
- [~] K8 Two-tap flow: Share › Copy link in Instagram or Safari, then "Paste link" in APEX OS *(needs an iPhone test; iPhone shows its own Paste button the first time)*
- [x] K9 Each import shows its cost ("a few cents") before you start, with a Stop button while it runs
Recipe view
- [x] K10 Servings stepper that scales amounts, shown as kitchen fractions (½, ⅓, ¾) and friendlier units (¾ lb becomes 12 oz)
- [x] K11 Per-serving macros, ingredient checklist, Add to grocery list, Log a serving, link back to the original
Cook mode
- [x] K12 One large step at a time with a progress bar, Back and Next
- [x] K13 "Start N-min timer" on timed steps; labeled kitchen timers ("Rice", "Simmer") run side by side and stay on screen when done
- [~] K14 Screen kept awake while cooking (Wake Lock) *(needs an iPhone test)*
- [x] K15 Ingredients peek with the scaled amounts
Grocery list
- [x] K16 Grouped by aisle (Produce, Meat & seafood, Dairy & eggs, Bakery, Pantry, Frozen, Spices & oils), with amounts, and duplicates merged across recipes
Apple Health setup
- [~] K17 Settings guide rewritten as tap-by-tap steps (which action to search for, what to tap) with copy buttons for everything you type *(needs following on the iPhone; iOS action names can differ slightly)*

Pantry (requested 2026-12-01)
- [~] K18 Barcode scanner with the iPhone camera (reader bundled with the app, works offline), plus "Use a photo" and "Type number" *(photo and typed lookups verified; live camera needs an iPhone test)*
- [x] K19 Product lookup from Open Food Facts: name, brand, size, photo, nutrition, ingredient grade with flags, and "Log it" to today
- [x] K20 Add by name, with automatic fridge/freezer/cupboard and estimated use-by dates you can change; "Use soon" section; "Used it up"
- [x] K21 "Cook with what I have": your recipes ranked by how much of each you already have, with "Add missing to groceries"
- [~] K22 New recipe ideas from Claude built from your pantry (expiring items first, sized to today's remaining calories and protein), then a full beginner recipe on tap *(verified with simulated replies; needs your API key)*
- [x] K23 Recipes show "In your pantry" per ingredient; Add to groceries skips what you have; checked-off groceries move into the pantry

More kitchen tools (requested 2026-12-01)
- [~] K24 Barcode button on Today's Fuel card logs a scanned food with a servings stepper and its ingredient grade *(typed lookup verified; live camera needs an iPhone test)*
- [x] K25 After cooking: log a serving, save leftovers to the fridge (4 days) or freezer (2 to 3 months), and take used amounts out of the pantry
- [x] K26 Leftovers show in the pantry and under "Leftovers to eat first", with one-tap "Eat one" logging
- [x] K27 "Always keep in stock" staples go back on the grocery list when used up, plus an "Add staples you're out of" button
- [~] K28 Add pantry items from a photo of the fridge, shelves, groceries or a receipt, checked by you before adding *(verified with a simulated reply; needs your API key)*
- [x] K29 This week: plan meals on the next 7 days (from a recipe's "Plan it" button or the week card), then "Shop for the week" fills the grocery list, skipping what's in the pantry

## L. Life features (requested 2026-12-02, see [RESEARCH.md](RESEARCH.md))
`[x]` means checked in a browser at iPhone width on 2026-12-02; `[~]` means built, with the reason it isn't confirmed.
- [x] L1 Quick add in plain words (task, groceries, note or inbox), offline
- [x] L2 Inbox and brain dump, sorted with one tap
- [x] L3 Repeating tasks; the next one appears when you finish
- [~] L4 Time estimates, "done by" time, too-full warning, Today/Tomorrow/Weekend/Next week/Someday *(screens open; not every path tapped)*
- [x] L5 Coming up, and weekly review with your numbers filled in
- [~] L6 Alerts through an iPhone Calendar file *(file format checked; needs an iPhone test)*
- [x] L7 Upkeep with how-due bars and ready-made home, car, plant, pet and personal chores
- [~] L8 Meds: doses, supply and refill warnings checked; as-needed log and 2-week history not tapped through. No interaction checks
- [x] L9 People, birthdays, countdowns and renewals (no amounts, per the spec)
- [x] L10 Checklists and notes
- [x] L11 Books with pages, pace and yearly goal
- [~] L12 Breathing and background sound start *(needs listening on iPhone)*; grounding, meditation bell and worry sheet built, not tapped through
- [x] L13 Sleep plan counted back from wake time; [~] hours behind needs real sleep logs
- [~] L14 Habits: x times a week checked; certain days, skip and pause built, not tapped through
- [~] L15 Focus rounds start *(break switching not run to the end)*; add and delete routines built
- [~] L16 Morning and evening prompts, look back, your own mood tags *(built; screens open)*
- [x] L17 Fasting timer start and stop
- [x] L18 Pick dinner for me
- [x] L19 8 new switchboard modules, all off leaves a working Home

## M. Pantry scanner fixes (requested 2026-12-02)
- [x] M1 Scanned items start as 1 package, label size shown, one-tap unit switch that converts when it can
- [x] M2 Photo and receipt items: weights become 1 package, counts stay counts *(simulated reply)*
- [x] M3 Full ingredient list with flagged ones highlighted, saved on the item
- [x] M4 Score breakdown, line by line from 100
- [x] M5 Optional USDA lookup *(live test with USDA's demo key; calls work from browsers)*
- [~] M6 Live camera *(needs an iPhone test)*

## N. Navigation (requested 2026-12-02)
- [x] N1 Bar with Home, Food, Train, Mind, Plan, Life; a tapped category takes the left slot and opens its screens
- [x] N2 25 short screens; no sideways scroll at 375 and 430 px
- [x] N3 Remembers the last screen per category
- [x] N4 Home dashboard with a gear that hides on scroll down and returns on scroll up
- [x] N5 Settings split into 9 short pages
- [~] N6 Glide feel, safe areas and reduced motion *(needs an iPhone test)*

## Decisions / deviations (approved 2026-12-01)
1. **AI models:** use `claude-haiku-5-5` for everything (Haiku only since 2026-12-28, J's choice to keep costs down) instead of the older `-4-5` models the spec names.
2. **Auto-backup copy:** iPhone Safari blocks copying to the clipboard without a tap, so `?autosave=1` tries to copy automatically and, if blocked, shows a one-tap "Copy CSV" button.
3. **Apple Health:** a website can't read Health data directly. The web version syncs through an iOS Shortcut (a tap or two, with step-by-step setup in the app); fully automatic sync is H2.
4. **Missing profile field:** Mifflin-St Jeor needs sex (the formula differs), so the profile adds it.
5. **Formulas the spec leaves open** (readiness score, XP points, recovery curve) get defined in the app and shown on screen, so the numbers are explainable.
6. **Project setup:** Node.js project (Vite + React + Tailwind + lucide-react), split into many small files and compiled to plain static files. Still no server.
7. **UI labels:** generic feature names in the app (e.g. "Ingredient Grade") instead of other companies' app names; the spec's module keys stay as-is in the data.
8. **PIN:** hides your screens on launch; it does not encrypt the saved data.
9. **AI features (scanner, task breakdown)** need your Anthropic API key; without one they show a clear "add your key in Settings" state.
10. **Vibration:** iPhone web apps can't vibrate, so the web rest timer alerts with sound and a screen flash; real vibration comes with H3.

## P. Tell APEX and recipe list (requested 2026-12-02)
`[x]` means checked in a browser at iPhone width with a simulated Claude reply on 2026-12-02.
- [x] P1 Home box: anything typed goes to Tell APEX when an API key is saved (offline quick add without one)
- [x] P2 Claude sorts one message into mood, energy, tags (new ones like "Anxious" are added), journal, food with macros, water, weight, sleep, steps, workout sets and cardio, tasks, groceries, habits and notes
- [x] P3 Review list before saving: remove anything wrong, then Add all
- [x] P4 Workouts said out loud are saved as a finished workout with volume, PRs and calories; unknown exercises become custom exercises
- [~] P5 Talk with the mic button (built-in speech recognition) *(needs an iPhone test; the keyboard's own mic always works)*
- [x] P6 Starter recipes can be removed (with Undo) and added back from "removed starter recipes"; removed ones also leave meal plan, pantry ideas and pick-dinner
- [x] P7 Imported recipes show "Saved in your recipes" and appear under "Your saved recipes"
- [x] P8 "Just save it as typed" keeps the offline quick add (inbox, repeats) available when a key is saved
- [x] P9 Settings › Siri setup guide with copy buttons (Dictate Text, marker text, Copy to Clipboard, notification), plus Back Tap and Action button tips
- [x] P10 Home "Paste it" bar after opening APEX; pastes the Siri capture into Tell APEX; a repeat paste says "already filed"
- [~] P11 Real Siri run on iPhone *(needs the shortcut built on the phone)*

## Q. iPhone gestures (requested 2026-12-02)
`[x]` means checked in a browser at iPhone width with simulated touch on 2026-12-02. `[~]` needs your iPhone.
- [x] Q1 Swipe a row left to show Delete (plus a shortcut like Tomorrow, Skip today, Done, Pin, Log it, Used up, Start); swipe all the way to delete at once
- [x] Q2 Every delete from a swipe shows Undo for 5 seconds; deleting a quit tracker or a finished workout still asks first
- [x] Q3 Hold a row (or a routine tile or goal card) for a menu: Edit, the row's shortcuts, Delete
- [x] Q4 Drag any sheet down by its top, or from its content once scrolled to the top, to close it; sheets also slide away when closed
- [x] Q5 Swipe in from the left edge to go back to Home
- [x] Q6 Pull down at the top of any screen to refresh (gets the newest version); skipped while a timer or workout is running
- [x] Q7 Tap the screen you're already on in the bottom bar to scroll to the top
- [x] Q8 Flick a message banner up or sideways to put it away
- [~] Q9 Haptic taps on toggles, check-offs, swipes and holds *(needs an iPhone on iOS 18 or later)*

## S. Autopilot (requested 2026-12-02)
`[x]` means checked in a browser at iPhone width with seeded data on 2026-12-02. `[~]` needs real days of use to see.
- [x] S1 Rollover, missed-repeat folding, refill, gift and renewal tasks, staples, meal-plan shopping, grocery merge, bought-to-pantry, auto favorites, book finish and checklist reset all fire on open and show in the Autopilot log
- [x] S2 Undo on a log entry puts back only that change, and the rule waits until tomorrow
- [x] S3 Logging food ends a fast that's been running at least an hour
- [x] S4 "For you" card with one-tap actions, Not today, Show more, and hold to turn a tip off
- [x] S5 Settings › Autopilot: 50 switches, log, Run now, Bring back tips
- [~] S6 Time-of-day tips (top 3, routines, wrap-up, wind-down, protein) at the right hours on the phone
- [~] S7 Weekly review task on a Sunday, chore bundle on Thursday or Friday
- [x] Q10 Groceries swipe for Got it; checklist items swipe to delete with Undo

- [x] P12 Settings › iPhone setup guide covering every outside-the-app iPhone step, with links to Siri, Health and Data vault
