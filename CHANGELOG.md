# Changelog

Newest first. Dates are when the change was made.

## 2026-12-30: AI testing, round two: fixes
**Fixed**
- Food: chicken could land on the grocery list as just "boneless" (and breasts and thighs could merge into one line). Carnivore prep with three meals a day left out breakfast. Eating the last half serving logged a full one. "Eat by" in the pantry now matches the recipe. Scanned names no longer end in a period.
- Swapping an ingredient that's already on your grocery list swaps it there too, unless another recipe or you asked for it. Undo puts it back.
- Prices: the button names the item that still needs a size, and closing asks before throwing away what you typed.
- Workout: your order, removals and swaps in the suggested workout stay while you look at other screens. Face pulls no longer offer overhead presses as a swap. A weighted lift with no weight says so on the Log button. Moving a workout onto a day that has one tells you.
- "Not feeling 100%" now also shortens program workouts (4 exercises, 2 sets) and trades today's unfinished effort quests for gentle ones.
- Search: a calendar event opens that event, and a routine asks before its timer starts.
- Removing the demo data also removes what Autopilot made from it: groceries, favorites and gift tasks.

**Changed**
- Game mode: the first day of a new game never costs HP. Games already running keep their history.
- Readiness asks for sleep or a check-in instead of saying "Ready to push" when it knows nothing yet.
- The lifetime number on a habit reads "26 total" instead of "26×".

**Data (backward compatible)**
- No saved fields added or changed. The existing demo data shows all of this.

## 2026-12-30: Bottom bar no longer floats mid-screen
**Fixed**
- After the keyboard closed, an iPhone bug could leave the bottom bar and background glow about a keyboard's height too high, on any screen. APEX now notices when no field is in use and makes the iPhone measure the screen again, keeping your scroll position.

**Data (backward compatible)**
- No saved fields changed. Nothing new to show in the demo data.

## 2026-12-29: Ask Claude for meals and swaps
**Added**
- "What should I eat now?" has an optional **Ask Claude** for new meal ideas from your pantry and what you have left today. It can write the full recipe.
- Ingredient swaps have an optional **Ask Claude** that looks at the exact dish. You can say what matters, like dairy-free. With a key saved, Swap also shows on ingredients the built-in list doesn't cover.

**Changed**
- Asking for ideas again gives different ones, and closing the sheet keeps the last answer so you don't pay twice.

**Data (backward compatible)**
- No new saved fields. The built-in options work without a key. Both use Claude Haiku and only when tapped, so the demo data is unchanged.

## 2026-12-30: Instagram reels that hide their video
**Fixed**
- Google script version 7: when Instagram's embed page leaves a reel's video out (common now), the script asks Instagram a second way, the same way Instagram's own website does, before giving up.
- When a reel still can't be watched, the message says which step stopped it ("Instagram hid the video from APEX", "No recipe in that video", "APEX couldn't watch this video") with a short "What happened" line, instead of always "didn't let APEX open this post".
- Update prompts no longer say "version 4"; Settings › Calendar offers version 7 to anyone with a Gemini key and script 5 or 6.

**Data (backward compatible)**
- No saved fields changed. The demo video recipe already shows this feature.

## 2026-12-29: Six food features
**Added**
- **What should I eat now?** on Home and Fuel: three meals that fit your calories and protein left today. Prepped meals come first, then what your pantry can make. "Show me 3 others" for more.
- **Prepped meals on Home**: how many are left and when to eat them by. "Eat one" logs it and counts it down, with Undo.
- **Plan my prep** (Kitchen): pick meals a day, days and a diet. APEX picks 1 to 3 recipes that fit your targets and keep well, then fills the grocery list and cooking order. Swap any pick for another. "I cooked this" saves the portions.
- **Scan while I shop** (Shop): a scan finds the item on your list, checks it off and puts it in the pantry. Tap the right line if the match is off.
- **Swap** on ingredients you don't have (about 150 covered): the new amount, how the macros change and what to watch for. Your pick sticks to that recipe, including in its steps, prep and new groceries.
- **Cost per serving** in recipes and prep sessions, from prices you type while shopping. Basics without a price aren't counted.

**Fixed**
- Scanned snacks like Pringles go to the Pantry aisle instead of Spices.

**Changed**
- Matching recipes to your pantry is much faster.

**Data (backward compatible)**
- New optional fields: `prices`, `recipeSwaps`, `prepPrefs`, `prepSession.done`, grocery `inPantry`. Nothing renamed or removed. The demo data shows prepped meals, a short grocery list, prices and one swap, and "Remove demo data" takes them out.

## 2026-12-29: Overnight recheck
**Fixed**
- Barcode lookup says when the product database or USDA is busy, instead of "not found".
- Google Calendar says "busy" when Google is, instead of telling you to redeploy the script. Your last events stay.
- Closing the photo scanner, or taking a new photo, no longer lets an older scan's answer show up.
- Faster with a long history: APEX no longer works out the same dates again and again after each tap.

**Changed**
- Google script version 6 (optional): if the first Gemini model is busy or retired, it tries two others, so recipe videos work more often. The old backup model had been retired by Google.

**Data (backward compatible)**
- No saved fields changed, and nothing new to show in the demo data.

## 2026-12-29: Exercise animations: joints and clipping
**Fixed**
- Shoulders, elbows and knees no longer twist, flip or pinch while an exercise plays. Ankles and forearms stay within what a real joint can do.
- Hands and feet follow curved paths, reach what they hold or stand on, and stop passing through the body, the weights or the floor.
- Every exercise position was rechecked and most were redone. Leg press, rower and machine press look like the real machines, and the banded side walk now stands and steps instead of sitting.
- One-arm exercises hold the weight in one hand only.

**Added**
- Their own movement instead of a borrowed one: single-leg press, decline push-up, plank shoulder taps, slider curl, vertical climber, preacher, spider and drag curls, chest-supported row, seated reverse pec deck and seated rotary torso.
- `scripts/body/check.mjs` measures joints and clipping for every exercise.

**Data (backward compatible)**
- Drawing only. Exercise ids, workouts and saved data are untouched, so demo data is unchanged.

## 2026-12-29: The rest of the top 25 features
**Added: training**
- **Lifting programs** (Train › Workout › Programs): multi-week plans that fit your gym, add weight as you go, and line up again from today with one tap if you miss some.
- **Training calendar** (Train › History): done, planned and missed days in one month. Tap a day to move, skip or add a workout. Missed ones offer a better day instead of a scolding.
- **Soreness check**: say how sore each muscle is and today's workout does fewer sets there.
- **A rank for each lift**, Iron to Apex, against your bodyweight. Ranks come from your best ever and never drop.
- **Stretch and warm-up routines** and an **interval timer**, with a guided player that speaks and survives closing the app.
- **Voice coach for lifting**: says when rest is over and what's next. Optional, off by default (Workout settings).

**Added: food, habits and mind**
- **Learned calorie target**: works out what you really burn from your weight trend and food log. Optional, off by default (tap your target on Fuel).
- **Lifetime habit count**: how many times you've ever done a habit, and the next mark.
- **A year of moods** (Mind › Journal › Year): a colored square for each day. Tap one to see it or fill in a mood you missed.
- **Routine finish time**: "Done by 7:42" on each routine and while it runs. *Short on time* fits it into the minutes you have: steps shrink to at most half, then the longest ones drop out, never the ones you pin.

