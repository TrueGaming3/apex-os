# Changelog

Newest first. Dates are when the change was made.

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
