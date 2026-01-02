import React, { useState, useEffect, useRef, useCallback } from 'react';
import { ArrowLeft, ArrowRight, ArrowDown, RotateCw, Play, Pause, RefreshCw, X, ChevronLeft } from 'lucide-react';

// --- Constants & Helpers ---
const BOARD_WIDTH = 10;
const BOARD_HEIGHT = 20;

const TETROMINOS: Record<string, { shape: number[][], color: string }> = {
  I: { shape: [[0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0], [0, 1, 0, 0]], color: 'bg-cyan-400' },
  J: { shape: [[0, 1, 0], [0, 1, 0], [1, 1, 0]], color: 'bg-blue-500' },
  L: { shape: [[0, 1, 0], [0, 1, 0], [0, 1, 1]], color: 'bg-orange-500' },
  O: { shape: [[1, 1], [1, 1]], color: 'bg-yellow-400' },
  S: { shape: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], color: 'bg-green-500' },
  T: { shape: [[0, 1, 0], [1, 1, 1], [0, 0, 0]], color: 'bg-purple-600' },
  Z: { shape: [[1, 1, 0], [0, 1, 1], [0, 0, 0]], color: 'bg-red-500' },
};

const randomTetromino = () => {
  const keys = Object.keys(TETROMINOS);
  const randKey = keys[Math.floor(Math.random() * keys.length)];
  return TETROMINOS[randKey];
};

// 0: empty cell, 1: occupied cell
// Each cell: [locked(0/1), colorString]
const createStage = () => Array.from(Array(BOARD_HEIGHT), () => Array(BOARD_WIDTH).fill([0, 'clear']));

// --- Hook for Interval ---
function useInterval(callback: () => void, delay: number | null) {
  const savedCallback = useRef<() => void>(() => {});
  useEffect(() => { savedCallback.current = callback; }, [callback]);
  useEffect(() => {
    if (delay !== null) {
      const id = setInterval(() => savedCallback.current(), delay);
      return () => clearInterval(id);
    }
  }, [delay]);
}

