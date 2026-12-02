import React, { useState } from 'react';
import { Hourglass, Play, Square, Trash2 } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { useNow } from '../../state/ui.jsx';
import { Card, CardHeader, Button, DateInput, IconBtn, Ring, Segmented, Field, toast } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { fmtClock, fmtDay, dateKey } from '../../lib/util.js';

const localValue = (iso) => {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

export function FastingCard() {
  const { state, updateMasterState } = useStore();
  const f = state.fasting;
  const now = useNow(!!f.active, 1000);
  const [fix, setFix] = useState(false);
  const hours = f.active ? (now - new Date(f.active).getTime()) / 36e5 : 0;
  const left = f.goalHours - hours;
  const start = () =>
    updateMasterState((d) => {
      d.fasting.active = new Date().toISOString();
    });
  const stop = () => {
    updateMasterState((d) => {
      if (!d.fasting.active) return;
      const h = (Date.now() - new Date(d.fasting.active).getTime()) / 36e5;
      if (h >= 0.25) d.fasting.log = [{ id: String(Date.now()), start: d.fasting.active, end: new Date().toISOString(), goal: d.fasting.goalHours }, ...d.fasting.log].slice(0, 400);
      d.fasting.active = null;
    });
    setFix(false);
    toast(hours >= 0.25 ? `Fast ended after ${hours.toFixed(1)} hours` : 'Fast cancelled');
  };
  return (
    <Card>
      <CardHeader icon={Hourglass} tone="text-[#64D2FF]" title="Fasting" sub={f.active ? (left > 0 ? `${left.toFixed(1)} hours to go` : 'Goal reached') : 'Start after your last meal'} />
      {f.active ? (
        <div className="flex items-center gap-4">
          <Ring value={hours / f.goalHours} size={112} stroke={11} color={left > 0 ? '#64D2FF' : '#30D158'} label="Fast progress">
            <span className="font-round text-[20px] font-bold tabular-nums">{fmtClock(hours * 3600)}</span>
          </Ring>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-foot text-label2">Started {new Date(f.active).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</p>
            <Button full icon={Square} onClick={stop}>
              End fast
            </Button>
            <Button size="sm" full onClick={() => setFix((x) => !x)}>
              Change start time
            </Button>
          </div>
        </div>
      ) : (
        <>
          <Segmented
            label="Fasting hours"
            value={String(f.goalHours)}
            onChange={(v) =>
              updateMasterState((d) => {
                d.fasting.goalHours = Number(v);
              })
            }
            options={['12', '14', '16', '18', '20'].map((v) => ({ value: v, label: `${v}h` }))}
          />
          <Button variant="primary" full icon={Play} className="mt-2" onClick={start}>
            Start fasting
          </Button>
        </>
      )}
      {fix && f.active && (
        <Field label="Started at" className="mt-3">
          <DateInput
            type="datetime-local"
            value={localValue(f.active)}
            max={localValue(new Date().toISOString())}
            onChange={(v) => {
              const t = v ? new Date(v) : null;
              if (t && !Number.isNaN(t.getTime()) && t.getTime() <= Date.now())
                updateMasterState((d) => {
                  d.fasting.active = t.toISOString();
                });
            }}
          />
        </Field>
      )}
      {f.log.length > 0 && (
        <ul className="mt-3 space-y-1">
          {f.log.slice(0, 5).map((x) => {
            const h = (new Date(x.end) - new Date(x.start)) / 36e5;
            return (
              <SwipeRow key={x.id} title={'Fast'} innerClassName="flex items-center rounded-2xl bg-pill pl-3.5 text-foot" onDelete={() => withUndo(updateMasterState, 'Fast deleted', (d) => { d.fasting.log = d.fasting.log.filter((y) => y.id !== x.id); })}>
                <span className="flex-1 text-label2">{fmtDay(dateKey(new Date(x.end)), { short: true })}</span>
                <span className={`font-round font-semibold tabular-nums ${h >= x.goal ? 'text-vital' : ''}`}>{h.toFixed(1)} h</span>
                <IconBtn
                  icon={Trash2}
                  label="Delete this fast"
                  size={15}
                  filled={false}
                  tone="text-label3"
                  onClick={() =>
                    withUndo(updateMasterState, 'Fast deleted', (d) => {
                      d.fasting.log = d.fasting.log.filter((y) => y.id !== x.id);
                    })
                  }
                />
              </SwipeRow>
            );
          })}
        </ul>
      )}
      <p className="mt-2 px-1 text-cap text-label3">Fasting isn&rsquo;t right for everyone. Check with a doctor if you&rsquo;re pregnant, under 18, have diabetes or a history of eating disorders.</p>
    </Card>
  );
}
