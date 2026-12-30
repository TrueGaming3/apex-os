// Calendar import: Google Calendar (automatic) and iPhone Calendar (one Paste tap).
//
// Google: a tiny Google Apps Script that J deploys once from their own Google
// account reads every calendar and returns JSON. Apps Script web apps allow
// cross-origin GET requests, so APEX can fetch it straight from the phone with
// no server. Google's own .ics links don't allow that, so they can't be used.
//
// iPhone Calendar: websites can't read it, so the "APEX Calendar Sync" shortcut
// copies the next two weeks to the clipboard and APEX pastes it, like Health.
//
// Imported events are a mirror: each sync replaces that source's events.
// Duplicates are worked out when the screen draws (never stored), so adding a
// birthday or a task later hides the matching event right away, and nothing
// is ever deleted to remove a duplicate.
import { addDays, dateKey, daysBetween, todayKey } from './util.js';
import { nextYearly, upkeepStatus } from './life.js';
import { importBirthdays } from './birthdays.js';

export const CAL_SHORTCUT_NAME = 'APEX Calendar Sync';
export const CAL_PREFIX = 'APEX-CAL:';
export const SYNC_EVERY_MIN = 15;
const KEEP_BEFORE = 1; // days of past events kept
const KEEP_AFTER = 45; // days ahead kept
const MAX_EVENTS = 600;

export const SOURCES = { google: 'Google', apple: 'iPhone', demo: 'Sample' };

