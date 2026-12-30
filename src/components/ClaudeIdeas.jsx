// New meal ideas from Claude (Haiku, on your own key). Used in "What should I
// eat now?" and "Cook with what I have". Nothing is sent until you tap.
import React, { useEffect, useRef, useState } from 'react';
import { CircleCheck, Clock3, CookingPot, KeyRound, LoaderCircle, Sparkles } from 'lucide-react';
import { getDay, useStore } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { dayTotals, targets } from '../state/derive.js';
import { Button, TextInput, toast } from './ui.jsx';
import { pantryIdeas, pantryRecipe } from '../lib/claude.js';
import { usablePantry, useByStatus } from '../lib/pantry.js';
import { toRecipe } from '../tabs/horizons/Kitchen.jsx';

const Spin = (props) => <LoaderCircle {...props} className="animate-spin" />;
const openRecipe = (id) => window.dispatchEvent(new CustomEvent('apex-open-recipe', { detail: { id } }));
// The last answer, so closing and reopening doesn't cost another request.
let last = null;

export function ClaudeIdeas({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  // Cooked meals aren't ingredients.
  const pantry = usablePantry(state.pantry || []).filter((p) => !p.leftover);
  const [wish, setWish] = useState('');
  const [ideas, setIdeas] = useState(last);
  const [busy, setBusy] = useState(null); // 'ideas' | idea name
  const [err, setErr] = useState('');
  const abort = useRef(null);
  const keep = (x) => {
    last = x;
    setIdeas(x);
  };

  useEffect(() => {
    if (open) setIdeas(last);
    else {
      abort.current?.abort();
      setBusy(null);
      setErr('');
    }
  }, [open]);
  useEffect(() => () => abort.current?.abort(), []);

  const soonNames = pantry.filter((p) => (useByStatus(p.expires)?.days ?? 99) <= 3).map((p) => p.item || p.name);
  const hasKey = !!state.settings.apiKey;

  const getIdeas = async () => {
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy('ideas');
    setErr('');
    try {
      const t = targets(state);
      const eaten = dayTotals(getDay(state));
      const left = { kcal: Math.max(0, t.kcal - eaten.kcal), p: Math.max(0, t.protein - eaten.p) };
      keep(await pantryIdeas({ apiKey: state.settings.apiKey, pantry, soon: soonNames, wish, macros: left, avoid: (ideas || []).map((x) => x.name), signal: ctrl.signal }));
    } catch (e) {
      if (e.kind !== 'aborted') setErr(e.message);
    }
    setBusy(null);
  };

  const writeRecipe = async (idea) => {
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(idea.name);
    setErr('');
    try {
      const x = await pantryRecipe({ apiKey: state.settings.apiKey, idea, pantry, signal: ctrl.signal });
      if (!x.steps?.length || !x.ingredients?.length) throw new Error('Claude didn’t return a full recipe. Try again.');
      const recipe = toRecipe({ ...x, author: '' }, { url: '', kind: 'pantry' });
      updateMasterState((d) => {
        d.recipes = [recipe, ...(d.recipes || [])];
      });
      toast(`Saved ${recipe.name} to your recipes`);
      onClose();
      setTimeout(() => openRecipe(recipe.id), 50);
    } catch (e) {
      if (e.kind !== 'aborted') setErr(e.message);
    }
    setBusy(null);
  };

  return (
    <section>
      <h3 className="mb-1 flex items-center gap-1.5 px-1 text-headline">
        <Sparkles size={16} className="text-[#BF5AF2]" aria-hidden />
        New ideas from Claude
      </h3>
      <p className="mb-2 px-1 text-foot text-label2">{pantry.length ? `Built from your pantry${soonNames.length ? ', using what expires first' : ''}, and sized` : 'New meals sized'} to the calories and protein you have left today.</p>
      {!hasKey ? (
        <Button
          full
          icon={KeyRound}
          onClick={() => {
            onClose();
            go('more', 'ai');
          }}
        >
          Add your API key in Settings
        </Button>
      ) : (
        <>
          <div className="flex gap-2">
            <TextInput value={wish} onChange={(e) => setWish(e.target.value)} placeholder="In the mood for? e.g. something spicy" />
          </div>
          <Button variant="primary" full className="mt-2" icon={busy === 'ideas' ? Spin : Sparkles} disabled={!!busy} onClick={getIdeas}>
            {busy === 'ideas' ? 'Thinking…' : ideas ? 'Get 4 new ideas' : 'Get 4 ideas'}
          </Button>
          <p className="mt-1.5 text-center text-cap text-label3">Uses Claude Haiku on your API key, usually under a cent.</p>
        </>
      )}
      {err && <p className="mt-2 rounded-2xl bg-flare/10 p-3 text-foot text-flare">{err}</p>}
      {ideas && (
        <ul className="mt-3 space-y-2">
          {ideas.map((idea) => (
            <li key={idea.name} className="rounded-[20px] bg-pill p-3">
              <p className="text-sub font-semibold">{idea.name}</p>
              <p className="mt-0.5 text-foot text-label2">{idea.why}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2.5 font-round text-cap tabular-nums text-label2">
                <span className="inline-flex items-center gap-1">
                  <Clock3 size={12} aria-hidden />
                  {Math.round(idea.minutes)} min
                </span>
                <span>
                  {Math.round(idea.kcal)} kcal <span className="text-vital">P {Math.round(idea.p)}</span>
                </span>
              </p>
              {idea.uses?.length > 0 && (
                <p className="mt-1 flex gap-1 text-cap text-label2">
                  <CircleCheck size={12} className="mt-0.5 shrink-0 text-vital" aria-hidden />
                  <span>Uses {idea.uses.join(', ')}</span>
                </p>
              )}
              {idea.missing?.length > 0 && <p className="mt-0.5 text-cap text-ember">You’d need: {idea.missing.join(', ')}</p>}
              <Button size="sm" variant="vital" full className="mt-2" icon={busy === idea.name ? Spin : CookingPot} disabled={!!busy} onClick={() => writeRecipe(idea)}>
                {busy === idea.name ? 'Writing the recipe…' : 'Write the full recipe'}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
