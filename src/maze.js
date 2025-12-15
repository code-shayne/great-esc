
export default function generateMaze(width = 25, height = 25) {
  const cellsW = Math.max(1, Math.floor((width - 1) / 2));
  const cellsH = Math.max(1, Math.floor((height - 1) / 2));
  const W = cellsW * 2 + 1;
  const H = cellsH * 2 + 1;

  const grid = Array.from({ length: H }, () => Array.from({ length: W }, () => 1));
  const visited = Array.from({ length: cellsH }, () => Array.from({ length: cellsW }, () => false));
  const stack = [];

  function cellToCoord(cx, cy) {
    return { x: cx * 2 + 1, y: cy * 2 + 1 };
  }

  const startX = Math.floor(Math.random() * cellsW);
  const startY = Math.floor(Math.random() * cellsH);

  visited[startY][startX] = true;
  stack.push({ x: startX, y: startY });

  const sc = cellToCoord(startX, startY);
  grid[sc.y][sc.x] = 0;

  const dirs = [
    { dx: 0, dy: -1 },
    { dx: 1, dy: 0 },
    { dx: 0, dy: 1 },
    { dx: -1, dy: 0 },
  ];

  while (stack.length) {
    const current = stack[stack.length - 1];
    const { x: cx, y: cy } = current;

    const neighbors = [];
    for (const d of dirs) {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      if (ny >= 0 && ny < cellsH && nx >= 0 && nx < cellsW && !visited[ny][nx]) {
        neighbors.push({ x: nx, y: ny });
      }
    }

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const n = neighbors[Math.floor(Math.random() * neighbors.length)];
      visited[n.y][n.x] = true;

      const ccoord = cellToCoord(cx, cy);
      const ncoord = cellToCoord(n.x, n.y);
      const betweenX = (ccoord.x + ncoord.x) / 2;
      const betweenY = (ccoord.y + ncoord.y) / 2;

      grid[ncoord.y][ncoord.x] = 0;
      grid[betweenY][betweenX] = 0;

      stack.push({ x: n.x, y: n.y });
    }
  }
  // carve entrance (top) and exit (bottom) aligned to visited border cells
  const topCandidates = [];
  for (let cx = 0; cx < cellsW; cx++) {
    if (visited[0] && visited[0][cx]) topCandidates.push(cx);
  }
  let entranceCellX = topCandidates.length ? topCandidates[Math.floor(Math.random() * topCandidates.length)] : startX;
  const entranceCoord = cellToCoord(entranceCellX, 0);
  grid[entranceCoord.y][entranceCoord.x] = 0;
  grid[0][entranceCoord.x] = 0;

  const bottomCandidates = [];
  for (let cx = 0; cx < cellsW; cx++) {
    if (visited[cellsH - 1] && visited[cellsH - 1][cx]) bottomCandidates.push(cx);
  }
  let exitCellX = bottomCandidates.length ? bottomCandidates[Math.floor(Math.random() * bottomCandidates.length)] : startX;
  const exitCoord = cellToCoord(exitCellX, cellsH - 1);
  grid[exitCoord.y][exitCoord.x] = 0;
  grid[H - 1][exitCoord.x] = 0;

  // return grid plus interior entrance/exit coordinates 
  return {
    grid,
    entrance: { x: entranceCoord.x, y: entranceCoord.y },
    exit: { x: exitCoord.x, y: exitCoord.y },
  };
}