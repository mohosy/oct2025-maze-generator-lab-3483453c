const canvas = document.getElementById("maze");
const ctx = canvas.getContext("2d");

const rowsEl = document.getElementById("rows");
const colsEl = document.getElementById("cols");
const generateBtn = document.getElementById("generate");
const solveBtn = document.getElementById("solve");
const resetBtn = document.getElementById("reset");
const statusEl = document.getElementById("status");

let rows = 22;
let cols = 32;
let cellSize = 18;
let grid = [];
let path = [];

function initGrid() {
  grid = [];
  for (let r = 0; r < rows; r += 1) {
    const row = [];
    for (let c = 0; c < cols; c += 1) {
      row.push({
        r,
        c,
        visited: false,
        walls: { top: true, right: true, bottom: true, left: true }
      });
    }
    grid.push(row);
  }
  path = [];
}

function getCell(r, c) {
  if (r < 0 || c < 0 || r >= rows || c >= cols) return null;
  return grid[r][c];
}

function unvisitedNeighbors(cell) {
  const out = [];
  const dirs = [
    { dr: -1, dc: 0, wall: "top", opp: "bottom" },
    { dr: 0, dc: 1, wall: "right", opp: "left" },
    { dr: 1, dc: 0, wall: "bottom", opp: "top" },
    { dr: 0, dc: -1, wall: "left", opp: "right" }
  ];

  for (const d of dirs) {
    const nb = getCell(cell.r + d.dr, cell.c + d.dc);
    if (nb && !nb.visited) {
      out.push({ cell: nb, wall: d.wall, opp: d.opp });
    }
  }
  return out;
}

function generateMaze() {
  rows = clamp(Number(rowsEl.value), 8, 50, 22);
  cols = clamp(Number(colsEl.value), 8, 60, 32);

  cellSize = Math.max(8, Math.floor(Math.min(canvas.width / cols, canvas.height / rows)));

  initGrid();

  const start = grid[0][0];
  start.visited = true;
  const stack = [start];

  while (stack.length) {
    const cur = stack[stack.length - 1];
    const neighbors = unvisitedNeighbors(cur);

    if (!neighbors.length) {
      stack.pop();
      continue;
    }

    const pick = neighbors[Math.floor(Math.random() * neighbors.length)];
    cur.walls[pick.wall] = false;
    pick.cell.walls[pick.opp] = false;
    pick.cell.visited = true;
    stack.push(pick.cell);
  }

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      grid[r][c].visited = false;
    }
  }

  path = [];
  draw();
  setStatus(`Generated ${rows}x${cols} maze.`);
}

function neighborsByOpenWalls(cell) {
  const out = [];
  const checks = [
    { dr: -1, dc: 0, wall: "top" },
    { dr: 0, dc: 1, wall: "right" },
    { dr: 1, dc: 0, wall: "bottom" },
    { dr: 0, dc: -1, wall: "left" }
  ];

  for (const d of checks) {
    if (!cell.walls[d.wall]) {
      const nb = getCell(cell.r + d.dr, cell.c + d.dc);
      if (nb) out.push(nb);
    }
  }

  return out;
}

function solveMaze() {
  if (!grid.length) return;

  const start = grid[0][0];
  const goal = grid[rows - 1][cols - 1];

  const q = [start];
  const seen = new Set([key(start)]);
  const parent = new Map();

  while (q.length) {
    const cur = q.shift();
    if (cur === goal) break;

    for (const nb of neighborsByOpenWalls(cur)) {
      const k = key(nb);
      if (seen.has(k)) continue;
      seen.add(k);
      parent.set(k, cur);
      q.push(nb);
    }
  }

  path = [];
  let cur = goal;
  while (cur && cur !== start) {
    path.push(cur);
    cur = parent.get(key(cur));
  }

  if (!cur) {
    path = [];
    setStatus("No path found.");
  } else {
    path.push(start);
    path.reverse();
    setStatus(`Solved. Path length: ${path.length - 1} steps.`);
  }

  draw();
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const x0 = Math.floor((canvas.width - cols * cellSize) / 2);
  const y0 = Math.floor((canvas.height - rows * cellSize) / 2);

  if (path.length) {
    ctx.fillStyle = "rgba(52, 211, 153, 0.35)";
    for (const p of path) {
      ctx.fillRect(x0 + p.c * cellSize + 2, y0 + p.r * cellSize + 2, cellSize - 4, cellSize - 4);
    }
  }

  ctx.fillStyle = "#86efac";
  ctx.fillRect(x0 + 2, y0 + 2, cellSize - 4, cellSize - 4);
  ctx.fillStyle = "#fca5a5";
  ctx.fillRect(x0 + (cols - 1) * cellSize + 2, y0 + (rows - 1) * cellSize + 2, cellSize - 4, cellSize - 4);

  ctx.strokeStyle = "#dbeafe";
  ctx.lineWidth = 2;

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cell = grid[r][c];
      const x = x0 + c * cellSize;
      const y = y0 + r * cellSize;

      if (cell.walls.top) line(x, y, x + cellSize, y);
      if (cell.walls.right) line(x + cellSize, y, x + cellSize, y + cellSize);
      if (cell.walls.bottom) line(x, y + cellSize, x + cellSize, y + cellSize);
      if (cell.walls.left) line(x, y, x, y + cellSize);
    }
  }
}

function line(x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function key(cell) {
  return `${cell.r},${cell.c}`;
}

function setStatus(text) {
  statusEl.textContent = text;
}

function clamp(value, min, max, fallback) {
  if (!Number.isFinite(value)) return fallback;
  if (value < min) return min;
  if (value > max) return max;
  return Math.floor(value);
}

generateBtn.addEventListener("click", generateMaze);
solveBtn.addEventListener("click", solveMaze);
resetBtn.addEventListener("click", () => {
  path = [];
  draw();
  setStatus("Path cleared.");
});

generateMaze();
