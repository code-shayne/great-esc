
import './App.css';
import { useRef, useState, useEffect, useCallback } from 'react';
import generateMaze from './maze';

function App() {
  const canvasRef = useRef(null);
  const cellSize = 16;
  const [grid, setGrid] = useState(null);
  const [entrance, setEntrance] = useState(null);
  const [exitCell, setExitCell] = useState(null);
  const [player, setPlayer] = useState(null); 
  const [won, setWon] = useState(false);
  const [showButton, setShowButton] = useState(true);
  const [playerColor, setPlayerColor] = useState('#00bfff');
  const [playerShape, setPlayerShape] = useState('circle');
  const [running, setRunning] = useState(false);
  const [startTime, setStartTime] = useState(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [leaderboard, setLeaderboard] = useState(() => {
    try {
      const raw = localStorage.getItem('maze_leaderboard');
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  });
  function formatTime(ms) {
    if (!ms && ms !== 0) return '--:--.---';
    const total = Math.max(0, Math.round(ms));
    const minutes = Math.floor(total / 60000);
    const seconds = Math.floor((total % 60000) / 1000);
    const millis = total % 1000;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(millis).padStart(3, '0')}`;
  }

  // pick contrasting text color (black/white) for a given hex background
  function contrastTextColor(hex) {
    if (!hex) return '#000';
    const h = hex.replace('#', '');
    const r = parseInt(h.substring(0,2), 16);
    const g = parseInt(h.substring(2,4), 16);
    const b = parseInt(h.substring(4,6), 16);
    // YIQ formula - easy way to tell the shade of a color found online
    const yiq = (r*299 + g*587 + b*114) / 1000;
    return yiq >= 128 ? '#000' : '#fff';
  }

  // timer and appearance states

  function drawStar(ctx, cx, cy, spikes, outerRadius, innerRadius) {
    let rot = Math.PI / 2 * 3;
    let x = cx;
    let y = cy;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.closePath();
    ctx.fill();
  }

  const drawAll = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!grid) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const rows = grid.length;
    const cols = grid[0].length;
    canvas.width = cols * cellSize;
    canvas.height = rows * cellSize;

    // draw walls background
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // draw paths
    ctx.fillStyle = '#fff';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (grid[y][x] === 0) ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }

    // draw entrance (green)
    if (entrance) {
      ctx.fillStyle = 'lime';
      ctx.fillRect(entrance.x * cellSize, entrance.y * cellSize, cellSize, cellSize);
    }

    // draw exit (red)
    if (exitCell) {
      ctx.fillStyle = 'tomato';
      ctx.fillRect(exitCell.x * cellSize, exitCell.y * cellSize, cellSize, cellSize);
    }

    // draw player
    if (player) {
      const cx = player.x * cellSize + cellSize / 2;
      const cy = player.y * cellSize + cellSize / 2;
      const r = Math.max(4, cellSize * 0.4);
      ctx.fillStyle = playerColor || '#00bfff';
      if (playerShape === 'circle') {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      } else if (playerShape === 'square') {
        const size = r * 1.6; // square size
        ctx.fillRect(cx - size / 2, cy - size / 2, size, size);
      } else if (playerShape === 'triangle') {
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx - r, cy + r);
        ctx.lineTo(cx + r, cy + r);
        ctx.closePath();
        ctx.fill();
      } else if (playerShape === 'star') {
        drawStar(ctx, cx, cy, 5, r, r * 0.5);
      }
    }
  }, [grid, entrance, exitCell, player, playerColor]);

  // update timer while running
  useEffect(() => {
    if (!running) return;
    let raf = null;
    const tick = () => {
      setElapsedMs(performance.now() - (startTime || performance.now()));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [running, startTime]);

  useEffect(() => {
    drawAll();
  }, [grid, player, entrance, exitCell, drawAll]);

  const handleGenerate = useCallback(() => {
    setShowButton(false);
    const result = generateMaze(25, 25);
    setGrid(result.grid);
    setEntrance(result.entrance);
    setExitCell(result.exit);
    setPlayer({ x: result.entrance.x, y: result.entrance.y });
    setWon(false);
  }, []);

  useEffect(() => {
    function onKey(e) {
      if (!player || !grid || won) return;
      const key = e.key;
      let dx = 0, dy = 0;
      if (key === 'ArrowUp' || key === 'w' || key === 'W') dy = -1;
      else if (key === 'ArrowDown' || key === 's' || key === 'S') dy = 1;
      else if (key === 'ArrowLeft' || key === 'a' || key === 'A') dx = -1;
      else if (key === 'ArrowRight' || key === 'd' || key === 'D') dx = 1;
      else return;

      e.preventDefault();

      const nx = player.x + dx;
      const ny = player.y + dy;
      if (ny < 0 || ny >= grid.length || nx < 0 || nx >= grid[0].length) return;
      if (grid[ny][nx] === 0) {
        // start timer on first move
        if (!running) {
          setElapsedMs(0);
          setStartTime(performance.now());
          setRunning(true);
        }
        setPlayer({ x: nx, y: ny });
        if (exitCell && nx === exitCell.x && ny === exitCell.y) {
          setWon(true);
          // stop timer and record time
          setRunning(false);
          const finalMs = performance.now() - (startTime || performance.now());

          // record this player's run
          const entry = { time: finalMs, date: new Date().toISOString() };
          const updated = [...leaderboard, entry];
          setLeaderboard(updated);
          try { localStorage.setItem('maze_leaderboard', JSON.stringify(updated)); } catch (e) {}

          // after short delay, generate new maze automatically
          setTimeout(() => {
            handleGenerate();
          }, 700);
        }
      }
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [player, grid, exitCell, won, handleGenerate, leaderboard, startTime]);

  return (
    <div className="App">
      <header className="App-header">
        <h2>THE GREAT Esc</h2>
      </header>

      <div className="body">
        <div className="canvas-wrap">
          {showButton && (
            <button
              className="play overlay-button"
              onClick={handleGenerate}
              style={{ backgroundColor: playerColor, color: contrastTextColor(playerColor), outline: 'none' }}
            >
              Play
            </button>
          )}
          <canvas ref={canvasRef} className="maze-canvas" />
        </div>
        <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', marginLeft: 12}}>
          <div style={{marginTop: 8}}>Use arrow keys or WASD to move</div>

          <div style={{marginTop: 12}}>
            <label style={{display: 'block', marginBottom: 6}}>Player color</label>
            <input type="color" value={playerColor} onChange={e => setPlayerColor(e.target.value)} />
          </div>

          <div style={{marginTop: 12}}>
            <label style={{display: 'block', marginBottom: 6}}>Player shape</label>
            <select value={playerShape} onChange={e => setPlayerShape(e.target.value)}>
              <option value="circle">Circle</option>
              <option value="square">Square</option>
              <option value="triangle">Triangle</option>
              <option value="star">Star</option>
            </select>
          </div>

          <div style={{marginTop: 12}}>
            <strong>Time:</strong>
            <div>{formatTime(elapsedMs)}</div>
          </div>

          <div style={{marginTop: 12, textAlign: 'left'}}>
            <strong>Run history</strong>
            <div style={{marginTop: 6}}>
              <button onClick={() => { setLeaderboard([]); try { localStorage.removeItem('maze_leaderboard'); } catch(e){} }}>Clear history</button>
            </div>
            <ol style={{paddingLeft: 18}}>
              {leaderboard.length === 0 && <li style={{fontStyle: 'italic'}}>No runs yet</li>}
              {[...leaderboard].slice().reverse().map((e, i) => (
                <li key={i}>{formatTime(e.time)} — {new Date(e.date).toLocaleString()}</li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