// What J pastes into script.google.com. Read-only: it never changes a calendar.
export const GOOGLE_SCRIPT_VERSION = 7;
export const GOOGLE_SCRIPT = String.raw`// APEX OS helper, version 7. Read-only: it never changes your calendars or Strava.
// 1. Calendar feed for APEX's Home screen and Agenda, plus everyone's birthday
//    for the next 12 months so APEX can fill in People › Birthdays.
// 2. Reads the public caption of an Instagram, TikTok, YouTube or Facebook post
//    so APEX can import a recipe from a link (those sites block apps from doing it).
// 3. Strava: your runs and rides with pace, heart rate and map. Your Strava keys
//    stay in this script's own storage in your Google account.
// 4. Watches a recipe video (Instagram, YouTube, Facebook, TikTok) with Google's
//    free Gemini AI, using the Gemini key you added in APEX, so recipes that are
//    only shown or said in the video can be imported. The video is deleted from
//    Gemini right after.
function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.code && p.scope) return stravaConnected(p);
  if (p.strava) return json(strava(p));
  if (e && e.parameter && e.parameter.post) return json(readPost(String(e.parameter.post)));
  if (p.birthdays) return json(birthdays());
  var days = Math.min(60, Number((e && e.parameter && e.parameter.days) || 30));
  // A copy from the last 5 minutes comes back right away (a quick retry after a slow run).
  var cache = CacheService.getScriptCache();
  var key = 'apex-cal-' + days;
  var hit = cache.get(key);
  if (hit) return ContentService.createTextOutput(hit).setMimeType(ContentService.MimeType.JSON);
  var start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 1);
  var end = new Date(start.getTime() + (days + 1) * 864e5);
  var tz = Session.getScriptTimeZone();
  var out = [];
  CalendarApp.getAllCalendars().forEach(function (cal) {
    if (cal.isHidden()) return;
    cal.getEvents(start, end).forEach(function (ev) {
      var all = ev.isAllDayEvent();
      out.push({
        type: kind(ev),
        id: ev.getId(),
        cal: cal.getName(),
        title: ev.getTitle(),
        allDay: all,
        start: all ? Utilities.formatDate(ev.getAllDayStartDate(), tz, 'yyyy-MM-dd') : ev.getStartTime().toISOString(),
        end: all ? Utilities.formatDate(ev.getAllDayEndDate(), tz, 'yyyy-MM-dd') : ev.getEndTime().toISOString(),
        where: ev.getLocation() || ''
      });
    });
  });
  var text = JSON.stringify({ apex: 7, tz: tz, events: out.slice(0, 800) });
  if (text.length < 100000) cache.put(key, text, 300);
  return ContentService.createTextOutput(text).setMimeType(ContentService.MimeType.JSON);
}

function kind(ev) {
  try { return ev.getEventType ? String(ev.getEventType()) : ''; } catch (err) { return ''; }
}

// Birthdays for the next 12 months: whole "Birthdays" calendars, Google's
// contact birthdays, and all-day events with "birthday" in the name.
function birthdays() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('apex-bdays');
  if (hit) return JSON.parse(hit);
  var start = new Date();
  start.setHours(0, 0, 0, 0);
  var end = new Date(start.getTime() + 367 * 864e5);
  var tz = Session.getScriptTimeZone();
  var re = /birthday|bday|b-day|cumplea|cumple|geburtstag|anniversaire/i;
  var out = [];
  CalendarApp.getAllCalendars().forEach(function (cal) {
    if (cal.isHidden()) return;
    var whole = re.test(cal.getName());
    cal.getEvents(start, end).forEach(function (ev) {
      if (!ev.isAllDayEvent()) return;
      var t = kind(ev);
      if (!whole && t !== 'BIRTHDAY' && !re.test(ev.getTitle())) return;
      out.push({ id: ev.getId(), cal: cal.getName(), title: ev.getTitle(), allDay: true, type: t, start: Utilities.formatDate(ev.getAllDayStartDate(), tz, 'yyyy-MM-dd'), end: Utilities.formatDate(ev.getAllDayEndDate(), tz, 'yyyy-MM-dd') });
    });
  });
  var res = { apex: 7, events: out.slice(0, 1500) };
  var text = JSON.stringify(res);
  if (text.length < 100000) cache.put('apex-bdays', text, 3600);
  return res;
}

function doPost(e) {
  var body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (x) {}
  if (body.watch) return json(watchVideo(String(body.watch), String(body.gk || '')));
  return json({ apex: 7, error: 'unknown' });
}

function json(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Only these sites, so the script can't be used to open anything else.
var POST_SITES = /^https:\/\/(www\.|m\.)?(instagram\.com|tiktok\.com|vm\.tiktok\.com|youtube\.com|youtu\.be|facebook\.com|fb\.watch)\//i;
var PHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
var DESKTOP = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

function readPost(url) {
  var out = { apex: 4, caption: '', author: '', title: '' };
  if (!POST_SITES.test(url)) return out;
  try {
    var ig = url.match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]+)/i);
    if (ig) {
      var html = get('https://www.instagram.com/p/' + ig[1] + '/embed/captioned/');
      var cap = html.match(/class="Caption"[^>]*>([\s\S]*?)<div class="CaptionComments"/);
      if (cap) {
        var user = cap[1].match(/class="CaptionUsername"[^>]*>([^<]*)</);
        out.author = user ? clean(user[1]) : '';
        out.caption = clean(cap[1].replace(/<a[^>]*class="CaptionUsername"[^>]*>[^<]*<\/a>/, ''));
      }
      if (!out.caption) {
        var j = html.match(/"edge_media_to_caption":\{"edges":\[\{"node":\{"text":"((?:[^"\\]|\\.)*)"/) || html.match(/\\"text\\":\\"((?:[^"\\]|\\\\.)*)\\"/);
        if (j) out.caption = clean(JSON.parse('"' + j[1].replace(/\\\\/g, '\\') + '"'));
      }
    }
    if (!out.caption) {
      var page = get(url);
      out.caption = meta(page, 'og:description') || meta(page, 'description');
      out.title = meta(page, 'og:title');
    }
  } catch (err) {
    out.error = String(err).slice(0, 200);
  }
  return out;
}

function get(url) {
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': PHONE, 'Accept-Language': 'en-US,en' } });
  return res.getResponseCode() < 400 ? res.getContentText() : '';
}

function meta(html, name) {
  var m = html.match(new RegExp('<meta[^>]+(?:property|name)="' + name + '"[^>]+content="([^"]*)"', 'i')) || html.match(new RegExp('<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="' + name + '"', 'i'));
  return m ? clean(m[1]) : '';
}

function clean(s) {
  return String(s)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, function (_, n) { return String.fromCodePoint(Number(n)); })
    .replace(/&#x([0-9a-f]+);/gi, function (_, n) { return String.fromCodePoint(parseInt(n, 16)); })
    .replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    .slice(0, 8000);
}

// ---------- watching a recipe video (Gemini) ----------
var GEMINI = 'https://generativelanguage.googleapis.com';
// Video files only come from these sites' own video servers.
var VIDEO_HOSTS = /^https:\/\/[\w.-]*(cdninstagram\.com|fbcdn\.net|tiktokcdn[\w-]*\.com|tiktokv\.com|tiktok\.com|akamaized\.net|byteoversea\.com|ibyteimg\.com)\//i;
var WATCH_PROMPT = 'This is a cooking video from social media. Watch it and listen to it, and write down the full recipe as plain text. ' +
  'Include: the dish name; servings if shown or said; every ingredient with the amount shown on screen or said out loud (write "amount not given" when there is none); ' +
  'every step in order with times, temperatures, heat levels and what done looks like; and any tips. Use what is said, what is shown as text on screen and what you can see. ' +
  'Do not invent amounts. If this is not a recipe, reply only: NOT A RECIPE';

function watchVideo(url, key) {
  var out = { apex: 7, transcript: '', caption: '', author: '' };
  if (!POST_SITES.test(url)) { out.error = 'unsupported'; return out; }
  if (!/^[\w.-]{20,200}$/.test(key)) { out.error = 'nokey'; return out; }
  var file = null;
  try {
    var part;
    if (/youtube\.com|youtu\.be/i.test(url)) {
      // Gemini can watch YouTube links itself.
      part = { file_data: { file_uri: url } };
    } else {
      var v = findVideo(url, out);
      if (!v) { out.error = 'novideo'; return out; }
      var res = UrlFetchApp.fetch(v, { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': PHONE, Referer: 'https://www.instagram.com/' } });
      if (res.getResponseCode() >= 400) { out.error = 'novideo'; out.detail = 'video download ' + res.getResponseCode(); return out; }
      var bytes = res.getBlob().getBytes();
      if (bytes.length < 1000) { out.error = 'novideo'; out.detail = 'video download empty'; return out; }
      if (bytes.length > 45000000) { out.error = 'toolarge'; return out; }
      file = upload(bytes, key, out);
      if (!file) { out.error = out.error || 'upload'; return out; }
      part = { file_data: { mime_type: 'video/mp4', file_uri: file.uri } };
    }
    out.transcript = askGemini(part, key, out);
  } catch (err) {
    out.error = out.error || String(err).slice(0, 200);
  }
  if (file) {
    try { UrlFetchApp.fetch(GEMINI + '/v1beta/' + file.name, { method: 'delete', muteHttpExceptions: true, headers: { 'x-goog-api-key': key } }); } catch (x) {}
  }
  return out;
}

function unescapeUrl(u) {
  for (var i = 0; i < 3; i++) u = u.replace(/\\u0026/g, '&').replace(/\\\//g, '/').replace(/\\\\/g, '\\').replace(/&amp;/g, '&');
  return u.replace(/\\/g, '');
}

// The post's video file, plus its caption while we're there. Each try is
// noted in out.detail so APEX can say which step Instagram blocked.
function findVideo(url, out) {
  var pages = [], tried = [];
  var ig = url.match(/instagram\.com\/(?:[\w.]+\/)?(?:p|reel|reels|tv)\/([\w-]+)/i);
  if (ig) {
    var post = readPost(url);
    out.caption = post.caption;
    out.author = post.author;
    pages.push('https://www.instagram.com/p/' + ig[1] + '/embed/captioned/', 'https://www.instagram.com/p/' + ig[1] + '/embed/', 'https://www.instagram.com/reel/' + ig[1] + '/');
  } else {
    var p0 = readPost(url);
    out.caption = p0.caption;
    pages.push(url);
  }
  var pats = [/video_url\\*"\s*:\s*\\*"([^"]+?)\\*"/, /<video[^>]+src="([^"]+)"/i, /property="og:video(?::secure_url)?"[^>]+content="([^"]+)"/i, /content="([^"]+)"[^>]+property="og:video/i, /playAddr\\*"\s*:\s*\\*"([^"]+?)\\*"/, /"playable_url(?:_quality_hd)?"\s*:\s*"([^"]+?)"/];
  for (var i = 0; i < pages.length; i++) {
    var res = UrlFetchApp.fetch(pages[i], { muteHttpExceptions: true, followRedirects: true, headers: { 'User-Agent': PHONE, 'Accept-Language': 'en-US,en' } });
    var code = res.getResponseCode();
    var html = code < 400 ? res.getContentText() : '';
    tried.push((i === 0 ? 'embed' : 'page' + i) + ' ' + code);
    if (!html) continue;
    for (var j = 0; j < pats.length; j++) {
      var m = html.match(pats[j]);
      if (m) {
        var v = unescapeUrl(m[1]);
        if (VIDEO_HOSTS.test(v)) return v;
      }
    }
  }
  if (ig) {
    var g = igGraphql(ig[1], out, tried);
    if (g) return g;
  }
  out.detail = tried.join(', ');
  return '';
}

// Instagram's own website asks for a post this way. It often still answers
// when the embed page leaves the video out (it does for many reels now).
function igGraphql(code, out, tried) {
  try {
    var res = UrlFetchApp.fetch('https://www.instagram.com/graphql/query', {
      method: 'post', muteHttpExceptions: true, followRedirects: true,
      contentType: 'application/x-www-form-urlencoded',
      payload: 'variables=' + encodeURIComponent(JSON.stringify({ shortcode: code, fetch_tagged_user_count: null, hoisted_comment_id: null, hoisted_reply_id: null })) + '&doc_id=8845758582119845',
      headers: { 'User-Agent': DESKTOP, 'X-IG-App-ID': '936619743392459', 'X-ASBD-ID': '129477', 'X-Requested-With': 'XMLHttpRequest', 'Accept-Language': 'en-US,en', Referer: 'https://www.instagram.com/reel/' + code + '/' }
    });
    var status = res.getResponseCode();
    var media = null;
    if (status < 400) {
      try { var d = JSON.parse(res.getContentText()).data; media = d && (d.xdt_shortcode_media || d.shortcode_media); } catch (x) {}
    }
    tried.push('graphql ' + status + (status < 400 && !media ? ' empty' : ''));
    if (!media) return '';
    if (!out.caption) {
      var e = media.edge_media_to_caption && media.edge_media_to_caption.edges;
      out.caption = e && e[0] && e[0].node ? clean(e[0].node.text || '') : '';
    }
    if (!out.author && media.owner) out.author = String(media.owner.username || '');
    var v = String(media.video_url || '');
    if (!v) tried.push('graphql no video');
    return VIDEO_HOSTS.test(v) ? v : '';
  } catch (err) {
    tried.push('graphql error');
    return '';
  }
}

function upload(bytes, key, out) {
  var start = UrlFetchApp.fetch(GEMINI + '/upload/v1beta/files', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ file: { display_name: 'apex-recipe-video' } }),
    headers: { 'x-goog-api-key': key, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start', 'X-Goog-Upload-Header-Content-Length': String(bytes.length), 'X-Goog-Upload-Header-Content-Type': 'video/mp4' }
  });
  if (geminiError(start, out)) return null;
  var h = start.getAllHeaders(), up = '';
  for (var k in h) if (k.toLowerCase() === 'x-goog-upload-url') up = h[k];
  if (!up) return null;
  var done = UrlFetchApp.fetch(up, { method: 'post', contentType: 'video/mp4', payload: bytes, muteHttpExceptions: true, headers: { 'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize' } });
  if (geminiError(done, out)) return null;
  var f = JSON.parse(done.getContentText()).file;
  for (var i = 0; i < 45 && f && f.state === 'PROCESSING'; i++) {
    Utilities.sleep(2000);
    f = JSON.parse(UrlFetchApp.fetch(GEMINI + '/v1beta/' + f.name, { muteHttpExceptions: true, headers: { 'x-goog-api-key': key } }).getContentText());
  }
  return f && f.state === 'ACTIVE' ? f : null;
}

function geminiError(res, out) {
  var c = res.getResponseCode();
  if (c < 400) return false;
  var t = res.getContentText();
  out.error = c === 429 || c >= 500 ? 'busy' : /API_KEY_INVALID|API key not valid|PERMISSION_DENIED/i.test(t) ? 'badkey' : 'gemini';
  out.detail = t.slice(0, 300);
  return true;
}

function askGemini(part, key, out) {
  var prompt = WATCH_PROMPT + (out.caption ? '\n\nThe post caption, for context:\n' + out.caption : '');
  // When one model is busy or retired, the next one is tried.
  var models = ['gemini-flash-latest', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
  for (var i = 0; i < models.length; i++) {
    var res = UrlFetchApp.fetch(GEMINI + '/v1beta/models/' + models[i] + ':generateContent', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': key },
      payload: JSON.stringify({ contents: [{ parts: [part, { text: prompt }] }] })
    });
    var code = res.getResponseCode();
    if (i < models.length - 1 && (code === 404 || code === 429 || code >= 500)) continue;
    if (geminiError(res, out)) return '';
    var j = JSON.parse(res.getContentText());
    var parts = (j.candidates && j.candidates[0] && j.candidates[0].content && j.candidates[0].content.parts) || [];
    return parts.map(function (p) { return p.text || ''; }).join('\n').trim().slice(0, 12000);
  }
  out.error = 'gemini';
  return '';
}

// ---------- Strava ----------
var STRAVA = 'https://www.strava.com';

function strava(p) {
  var props = PropertiesService.getScriptProperties();
  try {
    if (p.strava === 'setup') {
      var id = String(p.id || '').replace(/\D/g, '');
      var secret = String(p.secret || '').trim();
      if (!id || !/^[0-9a-f]{20,64}$/i.test(secret)) return { apex: 4, strava: stravaStatus(props), error: 'That Client ID or Client Secret doesn’t look right.' };
      // Once connected, the keys can only be changed by someone who knows the old secret.
      if (props.getProperty('STRAVA_REFRESH') && props.getProperty('STRAVA_SECRET') !== secret) return { apex: 4, strava: stravaStatus(props), error: 'Disconnect Strava first, then save new keys.' };
      props.setProperties({ STRAVA_ID: id, STRAVA_SECRET: secret });
      return { apex: 4, strava: stravaStatus(props) };
    }
    if (p.strava === 'disconnect') {
      var tok = props.getProperty('STRAVA_ACCESS');
      if (tok) UrlFetchApp.fetch(STRAVA + '/oauth/deauthorize', { method: 'post', payload: { access_token: tok }, muteHttpExceptions: true });
      ['STRAVA_ACCESS', 'STRAVA_REFRESH', 'STRAVA_EXP', 'STRAVA_ATHLETE'].forEach(function (k) { props.deleteProperty(k); });
      return { apex: 4, strava: stravaStatus(props) };
    }
    if (p.strava === 'activities') {
      var access = stravaToken(props);
      if (!access) return { apex: 4, strava: stravaStatus(props), activities: [], error: 'Strava isn’t connected.' };
      var after = Math.max(0, Number(p.after) || 0);
      var res = UrlFetchApp.fetch(STRAVA + '/api/v3/athlete/activities?per_page=60&after=' + after, { headers: { Authorization: 'Bearer ' + access }, muteHttpExceptions: true });
      var code = res.getResponseCode();
      if (code === 401) {
        props.deleteProperty('STRAVA_ACCESS');
        props.deleteProperty('STRAVA_REFRESH');
        return { apex: 4, strava: stravaStatus(props), activities: [], error: 'Strava asked to connect again.' };
      }
      if (code === 429) return { apex: 4, strava: stravaStatus(props), activities: [], error: 'Strava is busy. APEX will try again soon.' };
      if (code >= 400) return { apex: 4, strava: stravaStatus(props), activities: [], error: 'Strava said ' + code + '.' };
      var list = JSON.parse(res.getContentText()).map(function (a) {
        return {
          id: String(a.id), name: a.name, type: a.sport_type || a.type, start: a.start_date, moving: a.moving_time, elapsed: a.elapsed_time,
          meters: a.distance, climb: a.total_elevation_gain, hr: a.average_heartrate || null, maxHr: a.max_heartrate || null,
          speed: a.average_speed, kj: a.kilojoules || null, trainer: !!a.trainer, map: (a.map && a.map.summary_polyline) || ''
        };
      });
      return { apex: 4, strava: stravaStatus(props), activities: list };
    }
    return { apex: 4, strava: stravaStatus(props) };
  } catch (err) {
    return { apex: 4, strava: stravaStatus(props), activities: [], error: String(err).slice(0, 200) };
  }
}

function stravaStatus(props) {
  return { app: !!props.getProperty('STRAVA_ID'), id: props.getProperty('STRAVA_ID') || '', connected: !!props.getProperty('STRAVA_REFRESH'), athlete: props.getProperty('STRAVA_ATHLETE') || '' };
}

// A fresh access token, refreshed when it's within 2 minutes of running out.
function stravaToken(props) {
  var refresh = props.getProperty('STRAVA_REFRESH');
  if (!refresh) return '';
  if (Number(props.getProperty('STRAVA_EXP') || 0) - 120 > Date.now() / 1000) return props.getProperty('STRAVA_ACCESS');
  var res = UrlFetchApp.fetch(STRAVA + '/oauth/token', { method: 'post', muteHttpExceptions: true, payload: { client_id: props.getProperty('STRAVA_ID'), client_secret: props.getProperty('STRAVA_SECRET'), grant_type: 'refresh_token', refresh_token: refresh } });
  if (res.getResponseCode() >= 400) return '';
  var t = JSON.parse(res.getContentText());
  props.setProperties({ STRAVA_ACCESS: t.access_token, STRAVA_REFRESH: t.refresh_token, STRAVA_EXP: String(t.expires_at) });
  return t.access_token;
}

// Strava sends you here after you tap Authorize.
function stravaConnected(p) {
  var props = PropertiesService.getScriptProperties();
  var msg = 'Strava is connected. Go back to APEX: your runs come in on their own.';
  var res = UrlFetchApp.fetch(STRAVA + '/oauth/token', { method: 'post', muteHttpExceptions: true, payload: { client_id: props.getProperty('STRAVA_ID'), client_secret: props.getProperty('STRAVA_SECRET'), code: String(p.code), grant_type: 'authorization_code' } });
  if (res.getResponseCode() >= 400) msg = 'Strava didn’t accept the connection (' + res.getResponseCode() + '). Go back to APEX and check the Client ID and Secret.';
  else if (!/activity:read/.test(String(p.scope))) msg = 'Strava connected, but without permission to see your activities. Go back to APEX, tap Connect again, and leave “View data about your activities” ticked.';
  else {
    var t = JSON.parse(res.getContentText());
    props.setProperties({ STRAVA_ACCESS: t.access_token, STRAVA_REFRESH: t.refresh_token, STRAVA_EXP: String(t.expires_at), STRAVA_ATHLETE: (t.athlete && t.athlete.firstname) || '' });
  }
  return HtmlService.createHtmlOutput('<meta name="viewport" content="width=device-width,initial-scale=1"><div style="font:18px -apple-system,sans-serif;padding:32px;line-height:1.4">' + msg + '</div>').setTitle('APEX + Strava');
}
`;

