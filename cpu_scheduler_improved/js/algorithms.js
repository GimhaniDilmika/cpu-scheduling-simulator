/**
 * algorithms.js
 * CPU Scheduling Algorithms — EC 6110 Task 01
 * All algorithms return: { gantt: [...], results: [...] }
 *
 * gantt item  : { pid, color, start, end }
 * result item : { pid, color, arrival, burst, priority,
 *                 start, finish, waiting, turnaround, response }
 */

/* ─────────────────────────────────────────────────────────────
   1. FIRST COME FIRST SERVED (FCFS)
   Non-preemptive. Processes run in arrival order.
───────────────────────────────────────────────────────────── */
function fcfs(procs) {
  const ps = procs
    .map(p => ({ ...p }))
    .sort((a, b) => a.arrival - b.arrival);

  let t = 0;
  const gantt = [], results = [];

  for (const p of ps) {
    if (t < p.arrival) t = p.arrival;       // CPU idle gap
    const start = t;
    t += p.burst;
    gantt.push({ pid: p.pid, color: p.color, start, end: t });
    results.push({
      ...p,
      start,
      finish:     t,
      waiting:    start - p.arrival,
      turnaround: t - p.arrival,
      response:   start - p.arrival
    });
  }

  return { gantt, results };
}

/* ─────────────────────────────────────────────────────────────
   2. ROUND ROBIN (RR)
   Preemptive time-sharing. Each process gets q time units.
───────────────────────────────────────────────────────────── */
function roundRobin(procs, quantum) {
  const ps = procs
    .map((p, i) => ({ ...p, remaining: p.burst, id: i, firstRun: -1 }))
    .sort((a, b) => a.arrival - b.arrival);

  let t = 0, arrived = 0;
  const queue = [], gantt = [], finishData = {};

  // Seed initial arrivals
  while (arrived < ps.length && ps[arrived].arrival <= t) {
    queue.push(ps[arrived++]);
  }

  while (queue.length > 0 || arrived < ps.length) {
    // Idle gap
    if (queue.length === 0) {
      t = ps[arrived].arrival;
      while (arrived < ps.length && ps[arrived].arrival <= t) {
        queue.push(ps[arrived++]);
      }
    }

    const p = queue.shift();
    if (p.firstRun === -1) p.firstRun = t;

    const exec = Math.min(quantum, p.remaining);
    gantt.push({ pid: p.pid, color: p.color, start: t, end: t + exec });
    t += exec;
    p.remaining -= exec;

    // Enqueue new arrivals before re-adding current (correct RR order)
    while (arrived < ps.length && ps[arrived].arrival <= t) {
      queue.push(ps[arrived++]);
    }

    if (p.remaining > 0) {
      queue.push(p);
    } else {
      finishData[p.id] = {
        finish:     t,
        turnaround: t - p.arrival,
        waiting:    t - p.arrival - p.burst,
        response:   p.firstRun - p.arrival
      };
    }
  }

  const results = ps.map(p => ({ ...p, ...finishData[p.id], start: p.firstRun }));
  return { gantt, results };
}

/* ─────────────────────────────────────────────────────────────
   3. SHORTEST PROCESS NEXT (SPN) — also called SJF
   Non-preemptive. Among ready processes, pick shortest burst.
───────────────────────────────────────────────────────────── */
function spn(procs) {
  const ps = procs.map(p => ({ ...p, done: false }));
  let t = 0;
  const gantt = [], results = [];
  const total = ps.length;

  while (results.length < total) {
    const ready = ps.filter(p => !p.done && p.arrival <= t);

    if (ready.length === 0) {
      // Jump to next arrival
      t = Math.min(...ps.filter(p => !p.done).map(p => p.arrival));
      continue;
    }

    // Sort by burst, then arrival as tie-break
    ready.sort((a, b) => a.burst - b.burst || a.arrival - b.arrival);
    const p = ready[0];
    const start = t;
    t += p.burst;
    p.done = true;

    gantt.push({ pid: p.pid, color: p.color, start, end: t });
    results.push({
      ...p,
      start,
      finish:     t,
      waiting:    start - p.arrival,
      turnaround: t - p.arrival,
      response:   start - p.arrival
    });
  }

  return { gantt, results };
}