**Added: everywhere**
- **Search everything**: the magnifying glass on Home finds notes, tasks, recipes, workouts, exercises, habits, people, lists, logged food, journal lines and the app's own screens, and opens the exact thing.
- **Forecast** beside your day, the days ahead and your runs, with the best time to go. Off until you pick a place. Free from Open-Meteo, no key; only the place rounded to about a kilometre is sent.
- **Today's training** shows in Life › Agenda next to your tasks.
- **Game mode unlocks**: 14 background looks by level, any earned badge as your title, a monthly medal for full-clear days (5, 12, 20), 28 more badges with "Almost yours" progress, a stretch quest, and 4 new bosses from January 4.

**Data (backward compatible)**
- New, all optional with safe defaults: `days[date].sore`; `fitness.program`, `planned`, `sessions`; `runPlan.moved/skipped`; `settings.liftVoice`, `guidedVoice`, `interval`, `learnedFrom`, `weather`; `game.look`, `game.title`; `keep` on routine steps. Older saves and backups load as before.
- Past quests and bosses are untouched: the new ones only count from their start date. December's full-clear days already count toward this month's medal, so your coins can go up a little.
- Demo data shows all of it, with made-up weather that never goes online, and removes cleanly.

## 2026-12-29: Ready-made iPhone shortcuts
**Added**
- Install buttons for APEX Health Sync (Settings › Apple Health) and Tell APEX (Settings › Hey Siri). Nothing to build. The build-by-hand steps are still there.
- The ready-made Health shortcut also brings yesterday's full step count and works out sleep from each stage, leaving out awake time.

**Fixed**
- The by-hand steps used names iPhone may not show: it's Sleep and Active Calories.

**Data (backward compatible)**
- No saved data changes, so demo data is unchanged. Older shortcuts still work.

## 2026-12-29: Batch one of the top 25 features
**Added**
- **One exercise at a time.** A workout in progress shows the current exercise with its moving picture and one big pinned button: log the set, go to the next exercise (or superset partner), finish. Numbered dots jump around. List › "One exercise at a time" switches back to the long page.
- **Drag to reorder** exercises, both before you start and mid-workout. Moving one out of a superset unlinks it.
- **Log food on any day**: arrows and a date picker on Fuel, up to 14 days ahead. Everything on the screen (scan, barcode, favorites, drinks, water) goes to the day shown.
- **Log several foods at once** from favorites, the last 30 days and your recipes, with amounts.
- **Copy meals** to one or more days, or copy the day before onto an empty day.
- **Week menus**: save this week's meals (Food › Week › Menus) and plan them again on any start day.
- **Look back**: a month calendar (tap the date on Home, or Life › Agenda › Look back). Tap any day to see its workouts, food, habits, tasks, notes, steps, sleep and mood. Color the month by workouts, food, habits or mood. From a day you can open a workout, add or change its food, and fix habits you forgot to check off.
- **Not feeling 100%?** on Home and Train: say sick, sore or busy and for how long. Streaks hold, Game mode takes no HP, coins or stats, training nudges stop, built workouts drop to 2 sets and 4 exercises, and tasks that can wait can move.
- **Arrange Home**: drag cards into your order and hide the ones you don't want.
- **Replan my day**: when a timed task has slipped, slide the rest to the next free time, around your calendar. Lock what can't move; what doesn't fit goes to tomorrow.
- **Hold to log habits**: press and hold until the ring closes. Holding + on a counting habit finishes its goal. Keyboard and VoiceOver still use a normal press.