// ---------- reading events ----------

const pad = (n) => String(n).padStart(2, '0');
const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const DAY_RE = /^(\d{4}-\d{2}-\d{2})/;

// One raw event (from Google or the shortcut) to APEX's shape, in the phone's time zone.
export function normalizeEvent(raw, source) {
  const title = String(raw.title || '').trim() || '(No title)';
  const startS = String(raw.start || '').trim();
  const endS = String(raw.end || '').trim();
  const allDay = raw.allDay === true || /^(yes|true|1|oui|sí|si|ja)$/i.test(String(raw.allDay || '').trim()) || /^\d{4}-\d{2}-\d{2}$/.test(startS);
  let date;
  let time = null;
  let endTime = null;
  let endDate = null;
  if (allDay) {
    date = startS.match(DAY_RE)?.[1];
    // Google gives the day after an all-day event as its end; keep the last day it covers.
    const e = endS.match(DAY_RE)?.[1];
    if (date && e && e > date) endDate = addDays(e, raw.endExclusive === false ? 0 : -1);
  } else {
    const s = new Date(startS);
    if (Number.isNaN(s.getTime())) return null;
    date = dateKey(s);
    time = hhmm(s);
    const e = new Date(endS);
    if (!Number.isNaN(e.getTime()) && e > s) {
      endTime = hhmm(e);
      if (dateKey(e) !== date) endDate = dateKey(new Date(e.getTime() - 1));
    }
  }
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const uid = String(raw.id || '').trim() || `${title}|${startS}`;
  return {
    key: `${source}:${uid}:${date}${time ? `T${time}` : ''}`,
    uid,
    source,
    cal: String(raw.cal || '').trim(),
    title,
    date,
    time,
    endTime,
    endDate: endDate && endDate !== date ? endDate : null,
    allDay: !!allDay,
    where: String(raw.where || '').trim(),
    ...(raw.type ? { type: String(raw.type) } : {}),
    ...(raw.demo ? { demo: true } : {}),
  };
}

