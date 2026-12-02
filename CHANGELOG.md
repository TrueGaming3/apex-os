# Changelog

Newest first. Dates are when the change was made.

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
