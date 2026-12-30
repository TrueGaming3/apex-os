import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Sheet, Button, Toggle, cx } from '../components/ui.jsx';
import { DragList, moveIn } from '../components/DragList.jsx';

// Every card Home can show, in its built-in order. Keys are saved in
// settings.home, so never rename one.
export const HOME_CARDS = [
  ['add', 'Quick add', 'Type or say anything to log it'],
  ['game', 'Game', 'Level, HP, today’s quests'],
  ['rings', 'Rings', 'Readiness, calories, habits'],
  ['meals', 'Prepped meals', 'What’s ready, and what to eat now'],
  ['needs', 'Needs you', 'Doses, chores, birthdays'],
  ['calendar', 'Calendar', 'Today’s events'],
  ['tips', 'APEX noticed', 'Suggestions with one-tap fixes'],
  ['plan', 'Today’s plan', 'Your next few tasks'],
  ['streak', 'Streak and level', 'Shown when Game mode is off'],
  ['mood', 'How are you feeling?', 'Until you check in'],
  ['ease', 'Not feeling 100%?', 'Ease off for a few days'],
  ['save', 'Save today', 'The daily file for iCloud'],
];
const KEYS = HOME_CARDS.map(([k]) => k);

// Saved order first. A card added in a later version lands next to its
// built-in neighbor instead of at the bottom.
export function homeOrder(state) {
  const saved = (state.settings.home?.order || []).filter((k) => KEYS.includes(k));
  const out = [...new Set(saved)];
  KEYS.forEach((k, i) => {
    if (out.includes(k)) return;
    const before = KEYS.slice(0, i).reverse().find((x) => out.includes(x));
    out.splice(before ? out.indexOf(before) + 1 : 0, 0, k);
  });
  return out;
}
export const homeHidden = (state) => new Set(state.settings.home?.hidden || []);

export function ArrangeHomeSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const order = homeOrder(state);
  const hidden = homeHidden(state);
  const save = (patch) =>
    updateMasterState((d) => {
      d.settings.home = { order: homeOrder(d), hidden: [...homeHidden(d)], ...patch };
    });
  const info = Object.fromEntries(HOME_CARDS.map(([k, name, sub]) => [k, { name, sub }]));
  const changed = hidden.size > 0 || order.join() !== KEYS.join();
  return (
    <Sheet open={open} onClose={onClose} title="Arrange Home">
      <p className="mb-3 text-foot text-label2">Drag the grip to move a card. Switch off what you don’t want to see. Hiding a card never deletes anything.</p>
      <DragList items={order} keyOf={(k) => k} label="Cards on Home" onMove={(from, to) => save({ order: moveIn([...order], from, to) })}>
        {(k, i, grip) => (
          <div className="flex items-center rounded-2xl bg-pill">
            {grip(info[k].name)}
            <span className={cx('min-w-0 flex-1 py-2', hidden.has(k) && 'opacity-45')}>
              <span className="block truncate text-sub font-semibold">{info[k].name}</span>
              <span className="block truncate text-cap text-label2">{info[k].sub}</span>
            </span>
            <Toggle checked={!hidden.has(k)} label={`Show ${info[k].name} on Home`} onChange={(v) => save({ hidden: v ? [...hidden].filter((x) => x !== k) : [...hidden, k] })} />
          </div>
        )}
      </DragList>
      {changed && (
        <Button full className="mt-3" icon={RotateCcw} onClick={() => save({ order: [], hidden: [] })}>
          Put everything back
        </Button>
      )}
    </Sheet>
  );
}