// Google: only the Apps Script web-app address works (it allows cross-origin reads).
export function checkGoogleUrl(url) {
  const u = String(url || '').trim();
  if (!u) return 'Paste the Web app URL first.';
  if (/calendar\.google\.com/.test(u)) return 'That’s a Google Calendar link. APEX needs the Web app URL from Apps Script (it ends in /exec).';
  if (!/^https:\/\/script\.google\.com\/macros\/(?:u\/\d+\/)?s\/[\w-]+\/exec(?:\?.*)?$/.test(u)) return 'That doesn’t look like an Apps Script Web app URL. It starts with https://script.google.com/macros/s/ and ends in /exec.';
  return '';
}

// Apps Script can take 20 to 60 seconds on a busy calendar, more on a cold start.
export const GOOGLE_TIMEOUT_MS = 90 * 1000;

export async function fetchGoogle(url, { timeout = GOOGLE_TIMEOUT_MS } = {}) {
  const bad = checkGoogleUrl(url);
  if (bad) throw new Error(bad);
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl && setTimeout(() => ctrl.abort(), timeout);
  let res;
  try {
    const u = new URL(url.trim());
    u.searchParams.set('days', String(KEEP_AFTER > 60 ? 60 : KEEP_AFTER));
    res = await fetch(u.toString(), { method: 'GET', credentials: 'omit', cache: 'no-store', signal: ctrl?.signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw Object.assign(new Error('Google is slow to answer right now. APEX keeps your last events and tries again in a few minutes.'), { slow: true });
    throw new Error(typeof navigator !== 'undefined' && navigator.onLine === false ? 'You’re offline. APEX will try again when you’re back online.' : 'Couldn’t reach your Google script. Check that it’s deployed with access set to Anyone.');
  } finally {
    if (timer) clearTimeout(timer);
  }
  if (res.status === 429 || res.status >= 500) throw Object.assign(new Error('Google is busy right now. APEX keeps your last events and tries again in a few minutes.'), { slow: true });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(/accounts\.google|ServiceLogin|sign in/i.test(text) ? 'Google asked for a sign-in. Redeploy the script with “Who has access” set to Anyone.' : 'Google sent back something APEX can’t read. Redeploy the script and paste the new URL.');
  }
  if (!data || !Array.isArray(data.events)) throw new Error('The script answered, but without events. Make sure you pasted the whole APEX script.');
  const list = data.events.map((x) => normalizeEvent(x, 'google')).filter(Boolean);
  // Which version of the script answered (1 = calendar only, 2 = can also read social posts).
  list.version = Number(data.apex) || 1;
  return list;
}

// Script v5: every birthday in the next 12 months (People › Birthdays fills in
// ahead of time, not only 6 weeks out). Older scripts don't have it.
export const BDAY_SCAN_DAYS = 7;
export async function fetchGoogleBirthdays(url, { timeout = GOOGLE_TIMEOUT_MS } = {}) {
  const bad = checkGoogleUrl(url);
  if (bad) throw new Error(bad);
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl && setTimeout(() => ctrl.abort(), timeout);
  try {
    const u = new URL(url.trim());
    u.searchParams.set('birthdays', '1');
    const res = await fetch(u.toString(), { method: 'GET', credentials: 'omit', cache: 'no-store', signal: ctrl?.signal });
    const data = JSON.parse(await res.text());
    if (!data || !Array.isArray(data.events)) return [];
    return data.events.map((x) => normalizeEvent(x, 'google')).filter(Boolean);
  } finally {
    if (timer) clearTimeout(timer);
  }
}
export const birthdayScanDue = (state, now = Date.now()) => {
  const c = state.calendar || {};
  if (!c.googleUrl || c.birthdays === false || (c.sources?.google?.version || 1) < 5) return false;
  return !c.bdayScanAt || now - new Date(c.bdayScanAt).getTime() >= BDAY_SCAN_DAYS * 864e5;
};

// iPhone Calendar via the shortcut: "APEX-CAL:" then one event per line,
// Title|Start (ISO 8601)|End (ISO 8601)|All day|Calendar. Returns null when the
// clipboard isn't from the shortcut.
export function parseAppleClip(text) {
  const s = String(text || '');
  const i = s.toUpperCase().indexOf(CAL_PREFIX);
  if (i < 0) return null;
  const lines = s
    .slice(i + CAL_PREFIX.length)
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out = [];
  for (const line of lines) {
    const parts = line.split('|').map((p) => p.trim());
    if (parts.length < 2) continue;
    // A title can contain "|": the last four pieces are always the fixed fields.
    const tail = parts.length >= 5 ? parts.slice(-4) : parts.slice(1);
    const title = parts.length >= 5 ? parts.slice(0, -4).join('|') : parts[0];
    const [start, end = '', allDayRaw = '', cal = ''] = tail;
    // An all-day event from Shortcuts starts at local midnight; keep its own date, not a shifted one.
    const all = /^(yes|true|1|oui|sí|si|ja)$/i.test(allDayRaw);
    const ev = normalizeEvent({ title, start: all ? start.match(DAY_RE)?.[1] || start : start, end: all ? end.match(DAY_RE)?.[1] || end : end, allDay: all, endExclusive: false, cal, id: `${title}|${start}` }, 'apple');
    if (ev) out.push(ev);
  }
  return out;
}

// Replace one source's events with a fresh copy. Keeps yesterday to 45 days ahead.
export function storeEvents(draft, source, events, today = todayKey()) {
  const cal = draft.calendar;
  const from = addDays(today, -KEEP_BEFORE);
  const to = addDays(today, KEEP_AFTER);
  const seen = new Set();
  const fresh = [];
  for (const e of events) {
    if ((e.endDate || e.date) < from || e.date > to || seen.has(e.key)) continue;
    seen.add(e.key);
    fresh.push(e);
  }
  const others = (cal.events || []).filter((e) => e.source !== source);
  cal.events = [...others, ...fresh].sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))).slice(0, MAX_EVENTS);
  const now = new Date().toISOString();
  cal.sources[source] = { ...(cal.sources[source] || {}), lastSync: now, lastTry: now, count: fresh.length, error: '', fails: 0 };
  // Forget "not a duplicate" choices for events that are long gone.
  const keys = new Set(cal.events.map((e) => e.key));
  for (const k of Object.keys(cal.keep || {})) if (!keys.has(k) && cal.keep[k] < from) delete cal.keep[k];
  // Birthdays in these events go to People › Birthdays (lib/birthdays.js).
  importBirthdays(draft, fresh, today);
  return fresh.length;
}

