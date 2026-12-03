import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Sparkles, Smile, BookOpen, Utensils, GlassWater, Scale, Dumbbell, ListTodo, ShoppingBasket, CircleCheck, NotebookPen, Wine, X, LoaderCircle, KeyRound, Pencil } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { Sheet, Button, TextArea, IconBtn, toast, cx } from './ui.jsx';
import { tellApex, planItems } from '../lib/tell.js';
import { saveQuick } from './QuickAdd.jsx';
import { alreadyFiled, markFiled, parseSiri } from '../lib/siri.js';

const KIND = {
  mood: [Smile, '#FFD60A', 'Mood'],
  journal: [BookOpen, '#BF5AF2', 'Journal'],
  food: [Utensils, '#0A84FF', 'Food'],
  drink: [Wine, '#FF9F0A', 'Alcohol'],
  water: [GlassWater, '#64D2FF', 'Water'],
  stat: [Scale, '#30D158', 'Body'],
  workout: [Dumbbell, '#30D158', 'Train'],
  task: [ListTodo, '#FF9F0A', 'Agenda'],
  grocery: [ShoppingBasket, '#FF9F0A', 'Groceries'],
  habit: [CircleCheck, '#BF5AF2', 'Habit'],
  note: [NotebookPen, '#FFD60A', 'Note'],
};

const Recognition = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
export const canListen = !!Recognition;

// Open from anywhere: openTell({ text, listen, run }).
export const openTell = (detail = {}) => window.dispatchEvent(new CustomEvent('apex-tell', { detail }));

function useDictation(onText) {
  const rec = useRef(null);
  const [on, setOn] = useState(false);
  const [err, setErr] = useState('');
  const stop = () => {
    try {
      rec.current?.stop();
    } catch {
      /* ignore */
    }
  };
  const start = (base) => {
    if (!Recognition) return;
    setErr('');
    stop();
    const r = new Recognition();
    r.lang = navigator.language || 'en-US';
    r.continuous = true;
    r.interimResults = true;
    const prefix = base ? `${base.trimEnd()} ` : '';
    r.onresult = (e) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) text += e.results[i][0].transcript;
      onText(prefix + text.trimStart());
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setErr('iPhone blocked the microphone here. Tap the text box and use the mic on your keyboard instead.');
      else if (e.error !== 'aborted' && e.error !== 'no-speech') setErr('Listening stopped. Tap the mic to try again, or use the keyboard mic.');
    };
    r.onend = () => setOn(false);
    rec.current = r;
    try {
      r.start();
      setOn(true);
    } catch {
      setErr('Listening couldn’t start. Use the mic on your keyboard instead.');
    }
  };
  useEffect(() => stop, []);
  return { on, err, start, stop };
}

