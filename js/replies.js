// Every reply in English, Hinglish and Devanagari. Hinglish replies are spoken from the
// Devanagari version, because hi-IN voices mispronounce Hindi in Latin letters.
const REASON = {
  size_small: ['size too small', 'size chhota', 'साइज़ छोटा'],
  size_large: ['size too large', 'size bada', 'साइज़ बड़ा'],
  not_liked: ['did not like it', 'pasand nahi aaya', 'पसंद नहीं आया'],
  changed_mind: ['no longer needed', 'ab nahi chahiye', 'अब नहीं चाहिए'],
  other: ['other', 'koi aur wajah', 'कोई और वजह'],
};
const when = (d) => d <= 0 ? ['today', 'aaj', 'आज'] : d === 1 ? ['tomorrow', 'kal', 'कल'] : [`in ${d} days`, `${d} din mein`, `${d} दिन में`];
const MORE = ['Anything else?', 'Aur kuch madad chahiye?', 'और कुछ मदद चाहिए?'];
const more = (a) => a.map((s, i) => `${s} ${MORE[i]}`);
const list = (o, i) => o.map((x) => x.item[['en', 'hing', 'hi'][i]]).join([' or ', ' ya ', ' या '][i]);

const T = {
  greet: () => ['Hello! How can I help you?', 'Namaste! Main aapki kaise madad kar sakti hoon?', 'नमस्ते! मैं आपकी कैसे मदद कर सकती हूँ?'],
  askPhone: () => ['Sure. Please tell me your registered 10-digit phone number.', 'Zaroor. Apna registered 10 digit phone number bataiye.', 'ज़रूर। अपना रजिस्टर्ड दस अंकों का फ़ोन नंबर बताइए।'],
  phoneBad: () => ['I could not find that number. Please say the 10 digits again.', 'Ye number nahi mila. Kripya 10 digit phir se bataiye.', 'यह नंबर नहीं मिला। कृपया दस अंक फिर से बताइए।'],
  askDigits: () => ['To verify you, please tell me the last 4 digits of any order.', 'Verify karne ke liye, kisi bhi order ke aakhri 4 digit bataiye.', 'वेरिफ़ाई करने के लिए, किसी भी ऑर्डर के आख़िरी चार अंक बताइए।'],
  digitsBad: () => ['Those digits do not match. Please try once more.', 'Ye digit match nahi hue. Ek baar phir bataiye.', 'ये अंक मैच नहीं हुए। एक बार फिर बताइए।'],
  verified: (d) => [`Thank you, ${d.name}. What do you need help with?`, `Dhanyavaad, ${d.name} ji. Kis cheez mein madad chahiye?`, 'धन्यवाद जी। किस चीज़ में मदद चाहिए?'],
  which: (d) => [`You have ${d.orders.length} orders. ${cap(list(d.orders, 0))}?`, `Aapke ${d.orders.length} orders hain. ${cap(list(d.orders, 1))}?`, `आपके ${d.orders.length} ऑर्डर हैं। ${list(d.orders, 2)}?`],
  shipped: (d) => { const w = when(d.o.etaDays); return more([`Your ${d.o.item.en} has shipped and should arrive ${w[0]}.`, `Aapka ${d.o.item.hing} order bhej diya gaya hai, ${w[1]} pahunch jayega.`, `आपका ${d.o.item.hi} ऑर्डर भेज दिया गया है, ${w[2]} पहुँच जाएगा।`]); },
  out: (d) => more([`Your ${d.o.item.en} is out for delivery and should arrive today.`, `Aapka ${d.o.item.hing} order delivery ke liye nikal chuka hai, aaj pahunch jayega.`, `आपका ${d.o.item.hi} ऑर्डर डिलीवरी के लिए निकल चुका है, आज पहुँच जाएगा।`]),
  delivered: (d) => more([`Your ${d.o.item.en} order was delivered ${d.o.deliveredDaysAgo} days ago.`, `Aapka ${d.o.item.hing} order ${d.o.deliveredDaysAgo} din pehle deliver ho gaya tha.`, `आपका ${d.o.item.hi} ऑर्डर ${d.o.deliveredDaysAgo} दिन पहले डिलीवर हो गया था।`]),
  returnPicked: (d) => more([`Your ${d.o.item.en} return was picked up. The refund should arrive in about ${d.r.refundDays} days.`, `Aapka ${d.o.item.hing} return pickup ho gaya hai. Refund lagbhag ${d.r.refundDays} din mein aa jayega.`, `आपका ${d.o.item.hi} रिटर्न पिकअप हो गया है। रिफ़ंड लगभग ${d.r.refundDays} दिन में आ जाएगा।`]),
  returnScheduled: (d) => more([`Your ${d.o.item.en} return is open. Pickup is tomorrow, 10 am to 6 pm.`, `Aapka ${d.o.item.hing} return shuru ho chuka hai. Pickup kal 10 se 6 baje.`, `आपका ${d.o.item.hi} रिटर्न शुरू हो चुका है। पिकअप कल दस से छह बजे।`]),
  noReturn: (d) => more([`There is no return open for the ${d.o.item.en}.`, `${cap(d.o.item.hing)} ka koi return shuru nahi hua hai.`, `${d.o.item.hi} का कोई रिटर्न शुरू नहीं हुआ है।`]),
  notDelivered: (d) => more([`The ${d.o.item.en} has not been delivered yet, so a return can start only after delivery.`, `${cap(d.o.item.hing)} abhi deliver nahi hua, return delivery ke baad hi shuru hoga.`, `${d.o.item.hi} अभी डिलीवर नहीं हुआ, रिटर्न डिलीवरी के बाद ही शुरू होगा।`]),
  tooLate: (d) => more([`The ${d.days}-day return window for the ${d.o.item.en} has closed, so I cannot start a return.`, `${cap(d.o.item.hing)} ki ${d.days} din ki return window khatam ho gayi hai, isliye return nahi ho sakta.`, `${d.o.item.hi} की ${d.days} दिन की रिटर्न अवधि ख़त्म हो गई है, इसलिए रिटर्न नहीं हो सकता।`]),
  askReason: (d) => [`Why would you like to return the ${d.o.item.en}?`, `${cap(d.o.item.hing)} kyun return karna chahte hain?`, `${d.o.item.hi} क्यों रिटर्न करना चाहते हैं?`],
  confirm: (d) => { const r = REASON[d.reason]; return [`${cap(d.o.item.en)}, reason: ${r[0]}. Shall I start the return?`, `${cap(d.o.item.hing)}, reason: ${r[1]}. Kya main return shuru karoon?`, `${d.o.item.hi}, वजह: ${r[2]}। क्या मैं रिटर्न शुरू करूँ?`]; },
  unclear: () => ['I need a clear yes or no. Shall I start the return?', 'Mujhe saaf haan ya nahi chahiye. Kya main return shuru karoon?', 'मुझे साफ़ हाँ या नहीं चाहिए। क्या मैं रिटर्न शुरू करूँ?'],
  started: () => more(['Your return is started. Pickup is tomorrow, 10 am to 6 pm.', 'Return shuru ho gaya. Pickup kal 10 se 6 baje.', 'रिटर्न शुरू हो गया। पिकअप कल दस से छह बजे।']),
  declined: () => more(['Okay, I have not started the return.', 'Theek hai, maine return shuru nahi kiya.', 'ठीक है, मैंने रिटर्न शुरू नहीं किया।']),
  pii: () => more(['For your safety I cannot read out address or payment details.', 'Aapki suraksha ke liye main address ya payment details nahi bata sakti.', 'आपकी सुरक्षा के लिए मैं पता या पेमेंट की जानकारी नहीं बता सकती।']),
  retry: () => ['Sorry, I did not get that. Is it about order status or a return?', 'Maaf kijiye, samajh nahi aaya. Order status chahiye ya return?', 'माफ़ कीजिए, समझ नहीं आया। ऑर्डर स्टेटस चाहिए या रिटर्न?'],
  handoff: () => ['I am connecting you to a support person. I have shared the details, so you need not repeat them.', 'Main aapko hamare support agent se jod rahi hoon. Maine unhe saari baat bata di hai.', 'मैं आपको हमारे सपोर्ट एजेंट से जोड़ रही हूँ। मैंने उन्हें सारी बात बता दी है।'],
  bye: () => ['Thank you for calling. Have a good day!', 'Call karne ke liye dhanyavaad. Aapka din shubh ho!', 'कॉल करने के लिए धन्यवाद। आपका दिन शुभ हो!'],
};
function cap(s) { return s[0].toUpperCase() + s.slice(1); }
export function reply(key, lang, data = {}) {
  const [en, hing, hi] = T[key](data);
  return { text: { en, hing, hi }[lang], speech: lang === 'en' ? en : hi, speechLang: lang === 'en' ? 'en-IN' : 'hi-IN' };
}
