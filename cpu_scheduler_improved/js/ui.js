/**
 * ui.js
 * DOM rendering helpers for the CPU Scheduling Simulator
 */

const PROCESS_COLORS = [
  '#00d4ff', '#7c3aed', '#ff6b35', '#10b981',
  '#f59e0b', '#ec4899', '#06b6d4', '#84cc16',
  '#f97316', '#8b5cf6'
];

const ALGO_NAMES = {
  FCFS: 'First Come First Served',
  RR:   'Round Robin',
  SPN:  'Shortest Process Next',
  SRTN: 'Shortest Remaining Time Next'
};

const ALGO_DESC = {
  FCFS: 'Simple queue — first arrived is first served.',
  RR:   'Each process gets a fixed time slice (quantum) in rotation.',
  SPN:  'Non-preemptive — picks the ready process with smallest burst.',
  SRTN: 'Preemptive — always runs the process with least remaining time.'
};

/* ── Gantt Chart ──────────────────────────────── */
function buildGanttHTML(gantt) {
  if (!gantt || gantt.length === 0) return '<p style="color:var(--muted)">No gantt data.</p>';

  const totalTime = gantt[gantt.length - 1].end;
  const scale = Math.max(36, Math.min(110, 700 / totalTime));

  let blocks = '', ticks = '';
  const times = [...new Set(gantt.flatMap(b => [b.start, b.end]))].sort((a, b) => a - b);

  for (const b of gantt) {
    const w = (b.end - b.start) * scale;
    blocks += `
      <div class="gantt-block" style="width:${w}px;background:${b.color};" title="${b.pid}: ${b.start}–${b.end}">
        ${b.pid}
        <div class="tooltip">${b.pid} [${b.start} → ${b.end}]</div>
      </div>`;
  }

  let tickHTML = '';
  for (const tm of times) {
    const pos = tm * scale;
    tickHTML += `<div class="gantt-tick" style="left:${pos}px">${tm}</div>`;
  }

  return `
    <div class="gantt-wrap">
      <div class="gantt-track">${blocks}</div>
      <div class="gantt-timeline" style="position:relative;height:20px;min-width:${totalTime * scale}px">${tickHTML}</div>
    </div>`;
}

