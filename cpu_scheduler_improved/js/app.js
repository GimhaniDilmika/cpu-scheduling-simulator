/**
 * app.js
 * Application controller — process management & simulation runner
 */

let selectedAlgo = 'FCFS';
let processCount  = 0;

/* ── Process Management ───────────────────────── */

function addProcess(pid, arrival, burst) {
  processCount++;
  const idx   = processCount;
  const color = PROCESS_COLORS[(idx - 1) % PROCESS_COLORS.length];

  const defaultArrival  = arrival  !== undefined ? arrival  : idx - 1;
  const defaultBurst    = burst    !== undefined ? burst    : Math.floor(Math.random() * 7) + 2;

  const row = document.createElement('div');
  row.className = 'process-row';
  row.id = `row_${idx}`;
  row.innerHTML = `
    <input type="text"   id="pid_${idx}"   value="${pid || 'P' + idx}"
           style="border-left:3px solid ${color}" placeholder="P${idx}">
    <input type="number" id="arr_${idx}"   value="${defaultArrival}"   min="0"  placeholder="0">
    <input type="number" id="burst_${idx}" value="${defaultBurst}"     min="1"  placeholder="1">
    <button class="btn btn-danger" onclick="removeProcess(${idx})" title="Remove">×</button>
  `;

  document.getElementById('processRows').appendChild(row);
}

function removeProcess(idx) {
  const row = document.getElementById(`row_${idx}`);
  if (row) {
    row.style.opacity = '0';
    row.style.transform = 'translateX(-8px)';
    row.style.transition = 'all 0.2s';
    setTimeout(() => row.remove(), 200);
  }
}

function getProcesses() {
  const rows = document.querySelectorAll('.process-row');
  return Array.from(rows).map((row, i) => {
    const idx = row.id.replace('row_', '');
    return {
      pid:      document.getElementById(`pid_${idx}`).value.trim()   || `P${i + 1}`,
      arrival:  parseInt(document.getElementById(`arr_${idx}`).value)   || 0,
      burst:    parseInt(document.getElementById(`burst_${idx}`).value) || 1,
      color:    PROCESS_COLORS[i % PROCESS_COLORS.length]
    };
  });
}

/* ── Algorithm Selection ──────────────────────── */

function selectAlgo(key, el) {
  selectedAlgo = key;
  document.querySelectorAll('.algo-pill').forEach(p => p.classList.remove('active'));
  el.classList.add('active');
  document.getElementById('rrGroup').style.display =
    (key === 'RR' || key === 'ALL') ? 'block' : 'none';
}

/* ── Simulation ───────────────────────────────── */

function runSimulation() {
  const procs   = getProcesses();
  const quantum = parseInt(document.getElementById('quantum').value) || 2;

  if (procs.length === 0) {
    alert('Please add at least one process.');
    return;
  }
  if (procs.some(p => p.burst < 1)) {
    alert('Burst time must be at least 1 for every process.');
    return;
  }
  if (quantum < 1) {
    alert('Time quantum must be at least 1.');
    return;
  }

  if (selectedAlgo === 'ALL') {
    renderAll(procs, quantum);
  } else {
    renderSingle(selectedAlgo, procs, quantum);
  }
}

/* ── Presets ──────────────────────────────────── */

function loadExample() {
  clearAll();
  const examples = [
    ['P1', 0, 8],
    ['P2', 1, 4],
    ['P3', 2, 9],
    ['P4', 3, 5],
    ['P5', 4, 2]
  ];
  examples.forEach(([pid, arr, burst]) => addProcess(pid, arr, burst));
}

function clearAll() {
  document.getElementById('processRows').innerHTML = '';
  processCount = 0;
  document.getElementById('content').innerHTML = `
    <div class="placeholder">
      <div class="placeholder-icon">📊</div>
      <h3>No simulation running</h3>
      <p>Add processes on the left and click <strong>Run Simulation</strong></p>
      <button class="btn btn-ghost" onclick="loadExample()" style="margin-top:12px;">Load Example Data</button>
    </div>`;
}

/* ── Init ─────────────────────────────────────── */

document.getElementById('rrGroup').style.display = 'none';
loadExample();
