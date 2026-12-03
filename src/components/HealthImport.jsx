// "Import workouts from the Health app": the free way to get every Apple Watch
// run, walk and ride with heart rate and route. Logic in lib/healthExport.js.
import React, { useRef, useState } from 'react';
import { FileArchive } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Card, CardHeader, Button, ProgressBar, toast } from './ui.jsx';
import { Steps } from './Calendar.jsx';
import { T } from '../tabs/insights/Settings.jsx';
import { readHealthExport } from '../lib/healthExport.js';
import { importDetailed } from '../lib/strava.js';
import { relDay, dateKey } from '../lib/util.js';

export function useHealthImport() {
  const { state, updateMasterState } = useStore();
  const input = useRef(null);
  const [progress, setProgress] = useState(null);
  const pick = () => input.current?.click();
  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setProgress(0);
    try {
      const list = await readHealthExport(file, { onProgress: setProgress });
      // Count on a copy first; the real change is applied by React afterwards.
      const preview = importDetailed(structuredClone({ workouts: state.workouts, customExercises: state.customExercises, settings: state.settings }), list, { source: 'health', idField: 'hkId' });
      updateMasterState((d) => {
        importDetailed(d, list, { source: 'health', idField: 'hkId' });
        d.healthImport = { lastAt: new Date().toISOString(), found: list.length, newest: list.length ? list[list.length - 1].startedAt : null };
      });
      const { added, linked } = preview;
      if (!list.length) toast('No runs, walks or rides in that export.');
      else if (!added && !linked) toast(`All ${list.length} workouts were already in APEX. You’re up to date.`);
      else toast(`🏃 Added ${added} workout${added === 1 ? '' : 's'}${linked ? ` and added heart rate and maps to ${linked} you’d logged` : ''}.`, { duration: 6000 });
    } catch (err) {
      toast(err?.message || 'Couldn’t read that file. Export it again from the Health app.');
    } finally {
      setProgress(null);
    }
  };
  const fileInput = <input ref={input} type="file" accept=".zip,application/zip" className="hidden" onChange={onFile} aria-hidden tabIndex={-1} />;
  return { pick, progress, fileInput, last: state.healthImport || null };
}

export function HealthImportCard() {
  const { pick, progress, fileInput, last } = useHealthImport();
  const [steps, setSteps] = useState(!last);
  return (
    <Card>
      <CardHeader icon={FileArchive} tone="text-vital" title="Watch workouts with full detail" sub="Free. Every run, walk and ride with heart rate and route" />
      <p className="text-foot text-label2">
        The Health app can export everything it has. APEX reads only the workouts from that file: distance, time, pace, heart rate, calories, climb and the route map (last 90 days). Runs you already logged get matched, not doubled. Do it whenever you want to catch up, like once a week.
      </p>
      {last?.lastAt && (
        <p className="mt-2 text-cap text-label3">
          Last import {relDay(dateKey(new Date(last.lastAt)))}
          {last.newest ? `, newest workout ${relDay(dateKey(new Date(last.newest)))}` : ''}.
        </p>
      )}
      {steps && (
        <div className="mt-3">
          <Steps
            items={[
              { text: <>Open the <T>Health</T> app and tap your picture in the top right.</> },
              { text: <>Scroll to the bottom and tap <T>Export All Health Data</T>, then <T>Export</T>. It can take a minute or two.</> },
              { text: <>When the share sheet opens, tap <T>Save to Files</T> and save it <T>On My iPhone</T>.</> },
              { text: <>Come back here, tap <T>Choose export.zip</T> and pick it. A big file takes a minute to read. Keep APEX open.</> },
            ]}
          />
        </div>
      )}
      {progress != null ? (
        <div className="mt-3">
          <ProgressBar value={Math.round(progress * 100)} max={100} color="#30D158" height={8} label="Reading the export" />
          <p className="mt-1.5 text-center text-cap text-label2">Reading your workouts… {Math.round(progress * 100)}%</p>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="vital" className="flex-1" onClick={pick}>
            Choose export.zip
          </Button>
          <Button variant="ghost" onClick={() => setSteps((x) => !x)}>
            {steps ? 'Hide steps' : 'How'}
          </Button>
        </div>
      )}
      {fileInput}
    </Card>
  );
}