/* ── Process Results Table ────────────────────── */
function buildTableHTML(results) {
  const maxWT  = Math.max(...results.map(r => r.waiting));
  const minWT  = Math.min(...results.map(r => r.waiting));
  const maxTAT = Math.max(...results.map(r => r.turnaround));
  const minTAT = Math.min(...results.map(r => r.turnaround));

  let rows = '';
  for (const r of results) {
    const wtClass  = r.waiting    === minWT  ? 'cell-best' : r.waiting    === maxWT  ? 'cell-worst' : '';
    const tatClass = r.turnaround === minTAT ? 'cell-best' : r.turnaround === maxTAT ? 'cell-worst' : '';

    const wtBar  = maxWT  > 0 ? Math.round((r.waiting    / maxWT)  * 60) : 0;
    const tatBar = maxTAT > 0 ? Math.round((r.turnaround / maxTAT) * 60) : 0;

    rows += `
      <tr>
        <td><span class="pid-dot" style="background:${r.color}25;color:${r.color};border:1px solid ${r.color}40">${r.pid}</span></td>
        <td class="num-cell">${r.arrival}</td>
        <td class="num-cell"><span class="burst-pill">${r.burst}</span></td>
        <td class="num-cell">${r.start}</td>
        <td class="num-cell"><strong>${r.finish}</strong></td>
        <td class="bar-cell ${wtClass}">
          <span class="bar-val">${r.waiting}</span>
          <div class="mini-bar-wrap"><div class="mini-bar" style="width:${wtBar}px;background:${r.waiting === minWT ? 'var(--green)' : r.waiting === maxWT ? 'var(--red)' : 'var(--accent)'}"></div></div>
        </td>
        <td class="bar-cell ${tatClass}">
          <span class="bar-val">${r.turnaround}</span>
          <div class="mini-bar-wrap"><div class="mini-bar" style="width:${tatBar}px;background:${r.turnaround === minTAT ? 'var(--green)' : r.turnaround === maxTAT ? 'var(--red)' : 'var(--accent)'}"></div></div>
        </td>
        <td class="num-cell">${r.response}</td>
      </tr>`;
  }

  return `
    <div class="table-legend">
      <span class="legend-item"><span class="legend-dot" style="background:var(--green)"></span>Best</span>
      <span class="legend-item"><span class="legend-dot" style="background:var(--red)"></span>Worst</span>
    </div>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>PID</th><th>Arrival</th><th>Burst</th>
            <th>Start</th><th>Finish</th><th>Waiting ▾</th><th>Turnaround</th><th>Response</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

/* ── Stat Cards ───────────────────────────────── */
function buildStatsHTML(results) {
  const aw = avgWT(results), at = avgTAT(results), ar = avgRT(results);
  const total = results.reduce((s, r) => s + r.burst, 0);
  const span  = results.reduce((mx, r) => Math.max(mx, r.finish), 0)
               - Math.min(...results.map(r => r.arrival));
  const util  = span > 0 ? ((total / span) * 100).toFixed(1) : '100.0';

  return `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Avg Waiting Time</div>
        <div class="stat-value">${aw}</div>
        <div class="stat-unit">time units</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Avg Turnaround</div>
        <div class="stat-value">${at}</div>
        <div class="stat-unit">time units</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Avg Response Time</div>
        <div class="stat-value">${ar}</div>
        <div class="stat-unit">time units</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">CPU Utilization</div>
        <div class="stat-value">${util}<span style="font-size:1rem">%</span></div>
        <div class="stat-unit">estimated</div>
      </div>
    </div>`;
}

/* ── Best / Worst Algorithm Comparison (after single run) ── */
function buildAlgoComparisonHTML(currentKey, procs, quantum) {
  const algoList = [
    { key: 'FCFS', label: 'FCFS' },
    { key: 'RR',   label: `RR (Q=${quantum})` },
    { key: 'SPN',  label: 'SPN' },
    { key: 'SRTN', label: 'SRTN' }
  ];

  const computed = algoList.map(a => {
    const data = runAlgorithm(a.key, procs, quantum);
    return {
      ...a,
      aw: parseFloat(avgWT(data.results)),
      at: parseFloat(avgTAT(data.results)),
      ar: parseFloat(avgRT(data.results))
    };
  });

  computed.sort((a, b) => a.aw - b.aw);
  const best  = computed[0];
  const worst = computed[computed.length - 1];
  const maxWT = worst.aw;

  let cards = '';
  for (let i = 0; i < computed.length; i++) {
    const c = computed[i];
    const isCurrent = c.key === currentKey;
    const isBest    = i === 0;
    const isWorst   = i === computed.length - 1;
    const pct = maxWT > 0 ? Math.round((c.aw / maxWT) * 100) : 100;
    const rank = i + 1;

    let badge = '';
    if (isBest)  badge = `<span class="rank-badge rank-best">★ BEST</span>`;
    else if (isWorst) badge = `<span class="rank-badge rank-worst">↓ WORST</span>`;
    else badge = `<span class="rank-badge rank-mid">#${rank}</span>`;

    const borderStyle = isBest ? 'border-color:var(--green);box-shadow:0 0 18px rgba(16,185,129,0.15)'
                      : isWorst ? 'border-color:var(--red);box-shadow:0 0 18px rgba(239,68,68,0.1)'
                      : isCurrent ? 'border-color:var(--accent)'
                      : '';
    const valColor = isBest ? 'var(--green)' : isWorst ? 'var(--red)' : 'var(--accent)';
    const barColor = isBest ? 'var(--green)' : isWorst ? 'var(--red)' : 'var(--accent)';

    cards += `
      <div class="comp-card ${isCurrent ? 'current-algo' : ''}" style="${borderStyle}">
        ${badge}
        ${isCurrent ? '<div class="current-label">← current</div>' : ''}
        <div class="comp-algo">${c.label}</div>
        <div class="comp-val" style="color:${valColor}">${c.aw}</div>
        <div class="comp-bar-wrap"><div class="comp-bar" style="width:${pct}%;background:${barColor}"></div></div>
        <div class="comp-sub">TAT: ${c.at} · RT: ${c.ar}</div>
      </div>`;
  }

  const suggestion = best.key !== currentKey
    ? `<p style="font-size:0.82rem;color:var(--muted);margin-top:6px;">
        Switch to <strong style="color:var(--green)">${best.label}</strong> to save
        <strong style="color:var(--green)">${(computed.find(c=>c.key===currentKey).aw - best.aw).toFixed(2)}</strong> units avg wait time.
       </p>`
    : `<p style="font-size:0.82rem;color:var(--muted);margin-top:6px;">You're already using the best algorithm for this workload!</p>`;

  return `
    <div class="card">
      <div class="card-title">Algorithm Comparison — Best vs Worst</div>
      <div style="display:flex;gap:12px;margin-bottom:16px;flex-wrap:wrap;">
        <div class="mini-verdict best-verdict">
          <span>🏆 Best</span>
          <strong style="color:var(--green)">${best.label}</strong>
          <span style="color:var(--muted);font-size:0.7rem">WT: ${best.aw}</span>
        </div>
        <div class="mini-verdict worst-verdict">
          <span>⚠ Worst</span>
          <strong style="color:var(--red)">${worst.label}</strong>
          <span style="color:var(--muted);font-size:0.7rem">WT: ${worst.aw}</span>
        </div>
      </div>
      ${suggestion}
      <div class="comparison-grid" style="margin-top:16px;">${cards}</div>
    </div>`;
}

