# CPU Scheduling Simulator
**EC 6110: Operating Systems — Group Assignment 2026**  


## Task 01 — CPU Scheduling Algorithms

This project implements and compares five CPU scheduling algorithms:

| # | Algorithm | Type |
|---|-----------|------|
| 1 | First Come First Served (FCFS) | Non-preemptive |
| 2 | Round Robin (RR) | Preemptive |
| 3 | Shortest Process Next (SPN / SJF) | Non-preemptive |
| 4 | Shortest Remaining Time Next (SRTN) | Preemptive |
| 5 | Priority Scheduling | Non-preemptive |

---

## Project Structure

```
cpu_scheduler/
├── index.html              ← Main simulator UI
├── README.md
├── css/
│   └── style.css           ← All styles
├── js/
│   ├── algorithms.js       ← Pure algorithm implementations
│   ├── ui.js               ← DOM rendering (Gantt, tables, stats)
│   └── app.js              ← App controller (process management)
└── pages/
    ├── about.html          ← Project info page
    └── algorithms.html     ← Algorithm reference guide
```

---

## How to Run

**No installation required.** Just open `index.html` in any modern browser:

```bash
# Option 1 — directly
open index.html

# Option 2 — local server (optional)
npx serve .
# or
python3 -m http.server 8080
```

---

## Features

- **Add/remove processes** dynamically (PID, Arrival, Burst, Priority)
- **Color-coded Gantt charts** with hover tooltips
- **Per-process metrics**: Start, Finish, Waiting, Turnaround, Response Time
- **Average metrics** + CPU utilization estimate
- **Compare All mode** — runs all 5 algorithms simultaneously
- Automatically identifies and highlights the **best algorithm** (lowest avg WT)
- **Algorithm reference page** with pros/cons and comparison table
- Pre-loaded example dataset

---

## Metrics Explained

| Metric | Formula |
|--------|---------|
| Waiting Time | Start Time − Arrival Time |
| Turnaround Time | Finish Time − Arrival Time |
| Response Time | First CPU Time − Arrival Time |
| CPU Utilization | Total Burst / (Max Finish − Min Arrival) × 100% |

---

## Tech Stack

- **HTML5** · **CSS3** · **Vanilla JavaScript**
- Zero dependencies · Zero build tools
- Google Fonts: Syne + Space Mono

---

*University of Jaffna · Faculty of Engineering · EC 6110 Operating Systems · 2026*
