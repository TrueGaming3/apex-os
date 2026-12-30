// Reading the caption of a social post (Instagram, TikTok, YouTube, Facebook)
// so a recipe link can be imported. Browsers can't open these sites directly
// (they block other websites), and Claude's web fetch is often turned away
// too, so APEX tries, in order:
//   1. TikTok and YouTube: their public oEmbed endpoints, which allow it.
//   2. Instagram and Facebook: the user's own Google Apps Script (the same one
//      Calendar uses, version 2 or later), which reads the post's public embed
//      page from Google's side. See GOOGLE_SCRIPT in lib/calendar.js.
// Nothing here throws: it returns what it found plus hints for the UI.
import { fetchWithTimeout } from './net.js';
import { checkGoogleUrl } from './calendar.js';

export function socialSite(url = '') {
  let h = '';
  try {
    h = new URL(url).hostname.replace(/^www\.|^m\./, '');
  } catch {
    return null;
  }
  if (/(^|\.)instagram\.com$/.test(h)) return 'instagram';
  if (/(^|\.)tiktok\.com$/.test(h)) return 'tiktok';
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'youtube';
  if (/(^|\.)(facebook\.com|fb\.watch)$/.test(h)) return 'facebook';
  return null;
}

export const SITE_NAME = { instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', facebook: 'Facebook' };

async function getJSON(url, signal, ms = 15000) {
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  signal?.addEventListener('abort', stop);
  const t = setTimeout(stop, ms);
  try {
    const res = await fetch(url, { credentials: 'omit', cache: 'no-store', signal: ctrl.signal });
    if (!res.ok) return null;
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      return null;
    }
  } catch {
    return null;
  } finally {
    clearTimeout(t);
    signal?.removeEventListener('abort', stop);
  }
}

// { site, caption, author, title, via, needsScript, needsUpdate }
export async function readPost(url, { googleUrl = '', signal } = {}) {
  const site = socialSite(url);
  const out = { site, caption: '', author: '', title: '', via: '', needsScript: false, needsUpdate: false };
  if (!site) return out;
  if (site === 'tiktok') {
    const j = await getJSON(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, signal);
    if (j?.title) Object.assign(out, { caption: String(j.title), author: String(j.author_name || ''), via: 'oembed' });
  }
  if (site === 'youtube') {
    const j = await getJSON(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(url)}`, signal);
    if (j?.title) Object.assign(out, { title: String(j.title), author: String(j.author_name || ''), via: 'oembed' });
  }
  // The Google script can read Instagram and Facebook, and fills in a TikTok
  // or YouTube description when it's there.
  if (!out.caption || site === 'youtube') {
    if (!googleUrl || checkGoogleUrl(googleUrl)) {
      out.needsScript = site === 'instagram' || site === 'facebook';
      return out;
    }
    try {
      const u = new URL(googleUrl.trim());
      u.searchParams.set('post', url);
      const j = await getJSON(u.toString(), signal, 25000);
      if (j && Number(j.apex) >= 2 && 'caption' in j) {
        if (String(j.caption || '').trim().length > out.caption.length) Object.assign(out, { caption: String(j.caption).trim(), via: 'script' });
        out.author = out.author || String(j.author || '');
        out.title = out.title || String(j.title || '');
      } else if (j && Array.isArray(j.events)) {
        // An older script answered with calendar events: it can't read posts yet.
        out.needsUpdate = site === 'instagram' || site === 'facebook';
      }
    } catch {
      /* keep what we have */
    }
  }
  return out;
}

// The caption as material for Claude.
export function postMaterial(post, url) {
  return [
    `Link: ${url}`,
    post.author && `Creator: ${post.author}`,
    post.title && `Title: ${post.title}`,
    post.caption && `Caption:\n${post.caption}`,
  ]
    .filter(Boolean)
    .join('\n');
}

// ---------- watching the video (Gemini, through the Google script v4) ----------

// Checks a Gemini key by listing models (only the key is sent).
export async function testGemini(key) {
  let res;
  try {
    res = await fetchWithTimeout('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1', { headers: { 'x-goog-api-key': key.trim() }, credentials: 'omit', cache: 'no-store' });
  } catch {
    throw new Error('No connection. Check your internet and try again.');
  }
  if (res.status === 400 || res.status === 403) throw new Error('Google says that key isn’t valid. Copy it again from aistudio.google.com/apikey.');
  if (res.status === 429) throw new Error('Gemini is busy. Try again in a minute.');
  if (!res.ok) throw new Error('Google is busy right now. Try again in a moment.');
  return true;
}

// A Google AI Studio key. Older ones start with "AIza"; Google has used other
// formats too, so any long key without spaces is accepted.
export const isGeminiKey = (k = '') => /^[\w.-]{20,200}$/.test(String(k).trim());

// What went wrong, in plain words, by the script's error code.
export const WATCH_ERRORS = {
  nokey: 'Add your free Gemini key in Settings › AI so APEX can watch videos.',
  badkey: 'Google says your Gemini key isn’t valid. Check it in Settings › AI.',
  busy: 'Gemini is busy right now (free keys allow a few videos a minute). Try again in a minute.',
  novideo: 'didn’t let Google’s servers open the video.',
  toolarge: 'That video is too long to send. Try a shorter clip of the recipe.',
  upload: 'The video couldn’t be sent to Gemini. Try again.',
  gemini: 'Gemini couldn’t watch that video. Try again.',
  update: 'Update your Google script in Settings › Calendar so APEX can watch videos.',
  offline: 'Your Google script didn’t answer. Check your connection and try again.',
};

// Sends the link to your Google script, which downloads the video and asks
// Gemini to watch and listen to it. Resolves to { transcript, caption, author,
// error } and never throws (except when you tap Stop).
export async function watchPost(url, { googleUrl = '', geminiKey = '', signal } = {}) {
  if (!isGeminiKey(geminiKey)) return { error: 'nokey' };
  if (!googleUrl || checkGoogleUrl(googleUrl)) return { error: 'noscript' };
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  signal?.addEventListener('abort', stop);
  const t = setTimeout(stop, 180000);
  try {
    // A plain-text body keeps this a "simple" request, which Apps Script accepts.
    const res = await fetch(googleUrl.trim(), { method: 'POST', body: JSON.stringify({ watch: url, gk: geminiKey.trim() }), credentials: 'omit', cache: 'no-store', signal: ctrl.signal });
    const text = await res.text();
    let j = null;
    try {
      j = JSON.parse(text);
    } catch {
      // An older script has no doPost and answers with an error page.
      return { error: /doPost|Script function not found/i.test(text) ? 'update' : 'offline' };
    }
    if (!j || Number(j.apex) < 4) return { error: 'update' };
    return { transcript: String(j.transcript || ''), caption: String(j.caption || ''), author: String(j.author || ''), error: j.error || (j.transcript ? '' : 'gemini'), detail: String(j.detail || '').slice(0, 200), version: Number(j.apex) || 4 };
  } catch (e) {
    if (signal?.aborted) throw Object.assign(new Error('Stopped'), { kind: 'aborted' });
    return { error: 'offline' };
  } finally {
    clearTimeout(t);
    signal?.removeEventListener('abort', stop);
  }
}

// Does this text look like it has a recipe in it (amounts like "2 tbsp")?
export const looksLikeRecipe = (s = '') => (s.match(/\d\s*(cups?|tbsp|tsp|tablespoons?|teaspoons?|oz|ounces?|lbs?|pounds?|g\b|grams?|ml|cloves?|cans?)\b/gi) || []).length >= 3;