// ---------- duplicates ----------

const STOP = new Set(['the', 'a', 'an', 'and', 'with', 'at', 'to', 'for', 'my', 'of', 'on', 'in', 's', 'w', 'appt', 'appointment', 'event', 'reminder', 'meeting']);
const BDAY = /\b(birthday|bday|b-day|birth day|cumpleaños|cumple)\b/i;

export const tokens = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’]s\b/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .filter((w) => w && !STOP.has(w));

// Same thing in different words? "Dentist" and "Dentist appointment" yes;
// "Call mom" and "Mom's birthday" no.
export function sameTitle(a, b) {
  const x = new Set(tokens(a));
  const y = new Set(tokens(b));
  if (!x.size || !y.size) return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  let both = 0;
  for (const w of x) if (y.has(w)) both++;
  const [small, big] = x.size <= y.size ? [x, y] : [y, x];
  if (both === small.size && [...small].some((w) => w.length >= 3) && big.size - small.size <= 3) return true;
  return both / (x.size + y.size - both) >= 0.6;
}

const nameTokens = (name) => tokens(name).filter((w) => w.length >= 2);

// Is this event someone's birthday that People already has?
function birthdayMatch(state, ev) {
  if (!BDAY.test(ev.title) && !/birthday/i.test(ev.cal)) return null;
  const words = new Set(tokens(ev.title));
  for (const p of state.people || []) {
    if (!p.birthday) continue;
    if (nextYearly(p.birthday, ev.date).date !== ev.date) continue;
    const n = nameTokens(p.name);
    if (!n.length) continue;
    // First name is enough ("Sam's birthday" for Sam Lee); a full match always counts.
    if (n.every((w) => words.has(w)) || words.has(n[0])) return { kind: 'birthday', id: p.id, title: `${p.name}’s birthday`, where: 'People' };
  }
  return null;
}