**Changed**
- Train › Workout shows the exercises first with Start pinned. Split, equipment, length, express, muscle and cardio choices moved into one settings sheet behind the chips. Favorite workouts are one-tap buttons at the top.
- The workout header now really stays on screen while you scroll (it was meant to, but the page's scroll setup stopped it).

**Data**
- New: `state.weekMenus`, `state.easeOff`, `settings.home`, `settings.workoutView`. All optional with defaults, so older saves and backups load as before. Food planned ahead lives in `days[date].food` like any other day.
- Demo data: a saved menu, two sick days last week, tomorrow's lunch, and two slipped tasks.

## 2026-12-29: Claude Haiku only
**Changed**
- Every Claude feature now runs on Haiku 5.5. Recipe imports (links, screenshots, pasted text) and "write the full recipe" in Pantry always used Sonnet 5.5 before, whatever Settings said.
- Settings › AI no longer has a model switch, since there is only one model. The cost notes in Kitchen and Pantry say Haiku.

**Data (backward compatible)**
- If Sonnet was picked on your phone or in an old backup, it switches to Haiku on its own. Nothing else changes.

## 2026-12-29: New graphics
**Changed**
- **Exercise demos** show a real 3D human body doing the lift, with proper lighting, shadows, a gripping hand and solid bars, plates, dumbbells and benches. Working muscles light up orange (main) and blue (helpers) on the body itself. Drag to spin it any way, including up and down; the view buttons now glide. Every exercise uses it.
- **Muscle maps** (Recovery, This week and "Muscles it works") are drawn from real anatomy, larger, with easier taps. Recovery colors run red, orange, yellow, green.
- **Game mode**: all 8 weekly bosses have their own portrait, which cracks at half health and gets stamped when beaten. Each rank has its own emblem (stars, wings, laurels, then a crown). Badges are bronze, silver, gold or purple medals by how hard they are. New coin, light rays and confetti for level-ups, and a clearer stats chart.
- Rings and progress bars across the app have more depth.
- Lat pulldowns, rows and face pulls now show a bar between the hands.

**Unchanged**
- Saved data, XP, quests, recovery numbers and every setting. The demo data already shows the new art (a boss, badges, recovery), so it needed no change.
- Phones that can't draw 3D get the old flat figure. The 3D body is one 277 KB download, saved for offline use after the first launch.

## 2026-12-29: Health sync that doesn't lose your numbers
**Fixed**
- The Paste message could never show up after a sync, because iPhone often closes APEX while Shortcuts is open. APEX now remembers it for 15 minutes, even after a restart. Same fix for iPhone Calendar.
- Steps written with a comma ("5,234") were saved as 5. Sleep written as a clock ("7:32:10") came in wrong.
- A sleep value of 0 (no data) no longer counts as a night without sleep.

**Added**
- A Paste button next to Sync from Health on Readiness, and Sync now and Paste in Settings › Apple Health.
- When a paste has no numbers, APEX says why (Health access is off, or the shortcut stopped early). When some are missing, it says which.
- Settings › Apple Health › "Not working?" with the usual fixes.

**Changed**
- Setup steps: the shortcut now copies each number as soon as it reads it, so a missing one (no sleep, no weight) can't lose the rest. Shortcuts built the old way still work.
- The morning automation tip now uses "App is opened" instead of a set time, since Health is locked while the iPhone is locked.

**Data (backward compatible)**
- No saved data changes. Demo data is unchanged: nothing new is stored.

## 2026-12-28: Bug fixes from the AI test round
**Fixed: things that could lose your data**
- Removing the demo data no longer removes food, water, habits or weight you logged yourself on the same days.
- Restoring an older point first saves where you are now, keeps your keys, and offers Undo. Importing a file that isn't an APEX backup is refused.
- Editing the run inside a mixed workout no longer wipes the lifting, and swapping an exercise keeps the sets you already did.
- A voice-coach run, cooking steps and kitchen timers come back if iPhone closes APEX.
- Old game quests and bosses are kept, so your level no longer drops. After midnight, taps land on the new day.
- Notes and journal text save on their own. Food and worry forms ask before throwing away what you typed.

**Fixed: everyday use**
- The Home button, Start cooking, and Focus routines all open and start where they should. Weight and reps boxes fit their numbers.
- Run times like 2845 or 28.45 are read as 28:45. Finishing a coached run early no longer logs the full distance.
- Weight suggestions stay within what your gym has. Records are worked out again after you edit a workout.
- The Home box understands "at 9 tonight", "tomorrow morning at 6", "every other Tuesday", "last day of every month" and "ran 3 miles in 28 min".
- Typed amounts are kept when adding to the pantry. Shopping counts what is at home only once across recipes, and changing prep portions updates the list instead of doubling it.
- Goals start fresh each week or month. Repeating tasks keep their weekday when done late.
- The same run from two places is counted once. Health numbers like "7,532" and sleep like "7:30" are read correctly.
- Home and Progress show the same level and streak. Slow connections time out with a message instead of hanging.

## 2026-12-03: Steps that come in too high
**Fixed**
- Readiness could show far more steps than you walked. The number arrives from the Health shortcut already too high, usually because it adds up steps from both the iPhone and the Apple Watch, so APEX now spots it and keeps those steps out of readiness until it's fixed.
- Two ways it notices: you type the real total from the Health app in Readiness › edit and it's well under the synced one, or a sync before 5 AM already has thousands of steps / a later sync comes in lower (the shortcut is grabbing the last 24 hours).
- Readiness then shows "Your steps are coming in too high" with the one change to make, an "Open the shortcut" button that opens APEX Health Sync for editing, and "I fixed it".
- Days whose steps you typed in by hand still count.

**Changed**
- Demo data: synced step logs on demo days and the steps fix card on Readiness (removed with the demo).

## 2026-12-03: Plan and Life are one tab, with your calendar and birthdays
**Changed**
- Plan and Life are now one tab, **Life**, with 6 screens: Agenda, Goals, People, Upkeep, Meds and Lists. The bottom bar has one fewer category.
- **Agenda** replaces Plan › Today and Plan › Next. Today is at the top (top 3, list or timeline, gentle guide), then the next 14 days, later tasks and Someday, all on one screen. Inbox sits beside it as a second view.
- Your Google and iPhone Calendar events show in the Agenda: today's under "On your calendar" and on the timeline, and the next 14 days day by day. Birthdays and dates show there too. Duplicates (a task and the same event, a birthday you already have) still show only once. The calendar button on the Today card opens sync and hidden duplicates.
- Goals has Goals and Weekly review. People has People, Birthdays and Dates. Lists has Checklists, Notes and Books.
- Plan › Today and Next each had a quick-add box; there is one now (dates like "dentist Friday 2pm" still go to the right day).
- "Unfinished from before" lists those tasks right on Today (it used to only be in Next), with the same "Move all to today" button.
- Old links and the "last screen" memory go to the new place (Plan › Inbox opens Agenda › Inbox, Life › Books opens Lists › Books).

**Added**
- Birthdays from your calendars go into People › Birthdays on their own: "Sam's birthday", "Mom bday", Google's contact birthdays, or anything in a calendar called Birthdays. An age in the title ("Alex's 30th Birthday") sets the birth year. Nothing is doubled: a person who already has that birthday is skipped, a person with no birthday gets it filled in, a birthday you typed is never changed, and one you delete stays deleted. Switch: Settings › Calendar › Add birthdays to People.
- Google script version 5 (optional update): brings every birthday for the next 12 months at once. Without it, birthdays still come in on their own about 6 weeks before each one.
- People › Birthdays: everyone's birthday, next one first, with a calendar mark on ones that came from your calendar.
- Demo data: sample calendar events (one hidden as a duplicate of a task), tasks for the coming days, an inbox thought, dates, and two birthdays that arrive from a sample Birthdays calendar.

**Removed (merged, nothing lost)**
- Plan tab (its screens are in Life). Plan › Next screen (now the "Coming up" part of Agenda). The second quick-add box. No saved data was changed or removed.

## 2026-12-03: Train's Library tab folded into Workout
**Changed**
- Train no longer has a separate Library tab. The exercise library is now a button at the top of Train › Workout, under the gym picker, and it's there during a workout too. My workouts was already on Workout.
- Nothing was removed: the library, exercise pages, favorites, exclusions and custom exercises all work the same.

**Data (backward compatible)**
- No data changes. If the app was last left on the old Library tab, it opens on Workout.

## 2026-12-03: Gemini keys in any format
**Fixed**
- APEX only accepted Gemini keys starting with "AIza", but Google also hands out keys in other formats. Any whole key now works, in the app and in the Google script (still version 4). The key is now sent in a header instead of the web address.

## 2026-12-03: Recipes from Instagram videos
**Added**
- APEX can watch the video. When a reel's caption doesn't have the recipe, your Google helper script sends the video to Google's Gemini AI, which watches and listens and writes the recipe down (ingredients said out loud or shown on screen, steps, times). Claude then turns it into APEX steps. Works for Instagram, YouTube, Facebook and TikTok links. No screenshots.
- Settings › API keys › Watch recipe videos: paste a free Gemini key (aistudio.google.com/apikey), with a Test button.
- Recipes written from a video say so, and note that amounts the creator didn't say are estimates.
- The import screen shows a "Watching the video" step (usually 30 to 90 seconds).
- When it can't work, it says why: no Gemini key yet (with a button to set it up), the script needs updating, Instagram blocked Google's servers, Gemini busy, or the video isn't a recipe.
- Demo data: a sample recipe imported from a reel.

**Changed**
- Google helper script is now version 4 (adds video watching). Settings › Calendar shows "Update your script". Your link stays the same.
- A recipe's own size note ("about 8 oz each") wins over APEX's typical piece size.

**Data (backward compatible)**
- New `settings.geminiKey` (empty by default, left out of backups). Recipes may have `source.kind: 'video'`.

## 2026-12-03: Free Watch workout import from the Health app
**Added**
- Settings › Apple Health › "Watch workouts with full detail", plus "Import from Health" on Train › Run › Runs. Export from the Health app (your picture › Export All Health Data › Save to Files), then pick export.zip. APEX reads every run, walk, ride, row, elliptical, stairs, jump rope and boxing workout with distance, time, pace, average and max heart rate, calories and climb, plus route maps for the last 90 days. Free, with no subscription.
- The big file is never loaded all at once. APEX reads the zip's index, unzips export.xml as a stream and keeps only the workouts, so a file of several hundred MB works on an iPhone. It handles zip64 too.
- Runs you logged by hand within 30 minutes are matched instead of doubled, and they gain heart rate and the map. Importing the same export again adds nothing.
- Demo data: this morning's demo run is a Health import with a route and heart rate.

**Changed**
- Strava now needs a paid Strava subscription to make an API key (Strava's 2026 change). The Strava page says so and points to the free import. The connection code stays for anyone who already pays for Strava.

**Data (backward compatible)**
- Imported workouts carry `hkId` ("hk:<type>:<start>") and `source: 'health'`. New `state.healthImport` = `{ lastAt, found, newest }` or null.

## 2026-12-03: Log a recipe portion, with your real amounts
**Added**
- Log on a recipe opens a portion sheet: pick how much you're eating (stepper, or ½, 1, 1½, 2) and the calories, protein, carbs and fat update live before you add it.
- "What went in": change what you actually used for the batch, like two big 10 oz salmon fillets instead of the recipe's 6 oz ones. Type pieces, oz, lb, g or cups and spoons. Each change shows its calories (+472 kcal) and the per-serving numbers follow. Works for fish, steaks, chicken, pork, lamb, ground meat, eggs, bacon, rice, pasta, potatoes, butter, oils, cheese and cream.
- Logging from a recipe you scaled (say 4 servings) treats that as the batch.
- Edit food shows the total for the servings you set, live, and a recipe's portion text follows the servings.
- Demo data: pan-seared salmon saved, and tonight's log has 1½ servings made with big fillets.

**Data (backward compatible)**
- Recipe log entries add `recipeId` and use the existing `qty` for servings. Older entries unchanged.

## 2026-12-03: Strava runs and a better run log
**Added**
- Settings › Strava: connect Strava once, and every run, walk and ride from the Apple Watch comes in on its own with distance, time, pace, average and max heart rate, climb and a route map. APEX checks every 15 minutes while it's open, and the first sync brings in the last 30 days. Lifting, yoga and other kinds are skipped, because lifts are logged in APEX.
- It goes through the same Google script as the calendar (now version 3). The script keeps the Strava keys, handles the sign-in and refreshes the token, so there's still no server. Setup is make a Strava API key, paste the Client ID and Secret, then tap Connect Strava.
- A run you also logged by hand isn't doubled: it keeps your numbers and gains the heart rate, climb and map.
- One run log (Train › Log run or ride, Runs › +, or tap any run to edit or delete it). Pick the kind, or tap "Same as last time" or a 1 mi, 5K or 10K chip. Type the time like 28:45 or type the pace instead, and it works out the other. It also takes average heart rate, calories, when (now, this morning, yesterday or a picked time), effort, shoes and a note. The Save button shows distance, time and pace.
- Runs list: route thumbnails, the Strava name ("Morning Run"), heart rate, and "Rate" on runs still waiting for effort.
- Demo data: this morning's demo run is a Strava run with a route, heart rate and climb.

**Changed**
- Turning the Health shortcut's day of Watch exercise into a workout is now a setting ("Add Watch exercise as a workout", Settings › Apple Health), off by default. A run logged by hand or from Strava takes its minutes off that day's Watch entry.
- The Google script's update note now covers Strava as well as recipe imports.

**Data (backward compatible)**
- New `state.strava` (clientId, connected, athlete, lastSync, lastTry, error, count) and `settings.watchWorkouts` (false), both filled in by the defaults merge.
- Cardio workouts can carry `stravaId`, `avgHr`, `maxHr`, `climbFt`, `polyline` and `set.hr`. Strava imports use `source: 'strava'`. Old workouts are unchanged.

## 2026-12-03: Saved workouts and favorite meals
**Added**
- My workouts (Train › Workout, also under Library): your saved workouts with a star to favorite them. Favorites sit above the workout builder; without favorites the card sits below it. Each one shows how many times you've done it and when you last did it.
- Save a workout from anywhere: the save button next to Start on the builder, "Save to My workouts" when you finish, the save button on any past workout in History, or build one from scratch with the + on My workouts.
- Saved workout editor: name, favorite, add exercises from the library, reorder, remove, set count per exercise and minutes for cardio. Hold or swipe a saved workout to start, edit, favorite, duplicate or delete it (with Undo).
- Starting a saved workout picks today's weights and reps from your last sessions, so it keeps progressing. APEX tells you if the gym you're at is missing equipment for some of it.
- Finishing a workout you started from a saved one offers "Update Push" to keep today's exercises for next time, instead of saving a copy.
- Favorite meals: star any recipe (your imports, starter recipes, library recipes) from the Kitchen list or the recipe page. They show as Favorite meals at the top of the Kitchen and as one-tap chips in Food › Fuel that log a serving. Favoriting a library recipe also saves it to My recipes.
- Fuel's favorites row is now "Favorites" (meals first, then foods), and the manage sheet lists both. Logged foods you star still save as quick foods like before.
- Demo data: Push, Pull and Legs saved (Push and Legs starred, the demo lifts count as done from them), a hand-made "Hotel gym 30" with a treadmill finisher, and three favorite meals.

**Fixed**
- Starting a saved workout while one was already running replaced it without asking. It now asks first.

**Data (backward compatible)**
- `templates` items gain optional `fav`, `createdAt` and, per exercise, `minutes` (cardio). Older templates load unchanged.
- Workouts started from a saved workout carry `templateId`. Older workouts are matched to a saved workout by title.
- New `favRecipes` (recipe ids, default `[]`). `favorites` (quick foods) is unchanged.

## 2026-12-02: Pantry amounts in pieces and servings
**Added**
- Pantry amounts by weight or count turn into pieces: 1.67 lb of salmon shows "about 4 to 5 fillets (6 oz each)", 3 chicken breasts shows "about 1.5 lb". Works for fish fillets, steaks, chicken breasts, thighs, drumsticks and wings, chops, eggs, shrimp, bacon, sausages and common produce (potatoes, onions, peppers, avocados, lemons...). Shown on pantry rows and while typing the amount.
- Recipes show what your pantry amount covers: "In your pantry: You have 1.67 lb, about 4 to 5 fillets. Enough for 4 servings", or "Enough for 4 of 6. Buy 2 more fillets (about 12 oz)" in orange when it's short.
- "Cook what I have": one tap sets the servings to what your pantry covers.
- Recipe ingredients by weight also show pieces ("2 lb chicken thighs, about 8 thighs").
- Demo data: 1.67 lb of salmon and 2 lb of chicken thighs in the pantry, and the sheet-pan salmon recipe saved, so all of this shows.

**Changed**
- Add to groceries buys only what's missing when the pantry has some (needs 6 fillets, you have about 4½: adds 2 fillets).
- Amounts you type show as typed (1.67 lb, not 1¾ lb).
- Switching a pantry item between lb and count converts the amount.

**Data (backward compatible)**
- No new fields. Uses the pantry's existing `qty` and `unit`.

## 2026-12-02: Pantry only says you have what you have
**Fixed**
- Recipes said things were "In your pantry" when they weren't. Matching was too loose: eggs counted as egg roll wrappers and egg whites, flour as flour tortillas, ground beef as any beef (liver, brisket, hot dogs), butter as butter lettuce, pepper as bell pepper and pepper jack, sugar as brown sugar, milk as condensed milk, green onions as onions, and "chicken or vegetable broth" as chicken. Matching now compares the food itself and ignores notes after a comma.
- Leftover meals in the pantry no longer count as their ingredients (leftover teriyaki chicken bowls aren't chicken for a new recipe).

**Added**
- Basics I always have (Pantry): salt, black pepper, butter, oils, cooking spray, sugar, flour, water and common seasonings (garlic powder, onion powder, paprika, chili powder, cumin, oregano, cinnamon, red pepper flakes). Recipes mark them "Basic, you always have this" and shopping never adds them. Add or remove any; removing one has Undo, and the starter basics can be added back.
- Unusual seasonings (smoked paprika, garam masala, sesame oil and the like) now show as needed unless they're in your pantry. Before, every spice was assumed.
- Demo data: a small pantry (chicken thighs, rice, soy sauce, broccoli, eggs, black beans and leftover teriyaki bowls) that shows the matching on the demo prep session.

**Changed**
- Add to groceries from a recipe, the prep session's Shop for everything, and Week's Shop all skip your basics as well as what's in your pantry.

**Data (backward compatible)**
- New `basics` (array of names). Missing or `null` means the starter list, so older saves work unchanged. Remove demo data also removes the demo pantry items.

## 2026-12-02: Instagram recipe links
**Fixed**
- Importing a recipe from an Instagram link failed with a message about the fetch tool. Instagram blocks apps (and often Claude's web fetch) from opening posts. APEX now reads the post's caption first and only asks Claude to search the web when the caption doesn't have the recipe.

**Added**
- TikTok and YouTube links: the caption or title is read straight from their public embed info, no setup.
- Instagram and Facebook links: read through your own Google helper script (the one Calendar uses). The script is now version 2 and can read a post's public caption. Settings › Calendar shows "Update your script" with 5 short steps when an older one is connected. Your link stays the same.
- When a post still can't be read, the import sheet says why in plain words and offers Screenshots and Paste caption, plus a link to set up or update the Google helper.

**Changed**
- Google Calendar script (version 2) is faster: it no longer checks your RSVP on every event, which was one slow lookup per event, and it keeps its answer for 5 minutes so a retry comes back right away. Invites you declined now show on Home too.

**Data (backward compatible)**
- `calendar.sources.google.version` records which script version answered (1 if missing). No other changes.

## 2026-12-02: Google Calendar keeps syncing when Google is slow
**Fixed**
- After the first sync, Google Calendar could keep failing with "took too long". APEX gave Google's script only 20 seconds, and on a full calendar the script often needs longer. It now waits up to 90 seconds.
- A sync that was interrupted because APEX went to the background no longer counts as a failure. APEX tries again as soon as it's back on screen.
- After a failed sync APEX tries again in 2 minutes, then 5, then every 15, instead of waiting 15 minutes each time. Your last events stay on Home the whole time.
- Home only shows a Google problem after 3 failed syncs in a row. Settings › Calendar still shows the latest one.
- Tapping Sync now while a sync is already running says so instead of doing nothing.

**Data (backward compatible)**
- New optional `calendar.sources.google.fails` (failed syncs in a row, reset on success). Older saves without it work as before.

## 2026-12-02: Watch workouts from a day of Health data
**Changed**
- The Apple Watch workout part of the Health shortcut now filters "Start Date is in the last 1 day" (Shortcuts has no hours option). The setup steps say so.
- APEX turns that day total into at most one Watch workout per day: it first takes off every workout that ended in the last 24 hours (lifts and runs logged in APEX, yesterday's Watch workout), ignores under 10 minutes left over, and grows the same entry when you sync again instead of adding another. Nothing is added while a workout is in progress.
- The kind (run or walk) is a guess, since the distance includes everyday walking. When the pace isn't believable it's saved as a walk with no distance, and the effort card lets you fix it. Calories aren't copied, because a day's active energy isn't the workout's.
- The sync toasts now count only workouts that were really added.

**Data (backward compatible)**
- New optional fields on imported Watch workouts: `healthWindow: true` and `healthId: "window:<date>"`. Older workouts don't have them and are left as they are.

## 2026-12-02: All Apple Health logging in one shortcut
**Changed**
- Apple Watch workouts now come in through the same APEX Health Sync shortcut as steps, sleep, weight and calories. Its setup (Settings › Apple Health) has a new "Apple Watch workout" part that adds the last 2 hours of exercise minutes, distance and active energy to the same text (`&wmin=&wmi=&wkcal=`), and an optional automation that runs the shortcut after every Watch workout.
- The separate "APEX Workout" automation guide in Log run or ride is replaced by a button that opens the Apple Health setup. Paste from Apple Watch reads the full Health text, so steps and sleep are saved too.
- Under 10 exercise minutes isn't treated as a workout. Syncing again within 2 hours updates the same workout instead of adding a second one, and nothing is added when a workout was logged in APEX in that window (so a lift isn't counted as a run).

**Data (backward compatible)**
- No new stored fields. Old `APEX-WORKOUT:` lines and `workout=` params still import, so an automation built before today keeps working.

## 2026-12-02: Calorie target follows your day (rest vs training)
**Added**
- Food › Fuel: the calorie target now changes with the day. Rest days come in lower, training days higher, and a typical week averages out close to the old fixed target. A line under the calorie bar says why, for example "Rest day: 2,440 target (−190). Work out today and it goes up to about 2,710." or "Training day: 2,780 target (+150)". Tap it for the details.
- "How your targets are set" shows the plain target, today's change and today's target, plus the last 7 days (rest / active / training / big training day and each day's target).
- On/off switch "Match calories to my day" in that sheet and in Settings › Profile. On by default.
- What counts: finished workouts and runs that day (logged calories when there are any, otherwise an estimate from distance or time), or Health active calories above your normal rest day, whichever is bigger, so a Watch workout isn't counted twice. The Health comparison starts once there are 4 rest days with active calories in the last 4 weeks.
- Safety: a rest day never drops more than 15% below the plain target, and the target never goes under resting burn or 1,500 kcal (men) / 1,200 kcal (women). One day's exercise adds at most 1,000 kcal before the phase adjustment. Protein and fat stay the same every day; carbs take up the difference.
- Demo data: 7, 6 and 4 days ago are now rest days, and Watch active calories are lower on rest days and higher on workout days, so the week list shows both.

**Changed**
- `targets(state, key)` returns the adaptive `kcal` (plus `baseKcal` and `day`), so Home's Fuel ring, Pantry ideas, Insights, CSV export, "Hit calories" and Game mode all use the day's target. Past days use their own workouts, so history stays accurate.

**Data (backward compatible)**
- New `settings.adaptiveCalories` (default `true`). Old saves get it from the defaults merge. Nothing else is stored; the day's target is worked out from existing workouts and `day.activeCal`.

## 2026-12-02: One-tap Apple Health shortcut install
**Added**
- Settings › Apple Health: "Install APEX Health Sync" button. It opens the shortcut's iCloud link, so Shortcuts shows Add Shortcut and nothing has to be built by hand.
- Until a link exists, the card shows "Already built it? Make it one tap": copy the shortcut's iCloud link on the iPhone (Share › Copy iCloud Link) and tap Paste. APEX pulls the link out of whatever was copied and checks it is an icloud.com/shortcuts link.
- `HEALTH_SHORTCUT_LINK` in `lib/health.js` builds a link into the app itself, for every install.

**Why not a downloadable file:** iPhone only installs shortcuts Apple has signed. Signing needs a Mac signed into iCloud (tested on a GitHub Mac on 2026-12-02: "you must be signed into iCloud"), so an iCloud link made on the iPhone is the only Mac-free way.

**Data (backward compatible)**
- New `settings.shortcutLinks.health` (string, default ''). Old saves get it from the defaults merge. It is kept in backups. Demo data does not set it, because a made-up link would open a broken page in Shortcuts.

## 2026-12-02: Recipe library (1,000 recipes) and meal prep
**Added**
- Food › Kitchen › Recipe library: 1,000 ready-made recipes that come with the app. Category tiles (meal prep, keto, carnivore, steak dishes, healthy, fried foods, exotic, chicken, seafood, pork and lamb, air fryer, grill, 20 minutes or less, one pan, slow cooker, soups, Mexican, pasta, salads and bowls, burgers and sandwiches, breakfast, comfort food, vegetarian, snacks and sides, desserts, shakes), a search that looks in names, cuisines and ingredients, diet filters (high protein, low carb, keto, carnivore, gluten-free, dairy-free, vegetarian, vegan), a "Preps well" filter and sorting by protein, calories or time.
- Every library recipe is written for beginners: equipment list, heat level and oven temperature on each step, timers, a "done when" check, and short explanations the first time a technique comes up (sear, simmer, rest, fold, frying safely and more). Per-serving calories, protein, carbs and fat are worked out from the ingredients.
- Recipe pages now show a short description, difficulty, cuisine, and a storage card: how many days it keeps in the fridge, months in the freezer, and how to reheat it.
- Save a library recipe to My recipes (bookmark). Saved ones show in My recipes, Pick dinner for me, Cook from pantry and Autopilot's dinner planning.
- Meal prep: a "Batch for the week" row (4, 6, 8, 10 servings) under the servings stepper, a Prep button on every recipe, and a Meal prep session sheet: pick several recipes (the picker starts on recipes that prep well), set portions for each, see total portions and average calories and protein, a cooking order (oven dishes first), when to eat each one by, and "Shop for everything", which adds one combined grocery list and skips what's in the pantry.
- The week planner's recipe search and Cook from pantry also search the library.
- Demo data: 4 saved library recipes, a prep session (teriyaki chicken bowls and chipotle chicken burrito bowls, 9 portions) and 2 library dinners on the week plan. "Remove demo data" takes out only what the demo added.

**Changed**
- Eating out is retired: its filter is gone and the 6 eating-out guides no longer show in lists. They stay in the app's data so anything you already planned or logged still opens.
- Long times read as hours ("8 hr", "1 hr 15 min").
- Shopping list names pluralize more carefully ("2 chipotle peppers (canned in adobo sauce)", "fresh thyme", "ears of corn").

**Data (backward compatible)**
- The library is not stored in your data. It's a separate file (about 90 KB zipped) the app loads a second after opening, and the offline cache keeps it after the first load.
- New `savedLibrary: []` (library recipe ids you saved) and `prepSession: null` (`{ id, items: [{ id, servings }], createdAt, shopped }`), filled in for older saves by the default merge.
- Meal plan entries can point at library ids (`lib-...`). Until the library has loaded they wait instead of disappearing, and Autopilot won't suggest planning dinners for days that already have one.

## 2026-12-02: Game mode (levels, quests, bosses and consequences)
**Added**
- Game mode, on by default, with a switch in Settings › Game mode and in the Game sheet. Off hides everything game-related and APEX looks as before. Progress keeps counting while it's off.
- A Game card on Home: level and rank (Rookie, Grinder, Contender, Athlete, Elite, Apex, one every 10 levels), XP to the next level, coins, HP, streak and Streak Shields, today's 3 quests, the weekly boss and a rust warning. Tap it for the Game sheet: Today (quests with one swap a day, boss details, bonus XP, what happened), Stats (radar of 5 stats and rust status), Badges (32), Shop (your own rewards priced in coins) and Rules.
- Five stats: Strength, Endurance, Fuel, Mind, Discipline. Every bit of XP feeds one.
- Bonus XP on top of the usual XP: set effort (Easy/Good/Hard/All out) and run effort, beating last time, step goal, protein, sleep, a rest day after lifting, quests, full clears, bosses, a comeback day (double), and +5% per week of streak (up to +25%). When the workout score from the recovery work is present, it is used instead of the set-effort bonus so nothing counts twice.
- Consequences, with a Gentle / Normal / Hardcore setting: stats rust after their grace days and win back at double speed; missed quests cost HP, and at 0 HP you're knocked out (no coins until a full clear); a boss that escapes on Sunday steals coins and 20 HP; a missed day breaks the streak unless a Shield saves it. Your level never goes down, and nothing counts from before Game mode started.
- Full-screen celebrations for level-ups, new ranks, boss wins and badges (Quiet celebrations turns them into a toast).
- Evening nudge: after 6 PM, a "For you" card lists the quests left and what you lose by skipping them (Autopilot rule "Evening quest nudge").
- Demo data now starts Game mode two weeks back with quests, a beaten boss and an escaped one, set ratings, a run and three shop rewards. Remove demo data takes them back out.

**Data (backward compatible)**
- New top-level `game: { enabled, intensity, calm, nudge, startedAt, quests, rerolls, bosses, rewards, redeemed, seen }`, filled in for older saves by the default merge. Levels, stats, coins, HP, streaks and badges are worked out from history and never stored. Picks older than 60 days are cleared. Existing data and the existing XP numbers are unchanged; the old XP total is the starting point of the game level.
- `latestWeight` caches its lookup when it's handed a frozen `days` object (only Game mode's replay does this), so long histories stay fast. Behaviour is unchanged.

## 2026-12-02: Muscle recovery, workout score and detailed exercise figure
**Added**
- Runs, rides and walks now drain your muscles on the recovery map. How much depends on minutes (or miles), how leg-heavy the activity is (a run counts about 5 times more than a walk) and how hard it was (1 to 10). An unrated session counts as moderate until you rate it.
- Apple Watch workouts: Train › Workout › "Log run or ride" has **Paste from Apple Watch** plus a guide for an "Apple Watch Workout ends" Shortcuts automation that copies `APEX-WORKOUT: min=..&mi=..&kcal=..`. The Health sync link also accepts `workout=Type|min|mi|kcal|end`. Imports are deduped, and the kind (run, walk, ride...) is guessed from the pace when missing, with one-tap fixing.
- "How hard was that 3.1 mi run?" card: shows above the dock for any finished cardio session from the last 2 days without an effort rating, then tells you where your legs are and what's fresh instead.
- Muscle recovery map redrawn: 19 muscles (chest, front/side/rear delts, traps, lats, upper back, lower back, biceps, triceps, forearms, abs, obliques, glutes, abductors, adductors, quads, hamstrings, calves) on a properly proportioned front and back figure. Tap a muscle to see what hit it (e.g. "Outdoor run, today, effort 8/10: −27%") and when it's back to full.
- "This week" map: effective sets per muscle against a weekly target (grey, blue, green when hit, gold for bonus), with "5 more hard sets this week to hit your target".
- How did that set feel: after each working set, tap Easy, Good, Hard or All out (can be turned off in the builder's settings). It feeds recovery (easy 0.75x to all out 1.4x fatigue), the "This week" map (hard sets count extra) and next time's targets (easy top sets earn a double weight jump; an all-out miss keeps the weight with an encouraging note).
- Workout score (0 to 100) on the Finish sheet, in Progress with a trend of the last 8 and in History: finished the plan, hit your targets, effort, beat last time. Labels stay positive ("Showed up. That counts" up to "Beast mode"). Adds up to +20 XP per workout as a "Workout score" XP part.
- Exercise figure: three-piece spine that bows and crunches, shoulder blades that lift and push or pull with the arms, pelvis that turns with the torso, counter-rotating run stride, heels, feet and hands, a head that keeps its gaze, tapered limbs with muscle bellies, and a 4-ring torso with pecs, abs, obliques, lats, traps, upper back, lower back and glutes. Working muscles glow and swell with each rep (orange = main, blue = helpers). Pulls and hinges open on a back view.
- Exercise detail: a small 19-muscle map of what the exercise works.
- Demo data: set feel on every demo set, set targets, an Apple Watch run from this morning waiting for its effort rating, and a ride.

**Fixed**
- The old recovery map's outline didn't line up with its muscles (arms outside the body, floating legs).
- The reps box in a workout cut off two-digit numbers ("1" instead of "10").

**Data (backward compatible)**
- New optional fields: `set.feel` ('easy' | 'good' | 'hard' | 'max'), `workout.plannedSets`, `workout.healthId`, `workout.kindGuessed`, `workout.effortSkipped`, and `settings.askSetFeel` (default on, added through `defaultState`). Old workouts without them score and recover exactly as before (no feel = 1x).
- `recovery(state)` keeps its shape for the workout builder; the new `muscleRecovery(state)` returns the 19 regions.

## 2026-12-02: Detailed gym editor, 94 pieces of equipment with pictures, and gym locations you can set by hand
**Added**
- The gym editor is now three tabs: Equipment, Weights and Location.
- Equipment: 94 pieces (up from 32), each with its own drawing, grouped into free weights, racks and benches, pin machines, plate-loaded machines, cables, cardio, functional gear and small gear. Search, "Have" and "Don't have" filters, "Select all" per group, and presets for commercial, home, dumbbells only, bodyweight, hotel, apartment or office, strength, and CrossFit gyms.
- A live count of how many exercises the gym unlocks, so you can see what each machine adds.
- Tap ⓘ on any machine for a big picture, what it is, which exercises it unlocks, an "Out of order for now" switch (workouts skip it until you turn it back on), a note (seat setting, where it is, busy times) and, for weight machines, the heaviest setting and the weight jumps. Workouts round machine weights to those jumps and never suggest more than the heaviest setting. The note shows under the exercise during a workout.
- Weights: lightest dumbbell, which kettlebells the gym has, bar weight, plates (now including 100, 15 and 1.25), and the usual machine jumps.
- Location: search by gym name or address, paste a Google or Apple Maps link or coordinates, or use where you are. A small map shows the pin; tap it to move the pin. Choose how close you need to be (150 to 800 m) for "Pick my gym by location" to switch to it. Open the spot in Apple Maps.
- 41 new exercises that use the new equipment (T-bar row, pendulum squat, belt squat, safety bar squat, assisted pull-up, machine lateral raise, glute-ham raise, sled push, ski erg and more). Some existing ones now also accept matching equipment, for example the preacher curl works with dumbbells and the preacher bench.
- New gyms open straight into the editor.
- Gyms saved before this update show "APEX now knows 62 more machines" until you review them once.
- Demo data adds a second sample gym with a pinned location, notes, per-machine weights and one machine out of order. Remove demo data takes it out again.

**Data (backward compatible)**
- New gym fields, filled in on load for older saves: `dbMin` (5), `kbWeights` (null = all), `details` ({}), `radius` (400), `eqVersion` (1 for old gyms, 2 after a save). `location` may now also carry `address` and `source`; old `{ lat, lng }` locations still work.
- No equipment id was renamed or removed, and nothing in an existing gym's list is changed on load.
- Location search and the map use OpenStreetMap over the internet. Nothing else is sent anywhere.

## 2026-12-02: Running, goals and progress (ideas from top fitness apps)
**Added**
- Train › Run (new): run plans for a first 5K, a faster 5K, a 10K or a half marathon, with your own run days. Today's run shows up with a colored outline of the workout. "Start with voice coach" talks you through it out loud (run, walk, fast, halfway, last one, 10 seconds), keeps the screen on and catches up if the phone locked. When it ends it asks how hard the run was (1 to 10).
- Runs logged any way (Apple Watch through Health, the voice coach, or "Log a run") check off the next plan run by themselves.
- Runs view: weekly miles ring, recent runs with pace and effort, running records (fastest mile, 5K, 10K, half, longest run, most miles in a week) and a "new record" message.
- Shoes: runs add miles to your default pair by themselves. APEX warns at 90% of the limit (400 miles by default).
- Train › Progress › Goals: weekly training goal (2 to 6 days) with a ring, a streak of weeks and the last 8 weeks. Rest days never break it. Weekly running miles bar.
- Strength goals, for example bench 225 or squat 315 × 3: percent done, best estimated max, and the date you'll hit it at your current pace. A toast celebrates when you reach one.
- Train › Progress › Recap: the month's workouts, time, pounds lifted (as cars, elephants...), miles, PRs and best week. This month is compared with the same days of last month, so the 2nd of the month isn't compared with a whole month. Shareable.
- Train › Body › Measure: waist, chest, arms, thighs, hips, neck and body fat with a trend chart, and progress photos (front, side, back) with a before and after slider.
- Switchboard module "Running & goals" (`runCoach`).
- Demo data: 6 runs (some marked as from the Watch) with effort, a Faster 5K plan in week 2, two strength goals, three measurements and a pair of shoes near their limit.

**Data (backward compatible)**
- New top-level `fitness: { weeklyGoal, mileGoal, measurements, photos, liftGoals, runPlan, shoes }`, filled in for older saves by the default merge.
- Runs are normal entries in `workouts` (a cardio item with `minutes`, `distance`, `kcal`). New optional workout fields: `effort` (1 to 10), `source` ('manual' or 'health'), `shoeId`, `planSession`. Older workouts without them work as before.
- Progress photos are stored in IndexedDB under `photo:<id>` (same `kv` store), not in the main state, so saves and the localStorage mirror stay small. They are not in JSON backups.
- The run plan stores only its settings and which sessions are done; the sessions are rebuilt from those.

## 2026-12-02: Alcohol in Calories (scan, tap or tell)
**Added**
- An Alcohol section inside Food › Fuel › Calories, under today's food log. It shows drinks today, calories from drinks, and standard drinks over the last 7 days against a weekly limit (bar turns orange at 80% and red when over, plus how many of the 7 days were alcohol-free).
- One-tap drinks: beer, light beer, glass of wine, shot, mixed drink, hard seltzer. Each one has Undo. "Add" opens a drink sheet (kind, name, size in fl oz, alcohol %, carbs, how many). Calories fill themselves in from size, alcohol % and carbs until you type your own.
- Scanning: the AI scanner has a new "Drink or bottle" mode that reads a can, bottle, label, glass or cocktail. Meal photos and nutrition labels also spot drinks and send them to Alcohol. Barcode scans of beer, wine and spirits (from Open Food Facts) go to Alcohol too, with calories estimated when the label has none, which is common for alcohol.
- Tell APEX understands drinks ("had three Coors Lights and some wings"): drinks show up as their own Alcohol items with the count and standard drinks, food stays food.
- Autopilot, 3 new suggestions (53 rules now): weekly drink limit (at 80% and when over), water between drinks (after 2 drinks in a day, one tap adds 16 oz), and a morning-after card after 3+ drinks (water first, and an easier workout if readiness is low). Drinks are never turned into automatic favorites or offered as "your usual".
- Weekly limit setting (slider button in the Alcohol section). Default follows the US low-risk guideline: 14 a week for men, 7 for women. 0 turns it off.
- CSV export: two new columns at the end, `Alcohol_Drinks` and `Alcohol_kcal`.
- Switchboard: a new Alcohol module (on by default).
- Demo data: drinks on weekend nights, a weeknight glass of wine, 3 drinks yesterday and 2 glasses of wine today, so the Alcohol section and all three Autopilot cards can be seen. A light beer favorite is added too. "Remove demo data" takes it all back out.

**Data (backward compatible)**
- Drinks are saved as normal items in `days[date].food` with one extra field, `alcohol: { type, oz, abv, std }`. Their calories and carbs count in every total that already existed. Older food items have no `alcohol` field and are unchanged. No migration is needed.
- New `profile.drinkLimit` (null = use the guideline), filled in by the default merge.
- New module key `alcoholTracker`. Turning it off hides the section, and drinks then show in the normal food log, so nothing disappears.

## 2026-12-02: Calendar on Home (Google and iPhone), without duplicates
**Added**
- Settings › Calendar. Google Calendar syncs on its own after a one-time, 5-minute setup: paste a small read-only script at script.google.com, deploy it as a web app, and paste its link into APEX. APEX then fetches every calendar on open and every 15 minutes while open.
- iPhone Calendar (iCloud and anything else on the phone) through an "APEX Calendar Sync" shortcut and one Paste tap, the same way as Apple Health. Optional.
- A Calendar card on Home: today's events, plus tomorrow's after 6 PM. Tap it for the next two weeks.
- Duplicate detection. An event is hidden when APEX already has it: the same event in Google and iPhone Calendar or in two calendars, a birthday under People, a countdown, anniversary or renewal under People › Dates, a task in Plan on the same day, or an Upkeep chore due that day. Hidden events are listed in the calendar sheet with a "Show it" button if APEX got one wrong.
- A Calendar module in the Switchboard and a Calendar section in the iPhone setup guide.

**Data (backward compatible)**
- New top-level `calendar: { googleUrl, apple, events, sources, keep }`, filled in for older saves by the default merge. `events` is a copy of the calendars from yesterday to 45 days ahead, replaced per source on each sync. Duplicates are worked out on screen and never stored, and nothing in People, Plan or Upkeep is changed or deleted.
- New module key `calendarSync` (on by default; shows nothing until a calendar is connected).
- Backups leave out `calendar.googleUrl`, because anyone with that link can read the calendar. Importing a backup keeps the link already on the phone.

## 2026-12-02: iPhone setup guide
**Added**
- Settings › iPhone setup guide: one page that explains every step done in iPhone itself: Home Screen install, Siri, Back Tap and the Action button, Apple Health, Calendar alerts, iCloud Drive backups, moving to a new phone, the Paste bubble, camera, microphone, location and haptics. It links to the Siri, Health and Data vault pages.

**Data:** none. This is text only.

## 2026-12-02: More swipe actions
- Groceries: swipe a row for "Got it" (or "Need it" to uncheck) next to Delete.
- Checklists: swipe an item inside a list to delete it, with Undo.

## 2026-12-02: Autopilot (50 automations)
**Added**
- Autopilot runs when APEX opens, when you come back after 10 minutes, and every 10 minutes while it's open. Each change shows in Settings › Autopilot with its own Undo, and a toast says what it did.
- Things it does on its own (each can be switched off): moves unfinished tasks to today; folds missed repeats into one copy today; adds a Sunday "Weekly review" task; restocks always-in-stock items; shops for meals planned in the next 7 days (skipping pantry items and spices); merges duplicate grocery lines; moves checked-off groceries into the pantry after 3 hours; saves foods you log 3 times in two weeks as favorites; ends a running fast (1h+) when you log food; adds "Refill …" when a medicine runs low; adds a gift task a week before a birthday; adds a renewal task 2 weeks out; bundles 2+ overdue chores into one Saturday task (Thursday and Friday); marks a book finished at its last page; resets a finished checklist the next day.
- Home has a "For you" card of suggestions with one-tap actions: tasks you keep pushing, pick my top 3, old inbox, overbooked day, evening wrap-up, goals running behind, often-bought items as staples, log your usual, protein catch-up, fasting goal reached, use soon, clear expired food, tonight's dinner, thaw reminder, plan 3 dinners, weigh-in, Health sync, time to train, low readiness, weight stall on a cut, routine at the right time, streak guard, habit too hard, raise the bar, low days, stressed, sleep debt, wind-down, fill in yesterday's mood, missed doses, did you wish them happy birthday, start the next book, reading nudge and a weekly backup. Tap × for "not today", or hold a card to turn that kind of tip off.
- A one-line summary of your day under the greeting.
- Settings › Autopilot: a switch for each of the 50 rules, the activity log with Undo, Run now and Bring back tips.

**Changed**
- Meal plan "Shop" skips meals Autopilot already shopped for, so nothing is added twice.
- Logging food through Tell APEX also ends a running fast.

**Data (backward compatible)**
- New top-level `autopilot: { off, dismissed, once, log, lastRun, bought }`, filled in for older saves by the default merge. The log keeps at most 40 entries from the last 14 days, and dismissed tips are forgotten after 30 days.
- New optional fields: `task.rolled` (times moved forward) and `task.source: 'autopilot'`, `grocery.checkedAt`, `mealPlan[day][].shopped`, `list.finishedOn`, `favorite.auto`, `fasting.log[].auto`. Nothing is renamed or removed.
- The weekly backup reminder reads and sets `meta.lastBackup` through `shareBackup`, so backups never include API keys or the PIN.

## 2026-12-02: Safer storage
**Added**
- Your data now lives in the phone's app database (IndexedDB), which holds far more than the old ~5 MB limit. Your existing data is copied over and checked on first launch.
- A warning banner if a change can't be saved, with "Save a backup" and "Try again".
- Data vault shows how much storage is used, where data is saved, and when you last backed up.
- 7 daily restore points instead of 3. A restore point is also made when the app stays open past midnight.

**Changed**
- JSON backups (including the emergency export) no longer contain your Anthropic or USDA keys or your PIN. Importing a backup keeps the keys already saved on this phone.
- Undo after a swipe delete puts back only what was deleted. Anything added or edited in those few seconds stays.

**Data (backward compatible)**
- New `meta.savedAt` (when the copy was saved) and `meta.lastBackup` (last backup shared), both filled in by the default merge.
- The old localStorage copy (`apex_os_v1_master_data`) is kept and still updated as a fallback, so going back to an older build still finds the data. Old localStorage restore points are moved into IndexedDB and removed from localStorage only after every one is confirmed copied.

## 2026-12-02: iPhone gestures
**Added**
- Swipe a list row left for Delete and a quick action (Tomorrow, Skip today, Done, Pin, Log it, Used up, Start). Swipe all the way across to delete at once.
- Undo after every swipe delete. Quit trackers and finished workouts still ask first.
- Hold a row, routine tile or goal card for a menu with Edit, quick actions and Delete.
- Drag sheets down to close them; they also slide away instead of vanishing.
- Swipe in from the left edge to go back to Home.
- Pull down at the top of a screen to refresh and get the newest version (not while a timer or workout is running).
- Tap the tab you're on to scroll back to the top. Flick a banner away.
- Light haptic taps on iPhone (iOS 18+) for toggles, check-offs, swipes and holds.

**Data (backward compatible)**
- No new fields. Deleted habits and meds are archived as before, and Undo puts back exactly what the delete changed.

## 2026-12-02: Hey Siri, Tell APEX
**Added**
- Settings › Siri: a step-by-step guide to build a "Tell APEX" iOS Shortcut that takes dictation and copies it to the clipboard with an `APEX-TELL:` marker. It also covers Back Tap and the Action button.
- When the shortcut is marked as set up, Home shows a purple "Said something to Siri? Paste it" bar each time APEX opens (for 10 minutes). One tap pastes the message into Tell APEX and sorts it.
- A message is remembered once it's saved, so pasting the same one twice says "already filed" instead of logging it again.

**Data (backward compatible)**
- New setting `settings.siriShortcut` (default `false`), filled in for older saves by the default merge.
- The last filed Siri message is kept in `localStorage['apex_siri_last']`, outside the main data. It's only used to stop duplicates.

## 2026-12-02: Tell APEX and starter recipe removal
**Added**
- Tell APEX: type or talk in the Home box and Claude sorts one message into mood, energy and tags, a journal entry, food with macros, water, weight, sleep, steps, workout sets and cardio, tasks, groceries, habits and notes. You review the list and remove anything before it saves. This needs your API key; without one, the box works as the offline quick add.
- A mic button in the Home box, using the phone's speech recognition.
- "Just save it as typed" in Tell APEX keeps the offline quick add (inbox, repeats, groceries) available when a key is saved.
- Kitchen: starter recipes can be removed (with Undo) and added back from "removed starter recipes".
- Imported recipes are marked "Saved in your recipes".

**Data (backward compatible)**
- New `hiddenMeals: []` holds the ids of removed starter recipes. Older saves get it filled in automatically by the default merge. No recipe is deleted.
- Items added by Tell APEX carry `source: 'tell'` (food, journal, workouts). Journal entries also keep the original wording in `said`. Unknown exercises become normal custom exercises, and new mood tags go into `customFactors`.

## 2026-12-02: Navigation, pantry scanner, life features
- New Home and category navigation, a pantry scanner with explained grades, and life features (quick add, inbox, repeats, upkeep, meds, people, lists, books, calm, sleep, fasting).

## 2026-12-01: APEX OS 1.0, Kitchen, Pantry
- Installable iPhone app for training, nutrition, habits and focus. Beginner recipes, cook mode, recipe import, grocery list, pantry, barcode scanning and meal plan.
