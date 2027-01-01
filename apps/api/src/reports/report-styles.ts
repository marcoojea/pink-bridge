/** Los mismos colores que la web, con las fuentes del sistema: el informe no pide nada a la red. */
const LIGHT =
  "--bg:#ffffff;--raised:#f3f3f5;--text:#111113;--muted:#55555c;--soft:#d0d0d6;--border:#e2e2e6;--accent:#d1005b;";
const DARK =
  "--bg:#111113;--raised:#1e1e21;--text:#f5f5f7;--muted:#b4b4bc;--soft:#3f3f46;--border:#36363b;--accent:#ff7fb0;";

export const REPORT_STYLES = `
    :root { color-scheme: light; ${LIGHT} }
    @media screen and (prefers-color-scheme: dark) { :root { color-scheme: dark; ${DARK} } }
    * { box-sizing: border-box; }
    html { font: 106.25%/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; -webkit-text-size-adjust: 100%; }
    body { margin: 0 auto; max-width: 64rem; padding: 2rem 1.25rem 4rem; color: var(--text); background: var(--bg); overflow-wrap: anywhere; }
    h1, h2, h3 { font-weight: 600; letter-spacing: -0.02em; text-wrap: balance; }
    h1 { max-width: 18ch; margin: 0; font-size: clamp(2rem, 5vw, 3.25rem); line-height: 1.08; letter-spacing: -0.03em; }
    h2 { margin: 0 0 0.75rem; font-size: 1.35rem; line-height: 1.25; }
    h3 { margin: 0; font-size: 1.1875rem; line-height: 1.3; }
    p, dl, dd, ul, ol, figure, pre { margin: 0; }
    a { color: inherit; }
    :focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }
    .brand { font-weight: 600; }
    .muted { color: var(--muted); }
    .intro { padding-bottom: 2.5rem; }
    .intro h1 { margin-top: 2.5rem; }
    .intro h1 ~ p { max-width: 42rem; margin-top: 0.75rem; font-size: 1.1875rem; }
    section { margin-bottom: 3.5rem; }
    section > p { max-width: 42rem; margin-bottom: 1rem; }
    figure + details { margin-top: 1rem; }
    main > details { margin-bottom: 2.5rem; }
    figcaption { margin-bottom: 0.5rem; font-weight: 600; }
    .scroll { max-height: 68rem; overflow: auto; border: 1px solid var(--border); border-radius: 16px; }
    .frame { position: relative; container-type: inline-size; }
    .tablet .scroll { max-width: 40rem; }
    .mobile .scroll { max-width: 24rem; }
    svg { display: block; width: 100%; height: auto; }
    rect { fill: none; stroke: #d1005b; stroke-width: 3; vector-effect: non-scaling-stroke; }
    rect.halo { stroke: #ffffff; stroke-width: 6; }
    .pin { position: absolute; left: var(--x); top: var(--y); display: grid; place-items: center; min-width: 28px; height: 28px; border: 2px solid #ffffff; border-radius: 14px; background: #111113; color: #ffffff; font-size: 0.875rem; font-variant-numeric: tabular-nums; line-height: 1; text-decoration: none; transform: translate(-50%, -50%); print-color-adjust: exact; -webkit-print-color-adjust: exact; }
    p + .keyboard { margin-top: 0.75rem; }
    .keyboard polyline { fill: none; stroke: #111113; stroke-width: 2; stroke-dasharray: 6 4; vector-effect: non-scaling-stroke; }
    .stop circle, .stop rect { fill: #111113; stroke: #ffffff; stroke-width: 2; vector-effect: non-scaling-stroke; }
    .stop.failed rect { fill: #d1005b; }
    .stop text { fill: #ffffff; font-weight: 600; text-anchor: middle; dominant-baseline: central; }
    @container (max-width: 40rem) { .pin { left: var(--sx); top: var(--sy); } }
    .problems { padding: 0; list-style: none; }
    .problem { padding-block: 1.5rem; border-top: 1px solid var(--border); scroll-margin-top: 1rem; }
    .problem:last-child { border-bottom: 1px solid var(--border); }
    .problem > header { display: flex; align-items: center; gap: 1rem; }
    .number { flex: none; display: grid; place-items: center; min-width: 34px; height: 34px; border-radius: 17px; background: var(--text); color: var(--bg); font-variant-numeric: tabular-nums; }
    .problem:target .number { background: var(--accent); }
    .level { color: var(--muted); font-size: 0.9375rem; }
    .level-blocks { color: var(--accent); font-weight: 600; }
    .problem-body { display: grid; gap: 1.125rem; margin-top: 1.125rem; }
    .problem-text { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: 1.125rem; min-width: 0; max-width: 42rem; }
    .crop { align-self: start; max-width: 30rem; overflow: hidden; border: 1px solid var(--border); border-radius: 12px; }
    @media (min-width: 48rem) { .problem-body.with-crop { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 2rem; } }
    .now-fixed { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr)); gap: 10px; }
    .now-fixed > div { padding: 1rem; border-radius: 12px; background: var(--raised); }
    .now-fixed dt { color: var(--muted); font-size: 0.9375rem; }
    .now-fixed dd { margin-top: 4px; font-weight: 600; }
    .now-fixed > .after { background: var(--text); color: var(--bg); }
    .now-fixed > .after dt { color: var(--soft); }
    .notice { padding: 0.75rem 1rem; border-radius: 12px; background: var(--raised); }
    summary { min-height: 44px; padding-block: 10px; font-weight: 600; cursor: pointer; }
    .technical { display: grid; grid-template-columns: minmax(0, 1fr); gap: 0.75rem; padding-bottom: 1rem; font-size: 0.9375rem; }
    .technical ul, .limits { display: grid; gap: 0.5rem; padding-left: 1.25rem; }
    .facts > div { display: flex; flex-wrap: wrap; gap: 0 0.5rem; }
    .facts dt { color: var(--muted); }
    pre { padding: 0.75rem; border-radius: 8px; background: var(--raised); white-space: pre-wrap; }
    li > pre { margin-top: 0.5rem; }
    code { font: 0.875em/1.5 ui-monospace, Menlo, Consolas, monospace; }
    .criteria { display: grid; grid-template-columns: minmax(0, 1fr); margin: 1rem 0 0; padding: 0; list-style: none; }
    .criteria > li { padding-block: 0.75rem; border-top: 1px solid var(--border); break-inside: avoid; }
    .criteria p { margin: 0; max-width: 42rem; }
    .criterion-fail { color: var(--accent); font-weight: 600; }
    .criterion-not_checked { color: var(--muted); }
    .criterion-note { white-space: pre-wrap; }
    .limits { max-width: 42rem; }
    @page { size: A4; margin: 16mm; }
    @media print {
      html { font-size: 10.5pt; }
      body { max-width: none; padding: 0; }
      h1 { font-size: 26pt; }
      h2, h3, figcaption, .problem > header { break-after: avoid; }
      .problem, .crop, .now-fixed, figure, .limits li { break-inside: avoid; }
      section { margin-bottom: 2rem; }
      .scroll { max-width: min(100%, var(--print-width)); max-height: none; overflow: visible; border-radius: 0; }
      .number { border: 1.5pt solid var(--text); background: none; color: var(--text); }
      .now-fixed > div, .now-fixed > .after, .notice { border: 1px solid var(--muted); background: none; color: var(--text); }
      .now-fixed > .after dt { color: var(--muted); }
      .problem-body.with-crop { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 1.25rem; }
      details:not([open]) { display: none; }
    }
  `;
