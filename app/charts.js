/* Hand-rolled SVG charts for Hearth Ledger: a donut for category share,
   horizontal bars for spending by category, and grouped bars for the
   October-versus-November comparison. No libraries, no network, just SVG. */

export function donutChart(parts, size) {
  const s = size || 190;
  const r = 68;
  const cx = s / 2;
  const cy = s / 2;
  const circ = 2 * Math.PI * r;
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  let offset = 0;
  const rings = parts
    .filter((p) => p.value > 0)
    .map((p) => {
      const frac = total > 0 ? p.value / total : 0;
      const len = frac * circ;
      const seg =
        '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + p.color +
        '" stroke-width="30" stroke-dasharray="' + len.toFixed(2) + " " + (circ - len).toFixed(2) +
        '" stroke-dashoffset="' + (-offset).toFixed(2) + '" transform="rotate(-90 ' + cx + " " + cy + ')" />';
      offset += len;
      return seg;
    })
    .join("");
  const centre =
    '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" class="donut-total">$' +
    Math.round(total).toLocaleString("en-US") +
    '</text><text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" class="donut-note">spent in month</text>';
  return '<svg class="donut" viewBox="0 0 ' + s + " " + s + '" role="img" aria-label="Spending by category">' + rings + centre + "</svg>";
}

export function hbarChart(items, maxValue, showShare) {
  const max = maxValue || Math.max.apply(null, items.map((i) => i.value).concat([1]));
  const total = items.reduce((sum, i) => sum + i.value, 0);
  const rows = items
    .map((item) => {
      const pct = max > 0 ? Math.round((item.value / max) * 100) : 0;
      const share = total > 0 ? Math.round((item.value / total) * 100) : 0;
      return (
        '<div class="hbar-row"><span class="hbar-label">' + item.label + '</span>' +
        '<span class="hbar-track"><span class="hbar-fill" style="width:' + pct + "%;background:" + item.color + '"></span></span>' +
        '<span class="hbar-value">$' + Math.round(item.value).toLocaleString("en-US") + (showShare ? " · " + share + "%" : "") + "</span></div>"
      );
    })
    .join("");
  return '<div class="hbar-chart">' + rows + "</div>";
}

/* Progress ring for one savings goal: the filled arc is saved / target,
   the centre reads the percentage. Values come from the caller, computed
   from the goals in data.js — never typed in. */
export function goalRing(saved, target, color) {
  const s = 190;
  const r = 68;
  const cx = s / 2;
  const cy = s / 2;
  const circ = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
  const len = (pct / 100) * circ;
  return (
    '<svg class="goal-ring" viewBox="0 0 ' + s + " " + s + '" role="img" aria-label="Savings goal ' + pct + ' percent funded">' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="#eee7d8" stroke-width="30" />' +
    '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="none" stroke="' + (color || "#2e6f4e") + '" stroke-width="30" stroke-dasharray="' + len.toFixed(2) + " " + (circ - len).toFixed(2) + '" stroke-dashoffset="0" transform="rotate(-90 ' + cx + " " + cy + ')" />' +
    '<text x="' + cx + '" y="' + (cy - 4) + '" text-anchor="middle" class="ring-pct">' + pct + '%</text>' +
    '<text x="' + cx + '" y="' + (cy + 18) + '" text-anchor="middle" class="ring-note">of goal saved</text>' +
    "</svg>"
  );
}

export function groupedBarChart(groups, seriesA, seriesB, labelA, labelB) {
  const width = 640;
  const height = 260;
  const padLeft = 46;
  const padBottom = 30;
  const padTop = 16;
  const plotW = width - padLeft - 16;
  const plotH = height - padTop - padBottom;
  const all = groups.flatMap((g) => [seriesA[g.id] || 0, seriesB[g.id] || 0]);
  const max = Math.max.apply(null, all.concat([1]));
  const niceMax = Math.ceil(max / 500) * 500;
  const slot = plotW / groups.length;
  const barW = Math.min(26, (slot - 14) / 2);
  const grid = [0, 0.5, 1]
    .map((f) => {
      const y = padTop + plotH - f * plotH;
      const val = Math.round(niceMax * f);
      return (
        '<line x1="' + padLeft + '" y1="' + y + '" x2="' + (width - 16) + '" y2="' + y + '" class="grid-line" />' +
        '<text x="' + (padLeft - 6) + '" y="' + (y + 4) + '" text-anchor="end" class="axis-num">$' + val.toLocaleString("en-US") + "</text>"
      );
    })
    .join("");
  const bars = groups
    .map((g, i) => {
      const x0 = padLeft + i * slot + (slot - barW * 2 - 6) / 2;
      const hA = ((seriesA[g.id] || 0) / niceMax) * plotH;
      const hB = ((seriesB[g.id] || 0) / niceMax) * plotH;
      return (
        '<rect x="' + x0.toFixed(1) + '" y="' + (padTop + plotH - hA).toFixed(1) + '" width="' + barW + '" height="' + hA.toFixed(1) + '" fill="#8a9a8f"><title>' + labelA + ": $" + Math.round(seriesA[g.id] || 0).toLocaleString("en-US") + "</title></rect>" +
        '<rect x="' + (x0 + barW + 6).toFixed(1) + '" y="' + (padTop + plotH - hB).toFixed(1) + '" width="' + barW + '" height="' + hB.toFixed(1) + '" fill="#1f4d3a"><title>' + labelB + ": $" + Math.round(seriesB[g.id] || 0).toLocaleString("en-US") + "</title></rect>" +
        '<text x="' + (padLeft + i * slot + slot / 2).toFixed(1) + '" y="' + (height - 8) + '" text-anchor="middle" class="axis-label">' + g.label + "</text>"
      );
    })
    .join("");
  const legend =
    '<g class="chart-legend"><rect x="' + padLeft + '" y="0" width="12" height="12" fill="#8a9a8f" /><text x="' + (padLeft + 18) + '" y="10" class="axis-label">' + labelA +
    '</text><rect x="' + (padLeft + 110) + '" y="0" width="12" height="12" fill="#1f4d3a" /><text x="' + (padLeft + 128) + '" y="10" class="axis-label">' + labelB + "</text></g>";
  return '<svg class="grouped-bars" viewBox="0 0 ' + width + " " + height + '" role="img" aria-label="October versus November spending">' + legend + grid + bars + "</svg>";
}