/* ─────────────────────────────────────────────────────────────
   4. SHORTEST REMAINING TIME NEXT (SRTN)
   Preemptive SJF. At every tick, run the process with the
   smallest remaining burst time.
───────────────────────────────────────────────────────────── */
function srtn(procs) {
  const ps = procs.map((p, i) => ({
    ...p, remaining: p.burst, done: false, id: i, firstRun: -1
  }));

  let t = 0;
  const rawGantt = [];
  const finishData = {};
  const total = ps.length;

  // Run tick-by-tick until all done
  while (Object.keys(finishData).length < total) {
    const ready = ps.filter(p => !p.done && p.arrival <= t);

    if (ready.length === 0) {
      t = Math.min(...ps.filter(p => !p.done).map(p => p.arrival));
      continue;
    }

    ready.sort((a, b) => a.remaining - b.remaining || a.arrival - b.arrival);
    const p = ready[0];

    if (p.firstRun === -1) p.firstRun = t;
    rawGantt.push({ pid: p.pid, color: p.color, start: t, end: t + 1 });
    p.remaining--;
    t++;

    if (p.remaining === 0) {
      p.done = true;
      finishData[p.id] = {
        finish:     t,
        turnaround: t - p.arrival,
        waiting:    t - p.arrival - p.burst,
        response:   p.firstRun - p.arrival
      };
    }
  }

  // Merge consecutive same-process gantt blocks
  const gantt = mergeGantt(rawGantt);
  const results = ps.map(p => ({ ...p, ...finishData[p.id], start: p.firstRun }));

  return { gantt, results };
}

/* ─────────────────────────────────────────────────────────────
   5. PRIORITY SCHEDULING (non-preemptive)
   Among ready processes, pick the one with the lowest
   priority number (1 = highest priority).
───────────────────────────────────────────────────────────── */
function priorityScheduling(procs) {
  const ps = procs.map(p => ({ ...p, done: false }));
  let t = 0;
  const gantt = [], results = [];
  const total = ps.length;

  while (results.length < total) {
    const ready = ps.filter(p => !p.done && p.arrival <= t);

    if (ready.length === 0) {
      t = Math.min(...ps.filter(p => !p.done).map(p => p.arrival));
      continue;
    }

    // Lower number = higher priority; use arrival as tie-break
    ready.sort((a, b) => a.priority - b.priority || a.arrival - b.arrival);
    const p = ready[0];
    const start = t;
    t += p.burst;
    p.done = true;

    gantt.push({ pid: p.pid, color: p.color, start, end: t });
    results.push({
      ...p,
      start,
      finish:     t,
      waiting:    start - p.arrival,
      turnaround: t - p.arrival,
      response:   start - p.arrival
    });
  }

  return { gantt, results };
}

/* ─────────────────────────────────────────────────────────────
   HELPERS
───────────────────────────────────────────────────────────── */

/** Merge consecutive gantt blocks with the same pid */
function mergeGantt(raw) {
  const merged = [];
  for (const b of raw) {
    const last = merged[merged.length - 1];
    if (last && last.pid === b.pid && last.end === b.start) {
      last.end = b.end;
    } else {
      merged.push({ ...b });
    }
  }
  return merged;
}

/** Average waiting time */
function avgWT(results) {
  return (results.reduce((s, r) => s + r.waiting, 0) / results.length).toFixed(2);
}

/** Average turnaround time */
function avgTAT(results) {
  return (results.reduce((s, r) => s + r.turnaround, 0) / results.length).toFixed(2);
}

/** Average response time */
function avgRT(results) {
  return (results.reduce((s, r) => s + r.response, 0) / results.length).toFixed(2);
}

/** Dispatcher — run the chosen algorithm by key */
function runAlgorithm(key, procs, quantum) {
  switch (key) {
    case 'FCFS': return fcfs(procs);
    case 'RR':   return roundRobin(procs, quantum);
    case 'SPN':  return spn(procs);
    case 'SRTN': return srtn(procs);
    case 'PS':   return priorityScheduling(procs);
    default:     throw new Error('Unknown algorithm: ' + key);
  }
}