/* ── Single Algorithm View ────────────────────── */
function renderSingle(key, procs, quantum) {
  const data = runAlgorithm(key, procs, quantum);

  let quantumTag = '';
  if (key === 'RR') {
    quantumTag = `<span class="tag tag-yellow">Q = ${quantum}</span>`;
  }

  document.getElementById('content').innerHTML = `
    <div class="results-header">
      <h2>Simulation Results</h2>
      <span class="tag tag-purple">${ALGO_NAMES[key]}</span>
      ${quantumTag}
    </div>

    <div class="card">
      <div class="card-title">Gantt Chart</div>
      ${buildGanttHTML(data.gantt)}
    </div>

    ${buildStatsHTML(data.results)}

    <div class="card">
      <div class="card-title">Process Details</div>
      ${buildTableHTML(data.results)}
    </div>

    ${buildAlgoComparisonHTML(key, procs, quantum)}
  `;
}

/* ── Compare All Algorithms ───────────────────── */
function renderAll(procs, quantum) {
  const algoList = [
    { key: 'FCFS', label: 'FCFS' },
    { key: 'RR',   label: `RR (Q=${quantum})` },
    { key: 'SPN',  label: 'SPN' },
    { key: 'SRTN', label: 'SRTN' }
  ];

  const computed = algoList.map(a => {
    const data = runAlgorithm(a.key, procs, quantum);
    return {
      ...a,
      data,
      aw: parseFloat(avgWT(data.results)),
      at: parseFloat(avgTAT(data.results)),
      ar: parseFloat(avgRT(data.results))
    };
  });

  const best   = computed.reduce((a, b) => a.aw <= b.aw ? a : b);
  const worst  = computed.reduce((a, b) => a.aw >= b.aw ? a : b);
  const maxWT  = Math.max(...computed.map(c => c.aw));

  /* Comparison cards */
  let compCards = '';
  for (const c of computed) {
    const isBest  = c.key === best.key;
    const isWorst = c.key === worst.key;
    const pct = maxWT > 0 ? (c.aw / maxWT * 100) : 100;
    const borderStyle = isBest ? 'border-color:var(--green);box-shadow:0 0 18px rgba(16,185,129,0.15)'
                      : isWorst ? 'border-color:var(--red);box-shadow:0 0 18px rgba(239,68,68,0.1)'
                      : '';
    const barColor = isBest ? 'var(--green)' : isWorst ? 'var(--red)' : 'var(--accent)';
    compCards += `
      <div class="comp-card ${isBest ? 'best' : ''}" style="${borderStyle}">
        ${isBest  ? '<span class="rank-badge rank-best">★ BEST</span>'  : ''}
        ${isWorst && !isBest ? '<span class="rank-badge rank-worst">↓ WORST</span>' : ''}
        <div class="comp-algo">${c.label}</div>
        <div class="comp-val" style="color:${isBest ? 'var(--green)' : isWorst ? 'var(--red)' : 'var(--accent)'}">${c.aw}</div>
        <div class="comp-bar-wrap"><div class="comp-bar" style="width:${pct}%;background:${barColor}"></div></div>
        <div class="comp-sub">TAT: ${c.at} · RT: ${c.ar}</div>
      </div>`;
  }

  /* Summary table */
  const bestFor = { FCFS:'Batch / simple FIFO', RR:'Interactive / fair share', SPN:'Batch non-preemptive', SRTN:'Min wait time' };
  let summaryRows = '';
  for (const c of computed) {
    const isBest  = c.key === best.key;
    const isWorst = c.key === worst.key;
    summaryRows += `
      <tr>
        <td style="font-weight:700;color:${isBest ? 'var(--green)' : isWorst ? 'var(--red)' : 'var(--text)'}">
          ${c.label} ${isBest ? '🏆' : isWorst ? '⚠' : ''}
        </td>
        <td>${c.aw}</td>
        <td>${c.at}</td>
        <td>${c.ar}</td>
        <td style="color:var(--muted);font-size:0.72rem">${bestFor[c.key]}</td>
      </tr>`;
  }

  /* Per-algorithm gantt cards */
  let ganttCards = '';
  for (const c of computed) {
    ganttCards += `
      <div class="card">
        <div class="card-title">${c.label}</div>
        ${buildGanttHTML(c.data.gantt)}
        <div style="display:flex;gap:18px;flex-wrap:wrap;margin-top:12px;">
          <span style="font-size:0.75rem;font-family:'Space Mono',monospace;color:var(--muted)">
            WT: <strong style="color:var(--text)">${c.aw}</strong>
          </span>
          <span style="font-size:0.75rem;font-family:'Space Mono',monospace;color:var(--muted)">
            TAT: <strong style="color:var(--text)">${c.at}</strong>
          </span>
          <span style="font-size:0.75rem;font-family:'Space Mono',monospace;color:var(--muted)">
            RT: <strong style="color:var(--text)">${c.ar}</strong>
          </span>
        </div>
      </div>`;
  }

  document.getElementById('content').innerHTML = `
    <div class="results-header">
      <h2>Algorithm Comparison</h2>
      <span class="tag tag-purple">All 4 Algorithms</span>
      <span class="tag tag-yellow">Q = ${quantum}</span>
    </div>

    <div style="display:flex;gap:12px;flex-wrap:wrap;">
      <div class="mini-verdict best-verdict" style="flex:1;min-width:200px">
        <span>🏆 Best Algorithm</span>
        <strong style="color:var(--green)">${best.label}</strong>
        <span style="color:var(--muted);font-size:0.75rem">Avg WT: ${best.aw} · TAT: ${best.at} · RT: ${best.ar}</span>
      </div>
      <div class="mini-verdict worst-verdict" style="flex:1;min-width:200px">
        <span>⚠ Worst Algorithm</span>
        <strong style="color:var(--red)">${worst.label}</strong>
        <span style="color:var(--muted);font-size:0.75rem">Avg WT: ${worst.aw} · TAT: ${worst.at} · RT: ${worst.ar}</span>
      </div>
    </div>

    <div class="card">
      <div class="card-title">Avg Waiting Time — All Algorithms</div>
      <div class="comparison-grid">${compCards}</div>
    </div>

    ${ganttCards}

    <div class="card">
      <div class="card-title">Summary Table</div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Algorithm</th><th>Avg WT</th><th>Avg TAT</th><th>Avg RT</th><th>Best For</th>
            </tr>
          </thead>
          <tbody>${summaryRows}</tbody>
        </table>
      </div>
    </div>
  `;
}