const TetrisGame: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [stage, setStage] = useState(createStage());
  const [dropTime, setDropTime] = useState<number | null>(null);
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const [player, setPlayer] = useState({
    pos: { x: 0, y: 0 },
    tetromino: TETROMINOS['I'].shape,
    color: TETROMINOS['I'].color,
    collided: false,
  });

  const checkCollision = (playerPos: {x: number, y: number}, tetromino: number[][], currentStage: any[][]) => {
    for (let y = 0; y < tetromino.length; y += 1) {
      for (let x = 0; x < tetromino[y].length; x += 1) {
        // 1. Check that we're on an actual Tetromino cell
        if (tetromino[y][x] !== 0) {
          if (
            // 2. Check that our move is inside the game areas height (y)
            !currentStage[y + playerPos.y] ||
            // 3. Check that our move is inside the game areas width (x)
            !currentStage[y + playerPos.y][x + playerPos.x] ||
            // 4. Check that the cell isn't set to clear
            currentStage[y + playerPos.y][x + playerPos.x][1] !== 'clear'
          ) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const startGame = () => {
    setStage(createStage());
    setDropTime(1000);
    setScore(0);
    setGameOver(false);
    setIsPlaying(true);
    resetPlayer();
  };

  const resetPlayer = () => {
    const newTetromino = randomTetromino();
    setPlayer({
      pos: { x: BOARD_WIDTH / 2 - 2, y: 0 },
      tetromino: newTetromino.shape,
      color: newTetromino.color,
      collided: false,
    });
    // If collision immediately after reset, game over
    if (checkCollision({ x: BOARD_WIDTH / 2 - 2, y: 0 }, newTetromino.shape, stage)) {
      setGameOver(true);
      setDropTime(null);
      setIsPlaying(false);
    }
  };

  const movePlayer = (dir: number) => {
    if (gameOver || !isPlaying) return;
    if (!checkCollision({ x: player.pos.x + dir, y: player.pos.y }, player.tetromino, stage)) {
      setPlayer(prev => ({ ...prev, pos: { x: prev.pos.x + dir, y: prev.pos.y } }));
    }
  };

  const drop = () => {
    if (gameOver || !isPlaying) return;
    // Increase level/speed logic could go here
    if (!checkCollision({ x: player.pos.x, y: player.pos.y + 1 }, player.tetromino, stage)) {
      setPlayer(prev => ({ ...prev, pos: { x: prev.pos.x, y: prev.pos.y + 1 } }));
    } else {
      // Game Over check is handled in updateStage
      if (player.pos.y < 1) {
        setGameOver(true);
        setDropTime(null);
        setIsPlaying(false);
      }
      setPlayer(prev => ({ ...prev, collided: true }));
    }
  };

  const dropPlayer = () => {
    if (gameOver || !isPlaying) return;
    setDropTime(null); // Stop auto drop when user forces drop
    drop();
  };

  const rotate = (matrix: number[][]) => {
    const rotated = matrix[0].map((_, index) => matrix.map(col => col[index]).reverse());
    return rotated;
  };

  const playerRotate = () => {
    if (gameOver || !isPlaying) return;
    const clonedPlayer = JSON.parse(JSON.stringify(player));
    clonedPlayer.tetromino = rotate(clonedPlayer.tetromino);

    // Wall kick (basic)
    const pos = clonedPlayer.pos.x;
    let offset = 1;
    while (checkCollision(clonedPlayer.pos, clonedPlayer.tetromino, stage)) {
      clonedPlayer.pos.x += offset;
      offset = -(offset + (offset > 0 ? 1 : -1));
      if (offset > clonedPlayer.tetromino[0].length) {
        rotate(clonedPlayer.tetromino); // rotate back
        clonedPlayer.pos.x = pos;
        return;
      }
    }
    setPlayer(clonedPlayer);
  };

  // Game Loop
  useInterval(() => {
    drop();
  }, dropTime);

  // Update Stage Effect
  useEffect(() => {
    const sweepRows = (newStage: any[][]) => {
      return newStage.reduce((ack, row) => {
        if (row.findIndex((cell: any[]) => cell[0] === 0) === -1) {
          setScore(prev => prev + 100);
          ack.unshift(new Array(newStage[0].length).fill([0, 'clear']));
          return ack;
        }
        ack.push(row);
        return ack;
      }, [] as any[][]);
    };

    const updateStage = (prevStage: any[][]) => {
      // Flush the stage from the previous render
      const newStage = prevStage.map(row =>
        row.map(cell => (cell[1] === 'clear' ? [0, 'clear'] : cell))
      );

      // Draw tetromino
      player.tetromino.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            if (
              newStage[y + player.pos.y] && 
              newStage[y + player.pos.y][x + player.pos.x]
            ) {
              newStage[y + player.pos.y][x + player.pos.x] = [
                value,
                `${player.color}`,
                player.collided,
              ];
            }
          }
        });
      });

      // Check if collided
      if (player.collided) {
        resetPlayer();
        const sweptStage = sweepRows(newStage);
        setDropTime(1000); // Reset speed if needed
        return sweptStage;
      }

      return newStage;
    };

    setStage(prev => updateStage(prev));
  }, [player, player.collided]); // Intentionally omitting full dep list to control update cycle

  // Key controls
  useEffect(() => {
    const handleKeyUp = (e: KeyboardEvent) => {
      if (!gameOver && isPlaying) {
        if (e.keyCode === 40) { // Down
            setDropTime(1000);
        }
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameOver && isPlaying) {
        if (e.keyCode === 37) movePlayer(-1);
        if (e.keyCode === 39) movePlayer(1);
        if (e.keyCode === 40) dropPlayer();
        if (e.keyCode === 38) playerRotate();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
    };
  }, [gameOver, isPlaying, player]); // Added deps for closure freshness

  return (
    <div className="h-full flex flex-col bg-gray-900 text-white relative select-none">
       {/* Header */}
       <div className="flex items-center justify-between p-4 z-10">
          <button onClick={onClose} className="bg-gray-800 p-2 rounded-full hover:bg-gray-700 active:scale-95 transition-all">
             <ChevronLeft />
          </button>
          <div className="bg-gray-800 px-6 py-2 rounded-full font-mono text-xl font-bold border border-gray-700 shadow-inner text-yellow-400">
             SCORE: {score.toString().padStart(6, '0')}
          </div>
          <button onClick={() => isPlaying ? setIsPlaying(false) : startGame()} className="bg-gray-800 p-2 rounded-full hover:bg-gray-700 active:scale-95 transition-all">
             {isPlaying ? <Pause /> : <Play />}
          </button>
       </div>

       {/* Game Board Area */}
       <div className="flex-1 flex items-center justify-center p-2 overflow-hidden relative">
          <div 
             className="relative bg-black border-4 border-gray-700 rounded-lg shadow-2xl overflow-hidden"
             style={{ 
                 width: 'min(80vw, 300px)', 
                 height: 'min(160vw, 600px)',
                 display: 'grid',
                 gridTemplateRows: `repeat(${BOARD_HEIGHT}, 1fr)`,
                 gridTemplateColumns: `repeat(${BOARD_WIDTH}, 1fr)`
             }}
          >
             {stage.map((row, y) => 
               row.map((cell, x) => (
                 <div 
                   key={`${y}-${x}`} 
                   className={`w-full h-full border-[0.5px] border-white/5 ${cell[0] === 0 ? 'bg-transparent' : cell[1]} transition-colors duration-75`} 
                 />
               ))
             )}

             {/* Overlays */}
             {(!isPlaying && !gameOver && score === 0) && (
                 <div className="absolute inset-0 bg-black/60 flex flex-col items-center justify-center z-20 backdrop-blur-sm">
                     <h1 className="text-4xl font-black text-transparent bg-clip-text bg-gradient-to-br from-purple-400 to-pink-600 mb-4 animate-pulse">TETRIS</h1>
                     <button onClick={startGame} className="bg-white text-black px-8 py-3 rounded-full font-bold hover:scale-105 active:scale-95 transition-transform flex items-center gap-2">
                        <Play size={20} fill="black" /> START GAME
                     </button>
                 </div>
             )}

             {(!isPlaying && !gameOver && score > 0) && (
                 <div className="absolute inset-0 bg-black/40 flex items-center justify-center z-20 backdrop-blur-sm">
                     <div className="bg-white text-black px-6 py-2 rounded-full font-bold animate-bounce">
                         PAUSED
                     </div>
                 </div>
             )}

             {gameOver && (
                 <div className="absolute inset-0 bg-red-900/80 flex flex-col items-center justify-center z-20 backdrop-blur-sm animate-in fade-in zoom-in duration-300">
                     <h2 className="text-3xl font-bold text-white mb-2">GAME OVER</h2>
                     <p className="text-xl mb-6">Score: {score}</p>
                     <button onClick={startGame} className="bg-white text-red-600 px-6 py-3 rounded-full font-bold hover:scale-105 active:scale-95 transition-transform flex items-center gap-2">
                        <RefreshCw size={20} /> TRY AGAIN
                     </button>
                 </div>
             )}
          </div>
       </div>

       {/* Controls */}
       <div className="p-6 pb-10 bg-gray-800/50 backdrop-blur-md rounded-t-3xl border-t border-gray-700">
          <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto">
              <div className="flex justify-center items-center">
                 <button 
                    onPointerDown={() => movePlayer(-1)}
                    className="w-16 h-16 bg-gray-700 rounded-full shadow-lg border-b-4 border-gray-900 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center group"
                 >
                    <ArrowLeft className="group-active:scale-90" />
                 </button>
              </div>
              <div className="flex flex-col gap-4 justify-center items-center">
                  <button 
                    onPointerDown={playerRotate}
                    className="w-16 h-16 bg-purple-600 rounded-full shadow-lg border-b-4 border-purple-900 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center group"
                 >
                    <RotateCw className="text-white group-active:rotate-90 transition-transform" />
                 </button>
                 <button 
                    onPointerDown={dropPlayer}
                    onPointerUp={() => setDropTime(1000)}
                    onPointerLeave={() => setDropTime(1000)}
                    className="w-16 h-16 bg-gray-700 rounded-full shadow-lg border-b-4 border-gray-900 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center group"
                 >
                    <ArrowDown className="group-active:translate-y-1" />
                 </button>
              </div>
              <div className="flex justify-center items-center">
                 <button 
                    onPointerDown={() => movePlayer(1)}
                    className="w-16 h-16 bg-gray-700 rounded-full shadow-lg border-b-4 border-gray-900 active:border-b-0 active:translate-y-1 transition-all flex items-center justify-center group"
                 >
                    <ArrowRight className="group-active:scale-90" />
                 </button>
              </div>
          </div>
       </div>
    </div>
  );
};

export default TetrisGame;
