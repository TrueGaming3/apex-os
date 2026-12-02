# APEX OS architecture

A React + Vite single-page app, installed to the iPhone home screen as a PWA and hosted on GitHub Pages. There is no server. Every push to `main` deploys through `.github/workflows/deploy.yml`.

## Data
- All saved data is one object in `localStorage['apex_os_v1_master_data']`.
- `src/state/store.jsx` is the only place it is read and written. Changes go through `updateMasterState(fn)`, which gets a private copy to change.
- Loading deep-merges saved data over `defaultState()` from `src/state/defaults.js`, so a field added later is filled in without touching existing values. Day logs are merged with `emptyDay()` too.
- **Rule for new fields:** add them to `defaultState()` or `emptyDay()` with a safe empty value. Never rename or delete an existing field. Turning a module off hides it and never deletes its data.
- One snapshot is kept per day for the last 3 days (`apex_os_v1_snapshots`), plus JSON and CSV export and import under Settings › Data vault.
- `src/state/derive.js` computes everything that isn't stored, such as targets, streaks, readiness, PRs, XP and CSV export.

## Layout of `src/`
- `tabs/`: screens. `Home.jsx`, `Screens.jsx` (category screens), `More.jsx` (settings), with folders per area (`today`, `train`, `horizons` = food and kitchen, `mind`, `plan`, `life`, `insights`).
- `components/`: shared UI (`ui.jsx`: cards, sheets, toasts), the dock, timers, `QuickAdd.jsx` and `TellApex.jsx`.
- `lib/`: logic without UI. `claude.js` holds every Claude API call. `tell.js` is Tell APEX. Also `quickadd.js` (offline plain-words parser), `workout.js`, `kitchen.js`, `pantry.js`, `tasks.js`, `recur.js`, `health.js` (Apple Health links) and `util.js`.
- `data/`: built-in content: exercises, starter recipes (`meals.js`, with `visibleMeals(state)` to hide removed ones), gyms, poses and demo data.

## AI
- `lib/claude.js` calls `api.anthropic.com` straight from the browser with the user's own key, which is stored only on the phone. It asks for JSON matching a schema.
- Tell APEX (`lib/tell.js`) sends the message along with the list of exercise ids, habit ids and mood tags. Claude returns one structured answer. `planItems()` turns it into review items, each with its own `apply(draft)`. Nothing is written until the user taps Add.

## Siri
iOS Shortcuts can't open a Home Screen web app or write to its storage. The "Tell APEX" shortcut copies `APEX-TELL: <what you said>` to the clipboard. `SiriPastePill` (in `components/TellApex.jsx`) reads the clipboard when you tap it and hands the text to Tell APEX. `lib/siri.js` holds the marker, the parser and the duplicate guard.

## Cross-screen events
Hosts mounted in `App.jsx` listen for window events so any screen can open them: `apex-open-recipe`, `apex-plan-recipe` and `apex-tell` (`openTell({ text, listen, run })`).

## Gestures (`components/gestures.jsx`, `components/AppGestures.jsx`)
- `SwipeRow`: wrap a list row. Props: `onDelete`, `onEdit`, `actions` (extra swipe buttons), `menu` (extra hold-menu items), `title`. Uses pointer events with `touch-action: pan-y`, so vertical scrolling stays native. New list rows should use it.
- `Holdable`: hold-for-menu on tiles and cards that shouldn't swipe.
- `MenuHost` (mounted in `App.jsx`) shows the hold menu. Open it from anywhere with `openMenu({ rect, items, title })`.
- `withUndo(updateMasterState, message, fn)`: runs a change and offers Undo. It records which top-level keys (and, for objects like `days`, which entries) `fn` changed and puts only those back.
- `haptic(kind)`: `navigator.vibrate` where it exists, otherwise the iOS 18 switch-checkbox tap; silent elsewhere.
- `Sheet` (in `ui.jsx`) closes on a downward drag, using touch events so the drag can take over from the content's scroll at the top. Add `data-no-sheet-drag` to opt an element out.
- `useEdgeSwipeBack` and `usePullToRefresh` are wired in `App.jsx`. Both stand down while a sheet or menu is open; pull to refresh also waits out running timers and workouts. Add `data-no-pull` to opt out.
