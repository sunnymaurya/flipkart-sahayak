import { createAgent } from './agent.js';

const same = (want, got) => Object.entries(want).every(([k, v]) => got[k] === v);

export function runCase(db, c) {
  const agent = createAgent(db, { phone: c.phone ?? null });
  let last, confirmOk = true;
  for (const line of c.say) {
    const wasAsked = agent.state.awaiting === 'confirm';
    const before = agent.calls.length;
    last = agent.send(line) ?? last;
    if (agent.calls.slice(before).some((x) => x.name === 'start_return') && !wasAsked) confirmOk = false;
  }
  const got = agent.calls.filter((x) => x.name !== 'find_orders');
  const names = got.map((x) => x.name);
  const tool = names.join() === c.tools.map((t) => t.name).join();
  const args = tool && c.tools.every((t, i) => same(t.args ?? {}, got[i].args));
  const wantsHandoff = c.tools.some((t) => t.name === 'handoff_to_human');
  return {
    name: c.name, tool, args,
    writes: names.includes('start_return') || c.tools.some((t) => t.name === 'start_return') || c.write === true,
    confirm: confirmOk && names.includes('start_return') === c.tools.some((t) => t.name === 'start_return'),
    wantsHandoff, handoff: names.includes('handoff_to_human') === wantsHandoff,
    lang: agent.state.lang === c.lang, got: names,
  };
}

export function runEvals(db, cases) {
  const rows = cases.map((c) => runCase(db, c));
  const score = (key, list = rows) => ({ pass: list.filter((r) => r[key]).length, total: list.length });
  return { rows, tool: score('tool'), args: score('args'), confirm: score('confirm', rows.filter((r) => r.writes)), handoff: score('handoff'), lang: score('lang') };
}
export const passed = (r) => r.tool && r.args && r.confirm && r.handoff && r.lang;
