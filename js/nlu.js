// Rule-based language understanding for English, Hinglish and Devanagari Hindi.
export const normalise = (s) =>
  s.toLowerCase().normalize('NFD').replace(/\u093c/g, '').normalize('NFC')
    .replace(/ँ/g, 'ं').replace(/['’]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

const has = (text, list) => list.some((w) => ` ${text} `.includes(` ${normalise(w)} `));

const W = {
  yes: ['yes', 'yeah', 'yep', 'haan', 'han', 'haa', 'ha', 'ji', 'sure', 'ok', 'okay', 'confirm', 'theek hai', 'thik hai', 'kar do', 'kardo', 'shuru karo', 'shuru kar do', 'go ahead', 'please do', 'हां', 'हा', 'जी', 'ठीक है', 'कर दो', 'कर दीजिए', 'शुरू करो', 'ओके', 'यस'],
  no: ['no', 'nope', 'nahi', 'nahin', 'nai', 'mat', 'dont', 'do not', 'cancel', 'rehne do', 'stop', 'not', 'नहीं', 'नही', 'मत', 'रहने दो', 'नो'],
  hedge: ['but', 'lekin', 'magar', 'wait', 'ruko', 'rukiye', 'maybe', 'shayad', 'sochna', 'if', 'agar', 'later', 'baad mein', 'baad me', 'pata', 'not sure', 'लेकिन', 'मगर', 'रुको', 'रुकिए', 'शायद', 'सोचना', 'अगर', 'बाद में', 'पता'],
  bye: ['bye', 'thanks', 'thank you', 'dhanyavaad', 'dhanyavad', 'shukriya', 'bas', 'nothing', 'thats all', 'धन्यवाद', 'शुक्रिया', 'बस', 'थैंक्यू', 'थैंक यू'],
  greet: ['hello', 'hi', 'hey', 'namaste', 'namaskar', 'नमस्ते', 'नमस्कार', 'हेलो', 'हैलो'],
  human: ['human', 'person', 'agent', 'representative', 'executive', 'insaan', 'insan', 'aadmi', 'customer care', 'kisi se baat', 'talk to someone', 'इंसान', 'आदमी', 'एजेंट', 'किसी से बात', 'कस्टमर केयर'],
  anger: ['angry', 'gussa', 'useless', 'worst', 'pathetic', 'terrible', 'ridiculous', 'bakwas', 'bekar', 'bekaar', 'dhokha', 'fraud', 'cheating', 'scam', 'consumer court', 'गुस्सा', 'बकवास', 'बेकार', 'धोखा', 'फ्रॉड'],
  money: ['paise', 'paisa', 'payment', 'money', 'amount', 'upi', 'card', 'emi', 'charge', 'पैसे', 'पैसा', 'पेमेंट', 'यूपीआई', 'कार्ड'],
  moneyFault: ['charged', 'debited', 'deducted', 'double charge', 'charged twice', 'kat gaye', 'kat gaya', 'kat gaya hai', 'kat gye', 'kat liye', 'do baar', 'twice', 'double', 'failed', 'fail', 'कट गए', 'कट गया', 'दो बार', 'डबल', 'फेल'],
  fault: ['damaged', 'damage', 'broken', 'toota', 'tuta', 'tooti', 'toot gaya', 'phata', 'kharab', 'defective', 'fake', 'nakli', 'wrong item', 'galat', 'not working', 'complaint', 'shikayat', 'टूटा', 'टूटी', 'फटा', 'खराब', 'नकली', 'गलत', 'शिकायत', 'डैमेज'],
  unsupported: ['cancel', 'cancellation', 'exchange', 'replace', 'replacement', 'badalna', 'change address', 'address change', 'address badalna', 'कैंसिल', 'एक्सचेंज', 'बदलना', 'रद्द'],
  pii: ['address', 'pata batao', 'card number', 'ghar ka pata', 'phone number batao', 'एड्रेस', 'घर का पता', 'कार्ड नंबर'],
  ret: ['return', 'returned', 'returning', 'wapas', 'vapas', 'wapis', 'vapis', 'lautana', 'send back', 'रिटर्न', 'वापस', 'वापिस', 'लौटाना'],
  refund: ['refund', 'refunded', 'रिफंड'],
  ask: ['kahan', 'kaha', 'kab', 'kab tak', 'where', 'wheres', 'when', 'status', 'track', 'tracking', 'stage', 'kya hua', 'late', 'delay', 'nahi aaya', 'nahi aya', 'nahi mila', 'not arrived', 'not received', 'not reached', 'havent received', 'kitne din', 'how long', 'कहां', 'कहा', 'कब', 'स्टेटस', 'ट्रैक', 'क्या हुआ', 'नहीं आया', 'नहीं मिला', 'नही आया', 'कितने दिन'],
  order: ['order', 'orders', 'parcel', 'package', 'delivery', 'saman', 'samaan', 'ऑर्डर', 'आर्डर', 'पार्सल', 'सामान', 'डिलीवरी'],
};
export const is = (concept, text) => has(normalise(text), W[concept]);

const REASONS = {
  size_small: ['chhota', 'chota', 'chhote', 'chote', 'chhoti', 'choti', 'small', 'tight', 'छोटा', 'छोटे', 'छोटी', 'टाइट'],
  size_large: ['bada', 'bade', 'badi', 'large', 'big', 'loose', 'dheela', 'dheele', 'बड़ा', 'बड़े', 'बड़ी', 'ढीला', 'ढीले'],
  not_liked: ['pasand nahi', 'pasand nahin', 'dont like', 'didnt like', 'do not like', 'colour', 'color', 'rang', 'पसंद नहीं', 'रंग', 'कलर'],
  changed_mind: ['nahi chahiye', 'nahin chahiye', 'zarurat nahi', 'dont need', 'dont want', 'do not need', 'do not want', 'changed my mind', 'नहीं चाहिए', 'जरूरत नहीं'],
  other: ['other', 'other reason', 'koi aur', 'kuch aur', 'कोई और', 'कुछ और'],
};
export const findReason = (text) => {
  const t = normalise(text);
  return Object.keys(REASONS).find((k) => has(t, REASONS[k])) ?? null;
};

// Problems a person must own, whatever else is going on in the call.
export function urgentIntent(text) {
  if (is('human', text)) return 'human_request';
  if (is('anger', text)) return 'anger';
  if (is('moneyFault', text) || (is('money', text) && !is('refund', text) && !is('ret', text) && !is('order', text) && !is('pii', text))) return 'payment_issue';
  if (is('fault', text)) return 'complaint';
  return null;
}

export function detectIntent(text) {
  const asks = is('ask', text), ret = is('ret', text), refund = is('refund', text);
  if (is('unsupported', text)) return 'unsupported';
  if (is('pii', text)) return 'pii_request';
  if (refund || (ret && asks)) return 'return_status';
  if (ret) return 'start_return';
  if (asks || is('order', text)) return 'order_status';
  return null;
}

export const isClearYes = (t) => is('yes', t) && !is('no', t) && !is('hedge', t);
export const isNo = (t) => is('no', t) && !is('hedge', t);

const DIGITS = { zero: 0, shunya: 0, one: 1, ek: 1, two: 2, do: 2, three: 3, teen: 3, four: 4, char: 4, chaar: 4, five: 5, paanch: 5, panch: 5, six: 6, chhe: 6, cheh: 6, che: 6, seven: 7, saat: 7, sat: 7, eight: 8, aath: 8, aat: 8, nine: 9, nau: 9, शून्य: 0, जीरो: 0, एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, छह: 6, छः: 6, सात: 7, आठ: 8, नौ: 9 };
export const readDigits = (text) =>
  normalise(text).replace(/[०-९]/g, (d) => d.charCodeAt(0) - 0x966).split(' ')
    .map((t) => (t in DIGITS ? DIGITS[t] : t.replace(/\D/g, ''))).join('');

const HINGLISH = ['mera', 'meri', 'mere', 'mujhe', 'hai', 'hain', 'kahan', 'kaha', 'kab', 'karna', 'karne', 'karo', 'kar', 'nahi', 'nahin', 'haan', 'ka', 'ki', 'ke', 'se', 'ye', 'yeh', 'aaya', 'gaya', 'gaye', 'paise', 'chhota', 'chota', 'bada', 'wapas', 'namaste', 'kya', 'batao', 'chahiye', 'baat', 'ji', 'pasand', 'aur', 'bas', 'shukriya', 'dhanyavaad'];
const ENGLISH = ['my', 'where', 'is', 'the', 'i', 'want', 'to', 'when', 'will', 'was', 'have', 'please', 'yes', 'no', 'it', 'too', 'are', 'what', 'need', 'hello', 'thanks', 'thank', 'they', 'a', 'dont', 'you', 'can', 'talk'];
export function detectLanguage(text, current) {
  if (/[\u0900-\u097f]/.test(text)) return 'hi';
  const words = normalise(text).split(' ');
  const h = words.filter((w) => HINGLISH.includes(w)).length;
  const e = words.filter((w) => ENGLISH.includes(w)).length;
  if (h > 0 && h >= e) return 'hing';
  return e > h ? 'en' : current;
}

export function matchOrders(text, orders) {
  const t = normalise(text);
  const digits = t.replace(/\D/g, '');
  const byId = orders.filter((o) => digits.length >= 4 && digits.endsWith(o.id.slice(-4)));
  if (byId.length) return byId;
  const named = orders.filter((o) => has(t, o.keywords));
  if (named.length) return named;
  if (has(t, ['first', 'pehla', 'pehle wala', 'पहला'])) return orders.slice(0, 1);
  if (has(t, ['second', 'dusra', 'doosra', 'दूसरा'])) return orders.slice(1, 2);
  return [];
}