function dateMatch(state, ev) {
  for (const x of state.dates || []) {
    const d = x.yearly ? nextYearly(x.date, ev.date).date : x.date;
    if (d === ev.date && sameTitle(x.title, ev.title)) return { kind: 'date', id: x.id, title: x.title, where: 'People › Dates' };
  }
  return null;
}

function taskMatch(state, ev) {
  for (const t of state.tasks || []) {
    if (t.date !== ev.date) continue;
    if (t.time && ev.time && t.time !== ev.time) continue;
    if (sameTitle(t.title, ev.title)) return { kind: 'task', id: t.id, title: t.title, where: 'Agenda' };
  }
  return null;
}

function upkeepMatch(state, ev) {
  for (const u of state.upkeep || []) {
    if (u.paused) continue;
    if (upkeepStatus(u, ev.date).next === ev.date && sameTitle(u.title, ev.title)) return { kind: 'upkeep', id: u.id, title: u.title, where: 'Upkeep' };
  }
  return null;
}

// The same event in two calendars (Google and iPhone, or two Google calendars).
function eventMatch(ev, earlier) {
  for (const o of earlier) {
    if (o.date !== ev.date) continue;
    if (o.uid && o.uid === ev.uid && o.source === ev.source) return o;
    if ((o.time || '') !== (ev.time || '')) continue;
    if (sameTitle(o.title, ev.title)) return o;
  }
  return null;
}

