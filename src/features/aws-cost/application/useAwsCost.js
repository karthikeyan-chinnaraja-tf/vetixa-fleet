// useAwsCost.js — joins each org's cost with its plan price and works out the margin.
import {awsCostRepository} from "../infrastructure/aws-cost.repository.js";
import {PLAN_LIMITS} from "../../../shared/domain/plans.js";
import {totalCost, marginPct, marginState, inr} from "../domain/aws-cost.rules.js";

export function useAwsCost() {
  const {orgs, SERVICES, BUDGET, MOVERS} = awsCostRepository.load();
  const rows = orgs.map(o => {
    const price = PLAN_LIMITS[o.plan].net;
    const cost = totalCost(o.cost);
    const pct = marginPct(price, cost);
    return {...o, price, total: cost, pct, state: marginState(pct)};
  }).sort((a, b) => a.pct - b.pct);
  const spend = SERVICES.reduce((a, s) => a + s.amount, 0);
  const revenue = rows.reduce((a, r) => a + r.price, 0);
  const allocated = rows.reduce((a, r) => a + r.total, 0);
  const kpis = [
    {label: "Spend this month", value: inr(spend), sub: "AWS plus messaging providers", tone: "idle"},
    {label: "Forecast", value: "₹1,31,000", sub: "94% of the budget", tone: "warn"},
    {label: "Margin · orgs shown", value: String(marginPct(revenue, allocated)), unit: "%", sub: "plan price against allocated cost", tone: "ok"},
    {label: "Thin or loss", value: String(rows.filter(r => r.state.tone !== "ok").length), sub: "orgs under 40% margin", tone: "warn"},
  ];
  const sets = {all: rows, thin: rows.filter(r => r.state.tone !== "ok")};
  return {kpis, sets, services: SERVICES, spend, budget: BUDGET, movers: MOVERS};
}
