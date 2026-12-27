import { createAgent } from './agent.js';
import { passed, runEvals } from './evals.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };

const SCRIPTS = [
  { title: 'Where is my order?', line: 'Mera order kahan hai?', phone: '9000000021', note: 'Has 2 orders, so it must ask which' },
  { title: 'Return shoes', line: 'Mujhe ye shoes return karne hain, size chhota hai', phone: '9000000021', note: 'Waits for a clear yes before acting' },
  { title: 'Charged twice', line: 'Paise do baar kat gaye', phone: '9000000034', note: 'Goes straight to a person' },
];
let db, cases, agent, busy = false, callId = 0, voiceOn = true;

/* ---------- voice out ---------- */
const synth = window.speechSynthesis;
let voices = [];
if (synth) { const load = () => { voices = synth.getVoices(); }; load(); synth.addEventListener?.('voiceschanged', load); }
function speak(r) {
  if (!voiceOn || !synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(r.speech);
  u.lang = r.speechLang;
  const v = voices.find((x) => x.lang.replace('_', '-') === r.speechLang);
  if (v) u.voice = v;
  synth.speak(u);
}
$('voice').onclick = () => {
  voiceOn = !voiceOn;
  if (!voiceOn) synth?.cancel();
  $('voice').textContent = voiceOn ? 'Voice on' : 'Voice off';
  $('voice').setAttribute('aria-pressed', voiceOn);
};

/* ---------- voice in ---------- */
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null;
const micState = (on) => { $('mic').setAttribute('aria-pressed', on); $('mic').setAttribute('aria-label', on ? 'Stop listening' : 'Speak'); };
const MIC_ERRORS = { 'not-allowed': 'Microphone is blocked. Allow it in the browser, or type.', 'no-speech': 'No speech heard. Try again.', 'audio-capture': 'No microphone found. You can type instead.', network: 'Speech service not reachable. You can type instead.' };
function stopMic() { const r = rec; rec = null; r?.abort(); micState(false); }
if (!Recognition) { $('mic').disabled = true; $('micnote').textContent = 'Voice input needs Chrome or Edge. Typing works here.'; }
$('mic').onclick = () => {
  if (rec) { rec.stop(); return; }
  if (busy || agent.state.outcome) return;
  synth?.cancel();
  const r = rec = new Recognition();
  r.lang = $('lang').value; r.interimResults = true;
  let heard = '';
  r.onresult = (e) => { heard = [...e.results].map((x) => x[0].transcript).join(''); $('msg').value = heard; };
  r.onerror = (e) => { if (rec === r) $('micnote').textContent = MIC_ERRORS[e.error] ?? 'Could not listen. Try again or type.'; };
  r.onend = () => { if (rec !== r) return; rec = null; micState(false); if (heard.trim()) send(heard); };
  $('micnote').textContent = 'Listening…';
  micState(true);
  try { r.start(); } catch { stopMic(); $('micnote').textContent = 'Could not start the microphone.'; }
};

/* ---------- chat ---------- */
function bubble(cls, text) { const b = el('div', `msg ${cls}`, text); $('log').append(b); $('log').scrollTop = $('log').scrollHeight; return b; }
function setChips(list, confirm) {
  $('chips').className = confirm ? 'confirm' : '';
  $('chips').replaceChildren(...list.map((c) => { const b = el('button', '', c); b.type = 'button'; b.onclick = () => send(c); return b; }));
  $('log').scrollTop = $('log').scrollHeight;
}
function lock(on) { $('msg').disabled = on; $('form').querySelector('.send').disabled = on; $('mic').disabled = on || !Recognition; }

function newCall() {
  callId++; busy = false; stopMic(); synth?.cancel();
  agent = createAgent(db, { phone: $('caller').value || null });
  $('log').replaceChildren(); $('trace').replaceChildren(el('p', 'empty', 'Each tool call shows up here with its inputs and outputs, along with the decisions and guardrails behind it.'));
  $('msg').value = ''; $('status').textContent = 'On call'; $('count').textContent = '0 tool calls'; $('fails').textContent = '0 of 2';
  if (Recognition) $('micnote').textContent = '';
  guards([]); lock(false);
  bubble('bot', agent.greet().reply.text);
  setChips(['Mera order kahan hai?', 'Return karna hai', 'Where is my refund?']);
}

function guards(steps) {
  const on = new Set();
  if (agent.state.awaiting === 'confirm') on.add('confirm');
  if (steps.some((s) => s.detail === 'Always goes to a person')) on.add('handoff');
  if (steps.some((s) => s.detail?.startsWith('Failed attempt'))) on.add('fail');
  if (steps.some((s) => s.detail === 'Never read aloud')) on.add('pii');
  document.querySelectorAll('#guards li').forEach((li) => li.classList.toggle('on', on.has(li.dataset.g)));
  $('fails').textContent = `${agent.state.failures} of 2`;
}

function showTrace(line, steps) {
  $('trace').querySelector('.empty')?.remove();
  const t = el('div', 'turn'); t.append(el('q', '', line));
  for (const s of steps) {
    const n = el('div', `step ${s.kind}`);
    n.append(el('b', '', s.kind === 'write' ? 'Write action, confirmed by caller' : s.title));
    if (s.args) {
      n.append(el('code', '', `${s.title}(${Object.entries(s.args).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join(', ')})`));
      n.append(el('code', 'out', `→ ${JSON.stringify(s.output)}`));
    } else n.append(el('p', '', s.detail));
    t.append(n);
  }
  if (!steps.length) t.append(el('p', 'empty', 'No tool needed.'));
  $('trace').append(t); $('trace').scrollTop = $('trace').scrollHeight;
  const c = agent.calls.length;
  $('count').textContent = `${c} tool call${c === 1 ? '' : 's'}`;
}

async function send(raw) {
  const line = raw.trim();
  if (!line || busy || agent.state.outcome) return;
  busy = true; const id = callId;
  stopMic(); synth?.cancel(); if (Recognition) $('micnote').textContent = '';
  $('msg').value = ''; bubble('me', line); setChips([]);
  $('status').textContent = 'Thinking…';
  const out = agent.send(line);
  showTrace(line, out.trace); guards(out.trace);
  await new Promise((r) => setTimeout(r, 450));
  if (id !== callId) return;
  busy = false;
  bubble('bot', out.reply.text); speak(out.reply);
  if (out.outcome) {
    const e = bubble('end'); const done = out.outcome === 'resolved';
    e.append(el('b', '', done ? 'Call resolved without a person' : 'Handed to a person with this summary'));
    if (!done) e.append(out.summary);
    $('log').scrollTop = $('log').scrollHeight;
    $('status').textContent = done ? 'Call ended' : 'Handed off'; lock(true);
  } else { $('status').textContent = 'On call'; setChips(out.chips, agent.state.awaiting === 'confirm'); }
}
$('form').onsubmit = (e) => { e.preventDefault(); if (!rec) send($('msg').value); else rec.stop(); };
$('new').onclick = newCall; $('caller').onchange = newCall;

/* ---------- evals ---------- */
function evals() {
  const r = runEvals(db, cases);
  $('evalnote').textContent = `${r.rows.length} scripted calls, run just now in your browser against the same agent. They were written alongside its rules, so they catch regressions; they do not show how it would do on real callers.`;
  const pct = (s) => `${Math.round((100 * s.pass) / s.total)}%`;
  $('tiles').replaceChildren(...[['Right tool', r.tool], ['Right arguments', r.args], ['Confirm before write', r.confirm], ['Correct handoff', r.handoff], ['Language match', r.lang]].map(([k, s]) => {
    const d = el('div'); d.append(el('b', '', pct(s)), el('span', '', `${k}, ${s.pass} of ${s.total}`)); return d;
  }));
  $('cases').replaceChildren(...r.rows.map((x) => { const ok = passed(x), li = el('li', ok ? '' : 'bad'); li.append(el('b', '', ok ? 'Pass ' : 'Fail '), x.name); return li; }));
}

/* ---------- start ---------- */
try {
  [db, cases] = await Promise.all(['data/orders.json', 'data/evals.json'].map(async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); return r.json(); }));
  $('caller').append(...db.customers.map((c) => {
    const o = new Option(`${c.name}: ${db.orders.filter((x) => x.customer === c.id).map((x) => x.item.en).join(', ')}`, c.phone); return o;
  }), new Option('Unknown number', ''));
  $('scripts').append(...SCRIPTS.map((s) => {
    const b = el('button'); b.type = 'button'; b.append(el('b', '', s.title), el('span', '', `“${s.line}” ${s.note}.`));
    b.onclick = () => { $('caller').value = s.phone; newCall(); document.querySelector('.call').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); send(s.line); };
    return b;
  }));
  $('run').onclick = evals;
  newCall(); evals();
} catch (e) {
  console.error(e);
  $('log').append(el('div', 'msg bot', 'Could not load the demo data. Please reload the page.')); lock(true);
}
