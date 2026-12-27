// The five tools the agent may call. start_return is the only one that changes data, and it
// refuses to run without a confirmation, whatever the conversation layer asks for.
export function createTools(db) {
  const find = (id) => db.orders.find((o) => o.id === id);
  const tools = {
    find_orders: ({ phone }) => {
      const c = db.customers.find((x) => x.phone === phone);
      return c ? { customer: c.name, orders: db.orders.filter((o) => o.customer === c.id).map((o) => o.id) } : { error: 'caller_not_found' };
    },
    get_order_status: ({ order_id }) => {
      const o = find(order_id);
      if (!o) return { error: 'order_not_found' };
      return o.status === 'delivered' ? { status: o.status, delivered_days_ago: o.deliveredDaysAgo } : { status: o.status, eta_days: o.etaDays, courier: o.courier };
    },
    get_return_status: ({ order_id }) => {
      const o = find(order_id);
      if (!o) return { error: 'order_not_found' };
      if (o.return) return { return_id: o.return.id, stage: o.return.stage, refund_days: o.return.refundDays };
      if (o.status !== 'delivered') return { stage: 'none', eligible: false, why: 'not_delivered' };
      if (o.deliveredDaysAgo > db.returnWindowDays) return { stage: 'none', eligible: false, why: 'window_closed' };
      return { stage: 'none', eligible: true, days_left: db.returnWindowDays - o.deliveredDaysAgo };
    },
    start_return: ({ order_id, reason }, { confirmed } = {}) => {
      if (confirmed !== true) return { error: 'confirmation_required' };
      const check = tools.get_return_status({ order_id });
      if (!check.eligible) return { error: 'not_eligible' };
      const o = find(order_id);
      o.return = { id: `RET-${2200 + Number(order_id.slice(-2)) % 100}`, stage: 'pickup_scheduled', reason };
      return { return_id: o.return.id, stage: o.return.stage };
    },
    handoff_to_human: ({ summary }) => ({ queued: Boolean(summary) }),
  };
  return tools;
}
