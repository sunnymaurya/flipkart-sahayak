# Flipkart Sahayak

Concept prototype of a Hindi and English voice support agent. It checks orders, checks returns, starts a return after a clear yes, and hands everything else to a person. A trace panel shows every tool call.

Not affiliated with Flipkart. All customers and orders are made up.

## Run it

```bash
npm start
```

Open http://localhost:8080. Use Chrome or Edge for the mic. There is nothing to install or build, and no API key.

```bash
npm test
```

## How it works

| File | Role |
| --- | --- |
| `js/nlu.js` | Rule-based intents, languages, reasons and spoken digits |
| `js/agent.js` | Conversation flow, guardrails and handoffs |
| `js/tools.js` | The five tools; `start_return` refuses to run without confirmation |
| `js/replies.js` | Replies in English, Hinglish and Devanagari |
| `js/evals.js`, `data/evals.json` | Scripted calls, scored in the page and by `npm test` |
| `data/orders.json` | 3 customers and 6 orders |

Speech uses the browser's Web Speech API. In Chrome, speech recognition sends audio to Google's service.

## Limits

- The agent uses rules, not a language model. GitHub Pages is static, so an API key could not be kept secret there. To use an LLM, put it behind a small server and keep `tools.js` as is.
- The evals were written alongside the rules. They catch regressions; they do not measure accuracy on real callers.
- Data resets with each new call.
