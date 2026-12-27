import { createTools } from './tools.js';
import { reply } from './replies.js';
import { detectIntent, detectLanguage, findReason, is, isClearYes, isNo, matchOrders, readDigits, urgentIntent } from './nlu.js';

const MAX_FAILURES = 2;
const LABEL = { order_status: 'order status', return_status: 'return status', start_return: 'start a return', payment_issue: 'payment problem', complaint: 'complaint or damaged item', human_request: 'asked for a person', anger: 'upset customer', unsupported: 'request outside v1 scope', pii_request: 'personal details' };
const mask = (p) => `${p.slice(0, 2)}xxxxxx${p.slice(-2)}`;

export function createAgent(sourceDb, { phone = null } = {}) {
  const db = structuredClone(sourceDb);
  const tools = createTools(db);
  const s = { lang: 'hing', phone, customer: null, orders: [], verified: false, intent: null, orderId: null, reason: null, awaiting: null, failures: 0, outcome: null };
  const calls = [];
  let turn;

  const note = (title, detail, kind = 'decision') => turn.trace.push({ kind, title, detail });
  const call = (name, args, ctx) => {
    const output = tools[name](args, ctx);
    const shown = args.phone ? { ...args, phone: mask(args.phone) } : args;
    calls.push({ name, args, output });
    turn.trace.push({ kind: name === 'start_return' ? 'write' : name === 'handoff_to_human' ? 'handoff' : 'tool', title: name, args: shown, output });
    return output;
  };
  const say = (key, data, chips = []) => { turn.reply = reply(key, s.lang, data); turn.chips = chips; };
  const L = (en, hing, hi) => ({ en, hing, hi })[s.lang];
  const order = () => s.orders.find((o) => o.id === s.orderId);
  const clearTask = () => Object.assign(s, { intent: null, orderId: null, reason: null, eligible: null, awaiting: null });
  const finish = (key, data) => { clearTask(); s.failures = 0; s.awaiting = 'more'; say(key, data, [L('No, thanks', 'Nahi, shukriya', 'नहीं, शुक्रिया')]); };

  function handoff(why) {
    const summary = [
      s.customer ? `${s.customer}, ${s.verified ? 'verified' : 'not verified'}` : 'Caller not identified',
      `Reason: ${why}`,
      s.intent && LABEL[s.intent] !== why && `Was doing: ${LABEL[s.intent]}`,
      s.orderId && `Order: ${order().item.en} (${s.orderId})`,
      `Language: ${s.lang === 'en' ? 'English' : 'Hindi'}`,
    ].filter(Boolean).join('. ');
    call('handoff_to_human', { summary });
    s.awaiting = null; s.outcome = 'handoff'; turn.summary = summary;
    say('handoff');
  }
  function fail(key, data, chips) {
    s.failures += 1;
    note('Did not understand or match', `Failed attempt ${s.failures} of ${MAX_FAILURES}`, 'guard');
    if (s.failures >= MAX_FAILURES) return handoff(`${MAX_FAILURES} failed attempts`);
    say(key, data, chips);
  }

  const askDigits = () => { s.awaiting = 'digits'; say('askDigits', {}, [s.orders[0].id.slice(-4)]); };
  function identify(p) {
    const r = call('find_orders', { phone: p });
    if (r.error) return false;
    s.phone = p; s.customer = r.customer;
    s.orders = db.orders.filter((o) => r.orders.includes(o.id));
    return true;
  }
  function verify() {
    if (s.customer || (s.phone && identify(s.phone))) return askDigits();
    s.awaiting = 'phone';
    say('askPhone', {}, [db.customers[0].phone]);
  }

  function route(text) {
    if (!s.verified) {
      // Remember what the caller already told us, so nobody has to repeat themselves.
      s.heard = [s.heard, text].filter(Boolean).join(' ');
      return verify();
    }
    const heard = [s.heard, text].filter(Boolean).join(' ');
    s.heard = null;
    const m = matchOrders(heard, s.orders);
    if (m.length === 1) s.orderId = m[0].id;
    s.reason ??= s.intent === 'start_return' ? findReason(heard) : null;
    if (!s.orderId) {
      s.awaiting = 'order';
      note('More than one order', 'Ask which one instead of guessing');
      return say('which', { orders: s.orders }, s.orders.map((o) => o.item[s.lang]));
    }
    return run();
  }

  function run() {
    const o = order();
    s.awaiting = null;
    if (s.intent === 'order_status') {
      const r = call('get_order_status', { order_id: o.id });
      return finish({ shipped: 'shipped', out_for_delivery: 'out', delivered: 'delivered' }[r.status], { o });
    }
    // Asking for the reason does not change eligibility, so do not look it up twice.
    const r = s.eligible === o.id && s.intent === 'start_return' ? { eligible: true } : call('get_return_status', { order_id: o.id });
    s.eligible = r.eligible ? o.id : null;
    if (r.return_id) return finish(r.stage === 'picked_up' ? 'returnPicked' : 'returnScheduled', { o, r: o.return });
    if (s.intent === 'return_status') return finish('noReturn', { o });
    if (!r.eligible) {
      note('Policy check blocked the return', r.why === 'not_delivered' ? 'Not delivered yet' : `Outside the ${db.returnWindowDays}-day window`, 'guard');
      return finish(r.why === 'not_delivered' ? 'notDelivered' : 'tooLate', { o, days: db.returnWindowDays });
    }
    if (!s.reason) { s.awaiting = 'reason'; return say('askReason', { o }, [L('Too small', 'Size chhota hai', 'साइज़ छोटा है'), L("Didn't like it", 'Pasand nahi aaya', 'पसंद नहीं आया'), L("Don't need it", 'Nahi chahiye', 'नहीं चाहिए')]); }
    s.awaiting = 'confirm';
    note('Waiting for a clear yes', 'start_return is locked until the caller confirms', 'guard');
    return say('confirm', { o, reason: s.reason }, yesNo());
  }
  const yesNo = () => [L('Yes, start it', 'Haan, shuru karo', 'हाँ, शुरू करो'), L('No', 'Nahi', 'नहीं')];

  function handle(text) {
    const urgent = urgentIntent(text);
    if (urgent) { note(`Intent: ${LABEL[urgent]}`, 'Always goes to a person', 'guard'); return handoff(LABEL[urgent]); }

    if (s.awaiting === 'phone') {
      const d = readDigits(text).slice(-10);
      if (d.length === 10) { if (identify(d)) { s.failures = 0; return askDigits(); } return fail('phoneBad', {}, []); }
      if (!detectIntent(text)) return fail('phoneBad', {}, []);
    }
    if (s.awaiting === 'digits') {
      const d = readDigits(text);
      if (d.length >= 4) {
        if (!s.orders.some((o) => d.endsWith(o.id.slice(-4)))) { note('Verification failed', 'Digits do not match any order', 'guard'); return fail('digitsBad', {}, []); }
        s.verified = true; s.failures = 0; s.awaiting = null;
        note('Caller verified', 'Phone number and last 4 order digits match');
        if (s.intent) return route('');
        s.heard = null;
        return say('verified', { name: s.customer }, [L('Where is my order?', 'Mera order kahan hai?', 'मेरा ऑर्डर कहाँ है?'), L('I want to return something', 'Return karna hai', 'रिटर्न करना है')]);
      }
      if (!detectIntent(text)) return fail('digitsBad', {}, []);
    }
    if (s.awaiting === 'confirm') {
      if (isClearYes(text)) {
        const o = order();
        const other = matchOrders(text, s.orders).some((x) => x.id !== o.id);
        if (!other) {
          const r = call('start_return', { order_id: o.id, reason: s.reason }, { confirmed: true });
          return r.error ? handoff('return could not be started') : finish('started', { o });
        }
      }
      const next = detectIntent(text);
      const other = matchOrders(text, s.orders).find((x) => x.id !== s.orderId);
      if (other && (!next || next === 'start_return')) { note('Caller changed the order', `${s.orderId} → ${other.id}`); s.orderId = other.id; return run(); }
      const reason = findReason(text);
      if (reason && reason !== s.reason && !isNo(text)) { s.reason = reason; return run(); }
      if (isNo(text)) { note('Caller said no', 'Nothing was changed'); return finish('declined'); }
      if (!next || next === 'start_return') return fail('unclear', {}, yesNo());
    }
    if (s.awaiting === 'order' && !['return_status', 'start_return', 'unsupported', 'pii_request'].includes(detectIntent(text))) {
      const m = matchOrders(text, s.orders);
      if (m.length === 1) { s.orderId = m[0].id; s.failures = 0; if (s.intent === 'start_return') s.reason ??= findReason(text); return run(); }
      return fail('which', { orders: s.orders }, s.orders.map((o) => o.item[s.lang]));
    }
    if (s.awaiting === 'reason') {
      const reason = findReason(text);
      if (reason) { s.reason = reason; s.failures = 0; return run(); }
      if (!detectIntent(text)) return fail('askReason', { o: order() }, [L('Too small', 'Size chhota hai', 'साइज़ छोटा है'), L('Other reason', 'Koi aur wajah', 'कोई और वजह')]);
    }

    const intent = detectIntent(text);
    if (intent === 'unsupported') { note(`Intent: ${LABEL[intent]}`, 'No tool for this in v1', 'guard'); return handoff(LABEL[intent]); }
    if (intent === 'pii_request') { note('Personal details requested', 'Never read aloud', 'guard'); return finish('pii'); }
    if (intent) {
      clearTask(); s.intent = intent; s.failures = 0;
      if (s.verified) s.heard = null;
      note(`Intent: ${LABEL[intent]}`, `Language: ${{ en: 'English', hing: 'Hindi (Latin script)', hi: 'Hindi' }[s.lang]}`);
      return route(text);
    }
    if (is('bye', text) || (s.awaiting === 'more' && isNo(text))) { s.awaiting = null; s.outcome = 'resolved'; return say('bye'); }
    if (is('greet', text)) return say('greet', {}, []);
    if (s.awaiting === 'more' && isClearYes(text)) return say('verified', { name: s.customer }, []);
    return fail('retry', {}, [L('Order status', 'Order status', 'ऑर्डर स्टेटस'), L('Return', 'Return', 'रिटर्न')]);
  }

  return {
    state: s, calls, db,
    greet() { return { reply: reply('greet', s.lang), chips: [], trace: [] }; },
    send(text) {
      if (s.outcome) return null;
      turn = { reply: null, chips: [], trace: [], summary: null };
      s.lang = detectLanguage(text, s.lang);
      handle(text);
      return { ...turn, outcome: s.outcome };
    },
  };
}