// Events with what each duplicates, if anything. Google wins over iPhone, and
// within one source the first calendar wins. "Not a duplicate" (calendar.keep)
// always shows the event.
export function calendarEvents(state, from = todayKey(), to = addDays(from, 7)) {
  const cal = state.calendar || {};
  const keep = cal.keep || {};
  const all = (cal.events || []).filter((e) => (e.endDate || e.date) >= from && e.date <= to);
  const order = (e) => (e.source === 'google' ? 0 : 1);
  const ranked = [...all].sort((a, b) => order(a) - order(b));
  const shown = [];
  const out = new Map();
  for (const ev of ranked) {
    let dup = null;
    if (!keep[ev.key]) {
      const twin = eventMatch(ev, shown);
      dup = twin ? { kind: 'event', id: twin.key, title: twin.title, where: `${SOURCES[twin.source]}${twin.cal ? ` · ${twin.cal}` : ''}` } : birthdayMatch(state, ev) || dateMatch(state, ev) || taskMatch(state, ev) || upkeepMatch(state, ev);
    }
    if (!dup) shown.push(ev);
    out.set(ev.key, { ...ev, dup });
  }
  return all.map((e) => out.get(e.key)).sort((a, b) => (a.date + (a.time || '00:00')).localeCompare(b.date + (b.time || '00:00')) || Number(!!a.time) - Number(!!b.time));
}

// Events to show for one day (multi-day events show on every day they cover).
export const eventsOn = (list, key) => list.filter((e) => !e.dup && e.date <= key && (e.endDate || e.date) >= key);

export function syncAge(iso) {
  if (!iso) return 'never';
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  return `${daysBetween(dateKey(new Date(iso)), todayKey())} days ago`;
}

// Should Google sync now? On open, then every 15 minutes. After a failed try it
// comes back sooner (2, then 5 minutes) so one slow answer doesn't leave Home stale.
export function googleDue(state, now = Date.now()) {
  const g = state.calendar?.sources?.google;
  if (!state.calendar?.googleUrl) return false;
  if (!g?.lastTry) return true;
  const fails = g.fails || 0;
  const wait = fails === 1 ? 2 : fails === 2 ? 5 : SYNC_EVERY_MIN;
  return now - new Date(g.lastTry).getTime() >= wait * 60 * 1000;
}

// Home only mentions a problem once it has failed a few times in a row.
export const googleProblem = (state) => {
  const g = state.calendar?.sources?.google;
  return g?.error && (g.fails || 0) >= 3 ? g.error : '';
};
