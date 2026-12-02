// Reading the caption of a social post (Instagram, TikTok, YouTube, Facebook)
// so a recipe link can be imported. Browsers can't open these sites directly
// (they block other websites), and Claude's web fetch is often turned away
// too, so APEX tries, in order:
//   1. TikTok and YouTube: their public oEmbed endpoints, which allow it.
//   2. Instagram and Facebook: the user's own Google Apps Script (the same one
//      Calendar uses, version 2 or later), which reads the post's public embed
//      page from Google's side. See GOOGLE_SCRIPT in lib/calendar.js.
// Nothing here throws: it returns what it found plus hints for the UI.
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