export function TellHost() {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [phase, setPhase] = useState('input'); // input | sorting | review
  const [items, setItems] = useState([]);
  const [reply, setReply] = useState('');
  const [err, setErr] = useState('');
  const abort = useRef(null);
  const siri = useRef(null); // what Siri captured, marked filed once saved
  const stateRef = useRef(state);
  stateRef.current = state;
  const textRef = useRef('');
  textRef.current = text;
  const mic = useDictation(setText);
  const hasKey = !!state.settings.apiKey;

  const sort = async (input = textRef.current) => {
    if (!input.trim()) return;
    mic.stop();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setErr('');
    setPhase('sorting');
    try {
      const r = await tellApex({ state: stateRef.current, text: input.trim(), signal: ctrl.signal });
      const list = planItems(stateRef.current, r, input.trim());
      setItems(list);
      setReply(r.reply || '');
      setPhase('review');
    } catch (e) {
      setPhase('input');
      if (e.kind !== 'aborted') setErr(e.message || 'That didn’t work. Try again.');
    }
  };

  useEffect(() => {
    const on = (e) => {
      const d = e.detail || {};
      siri.current = d.siri || null;
      setOpen(true);
      setText(d.text || '');
      setItems([]);
      setReply('');
      setErr('');
      setPhase('input');
      if (d.listen) mic.start(d.text || ''); // inside the tap, so iPhone allows the mic
      else if (d.run && d.text) setTimeout(() => sort(d.text), 0);
    };
    window.addEventListener('apex-tell', on);
    return () => window.removeEventListener('apex-tell', on);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const close = () => {
    mic.stop();
    abort.current?.abort();
    setOpen(false);
  };
  const addAll = () => {
    const keep = items;
    updateMasterState((d) => {
      for (const it of keep) it.apply(d);
    });
    if (siri.current) markFiled(siri.current);
    toast(keep.length === 1 ? `Added: ${keep[0].title}` : `Added ${keep.length} things`);
    setOpen(false);
  };
  const offline = () => {
    const line = text;
    let msg = '';
    updateMasterState((d) => {
      msg = saveQuick(d, line);
    });
    if (siri.current) markFiled(siri.current);
    toast(msg || 'Saved');
    setOpen(false);
  };

  const footer =
    phase === 'review' ? (
      <div className="space-y-2">
        <Button variant="vital" size="lg" full onClick={addAll} disabled={!items.length}>
          {items.length ? `Add ${items.length === 1 ? 'it' : `all ${items.length}`}` : 'Nothing left to add'}
        </Button>
        <Button full icon={Pencil} onClick={() => setPhase('input')}>
          Change what I said
        </Button>
      </div>
    ) : phase === 'input' && hasKey ? (
      <div className="space-y-1">
        <Button variant="primary" size="lg" full icon={Sparkles} onClick={() => sort()} disabled={!text.trim()}>
          Sort it for me
        </Button>
        {text.trim() && (
          <button type="button" onClick={offline} className="min-h-[44px] w-full text-foot font-semibold text-label2">
            Just save it as typed (quick add, no AI)
          </button>
        )}
      </div>
    ) : null;

  return (
    <Sheet open={open} onClose={close} title={phase === 'review' ? 'Here’s where it goes' : 'Tell APEX'} footer={footer}>
      {!hasKey ? (
        <div className="space-y-3">
          <div className="rounded-2xl bg-pill p-4 text-center">
            <KeyRound size={26} className="mx-auto text-label2" aria-hidden />
            <p className="mt-2 text-sub">Sorting what you say into mood, food, workouts and the rest uses your Anthropic API key.</p>
          </div>
          <Button variant="primary" full onClick={() => { close(); go('more', 'ai'); }}>
            Add your API key
          </Button>
          {text.trim() && (
            <Button full onClick={offline}>
              Save as a task or note instead
            </Button>
          )}
        </div>
      ) : phase === 'sorting' ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <LoaderCircle size={30} className="animate-spin text-signal" aria-hidden />
          <p className="text-sub text-label2">Sorting it into the right places…</p>
          <Button size="sm" onClick={() => abort.current?.abort()}>
            Stop
          </Button>
        </div>
      ) : phase === 'review' ? (
        <div className="space-y-3">
          {reply && <p className="px-1 text-sub text-label2">{reply}</p>}
          {items.length ? (
            <ul className="space-y-1.5">
              {items.map((it) => {
                const [I, color, label] = KIND[it.kind] || KIND.note;
                return (
                  <li key={it.id} className="flex items-start gap-3 rounded-2xl bg-pill py-2.5 pl-3.5 pr-1">
                    <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full" style={{ background: `${color}26`, color }}>
                      <I size={16} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1 pt-0.5">
                      <span className="block text-cap font-semibold" style={{ color }}>
                        {label}
                      </span>
                      <span className="block text-sub font-semibold">{it.title}</span>
                      {it.sub && <span className="block text-foot text-label2">{it.sub}</span>}
                    </span>
                    <IconBtn icon={X} label={`Don’t add ${it.title}`} filled={false} tone="text-label3" onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} />
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-2xl bg-pill p-4 text-center text-sub text-label2">Nothing to add. Change what you said and try again.</p>
          )}
          <p className="px-1 text-cap text-label3">Tap × on anything that’s wrong. Nothing is saved until you tap Add.</p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative">
            <TextArea value={text} onChange={(e) => setText(e.target.value)} rows={5} placeholder="“Feeling anxious today. Had 2 eggs and toast, did 3 sets of bench at 135, need to call the dentist tomorrow.”" aria-label="What do you want to log?" className="pb-14" />
            {canListen && (
              <button type="button" onClick={() => (mic.on ? mic.stop() : mic.start(text))} aria-label={mic.on ? 'Stop listening' : 'Talk instead of typing'} className="absolute bottom-2 right-2 grid h-11 w-11 place-items-center">
                <span className={cx('grid h-10 w-10 place-items-center rounded-full transition-colors', mic.on ? 'animate-pulse bg-flare text-white' : 'bg-signal text-white')}>
                  {mic.on ? <Square size={14} fill="currentColor" aria-hidden /> : <Mic size={19} aria-hidden />}
                </span>
              </button>
            )}
          </div>
          {mic.on && <p className="px-1 text-foot text-flare">Listening… tap the red button when you’re done.</p>}
          {(mic.err || !canListen) && <p className="px-1 text-foot text-label2">{mic.err || 'Tip: tap the box and use the mic on your keyboard to talk.'}</p>}
          {err && <p className="rounded-2xl bg-flare/10 p-3 text-foot text-[#FF7A70]">{err}</p>}
          <p className="px-1 text-cap text-label3">Say it however you like: how you feel, what you ate, your workout, things to do or buy. You’ll check everything before it saves. What you say is sent to Anthropic with your API key to be sorted, under a cent each time.</p>
        </div>
      )}
    </Sheet>
  );
}

// Home bar that picks up what "Hey Siri, Tell APEX" copied. It shows each time
// APEX comes back to the screen (Siri can't open the app itself).
export function SiriPastePill() {
  const { state } = useStore();
  const on = !!state.settings.siriShortcut;
  const [shownAt, setShownAt] = useState(() => Date.now());
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    if (!on) return undefined;
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        setShownAt(Date.now());
        setHidden(false);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [on]);
  if (!on || hidden || Date.now() - shownAt > 10 * 60 * 1000) return null;
  const paste = async () => {
    let text = '';
    try {
      text = await navigator.clipboard.readText();
    } catch {
      toast('iPhone blocked the paste. Tap Paste again and choose Allow Paste.');
      return;
    }
    const said = parseSiri(text);
    if (!said) {
      toast('Nothing from Siri yet. Say “Hey Siri, Tell APEX” first.');
      setHidden(true);
      return;
    }
    if (alreadyFiled(said)) {
      toast('That one is already filed.');
      setHidden(true);
      return;
    }
    setHidden(true);
    openTell({ text: said, run: true, siri: said });
  };
  return (
    <div className="flex items-center gap-1 rounded-full bg-[#BF5AF2]/15 pr-1">
      <button type="button" onClick={paste} className="flex min-h-[48px] flex-1 items-center gap-2.5 pl-4 text-left text-sub font-semibold text-[#D9A6FF] active:opacity-70">
        <Mic size={17} aria-hidden />
        <span className="flex-1">Said something to Siri? Paste it</span>
      </button>
      <IconBtn icon={X} label="Hide" filled={false} tone="text-label3" onClick={() => setHidden(true)} />
    </div>
  );
}
