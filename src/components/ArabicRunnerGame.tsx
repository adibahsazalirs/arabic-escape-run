import React, { useEffect, useRef, useState } from 'react';
import { ArabicWord, WordCategory, GameStats, ActivePowerUps, MistakeLog, GameModule } from '../types';
import { playJumpSound, playCorrectSound, playIncorrectSound, playCoinSound, playPowerupSound, playGameOverSound, playLandingSound, playCollisionSound } from '../utils/audio';

interface ArabicRunnerGameProps {
  activeModule: GameModule;
  allWords: ArabicWord[];
  isPlaying: boolean;
  isPaused: boolean;
  gameState: string;
  onGameOver: (finalStats: GameStats) => void;
  onStatsUpdate: (stats: GameStats) => void;
  onPowerUpsUpdate: (powerups: ActivePowerUps) => void;
  onMistake: (word: ArabicWord, selected: WordCategory) => void;
  onCorrectAnswer: (word: ArabicWord) => void;
  onWordEncountered: (word: ArabicWord) => void;
  quizAnswerResult?: { answered: boolean; isCorrect: boolean; id: string } | null;
}

// Lane setup: Left (0), Center (1), Right (2)
// If module only has 2 categories (e.g. Ism vs Fi'l), we map:
// Left (0) -> Ism, Right (2) -> Fi'l (Skip center or style with 2 lanes)
interface GameEntity {
  id: string;
  type: 'gate' | 'obstacle' | 'coin' | 'powerup';
  lane: number; // 0, 1, 2
  z: number;    // Depth from 0 (horizon) to 1 (screen bottom)
  width: number;
  height: number;
  // Specific properties
  category?: WordCategory; // for gates
  powerupType?: 'shield' | 'boost' | 'double' | 'slow'; // for powerups
  word?: ArabicWord; // for gates: the word associated with this gate set
  collected?: boolean;
}

export default function ArabicRunnerGame({
  activeModule,
  allWords,
  isPlaying,
  isPaused,
  gameState,
  onGameOver,
  onStatsUpdate,
  onPowerUpsUpdate,
  onMistake,
  onCorrectAnswer,
  onWordEncountered,
  quizAnswerResult,
}: ArabicRunnerGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Game state held in refs for the loop to access synchronously and avoid react stale state
  const stateRef = useRef({
    isPlaying,
    isPaused,
    gameState,
    module: activeModule,
    words: allWords,
    // Player variables
    playerLane: 1, // Start in center lane
    targetLane: 1,
    playerXOffset: 0, // for smooth lane transitions
    playerY: 0,       // for jumping
    playerJumpV: 0,   // vertical velocity
    isJumping: false,
    flashRedTime: 0,   // screen flash indicator
    flashGreenTime: 0,
    
    // Stats
    stats: {
      score: 0,
      highScore: parseInt(localStorage.getItem('arabic_escape_high_score') || '0', 10),
      streak: 0,
      multiplier: 1,
      hearts: 3,
      coins: 0,
      distance: 0,
      level: 1,
    } as GameStats,

    // Power-ups
    powerups: {
      shield: false,
      boost: false,
      double: false,
      slow: false,
      shieldDuration: 0,
      boostDuration: 0,
      doubleDuration: 0,
      slowDuration: 0,
    } as ActivePowerUps,

    // Entities
    entities: [] as GameEntity[],
    particles: [] as Array<{ x: number; y: number; vx: number; vy: number; alpha: number; size: number; color: string; life: number; maxLife: number }>,
    triggerJumpParticles: false,
    triggerLandingParticles: false,
    nextEntityId: 0,
    lastSpawnDistance: 0,
    lastGateSpawnDistance: 0,
    
    // Active Word Challenge
    activeChallengeWord: null as ArabicWord | null,
    challengeActive: false,
    challengeAnswered: false,

    // Graphics/Engine
    speed: 0.015,       // Base scrolling speed
    maxSpeed: 0.035,
    frames: 0,
    fps: 60,
    lastTime: 0,
  });

  const [activeWord, setActiveWord] = useState<ArabicWord | null>(null);

  // Sync props to Ref
  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
    stateRef.current.isPaused = isPaused;
    stateRef.current.gameState = gameState;
    stateRef.current.module = activeModule;
    stateRef.current.words = allWords;
  }, [isPlaying, isPaused, gameState, activeModule, allWords]);

  // Handle external quiz answer resolution
  useEffect(() => {
    if (quizAnswerResult && quizAnswerResult.answered) {
      const state = stateRef.current;
      if (state.challengeAnswered) return;
      
      const correctWord = state.activeChallengeWord;
      if (correctWord) {
        const correctCategory = correctWord.category;
        const selectedCategory = quizAnswerResult.isCorrect 
          ? correctCategory 
          : (correctCategory === 'ism' ? "fi'l" : 'ism');
        resolveGateAnswer(selectedCategory);
      }
    }
  }, [quizAnswerResult]);

  // Handle Level Init / Restarts
  useEffect(() => {
    if (isPlaying && gameState === 'playing') {
      // Reset game parameters
      stateRef.current.playerLane = 1;
      stateRef.current.targetLane = 1;
      stateRef.current.playerXOffset = 0;
      stateRef.current.playerY = 0;
      stateRef.current.playerJumpV = 0;
      stateRef.current.isJumping = false;
      stateRef.current.flashRedTime = 0;
      stateRef.current.flashGreenTime = 0;
      stateRef.current.entities = [];
      stateRef.current.particles = [];
      stateRef.current.lastSpawnDistance = 0;
      stateRef.current.lastGateSpawnDistance = 100; // spawn first gate soon
      stateRef.current.activeChallengeWord = null;
      stateRef.current.challengeActive = false;
      stateRef.current.challengeAnswered = false;
      stateRef.current.speed = 0.012;
      
      const savedHigh = parseInt(localStorage.getItem('arabic_escape_high_score') || '0', 10);
      stateRef.current.stats = {
        score: 0,
        highScore: savedHigh,
        streak: 0,
        multiplier: 1,
        hearts: 3,
        coins: 0,
        distance: 0,
        level: 1,
      };

      stateRef.current.powerups = {
        shield: false,
        boost: false,
        double: false,
        slow: false,
        shieldDuration: 0,
        boostDuration: 0,
        doubleDuration: 0,
        slowDuration: 0,
      };

      setActiveWord(null);
      onStatsUpdate(stateRef.current.stats);
      onPowerUpsUpdate(stateRef.current.powerups);
    }
  }, [isPlaying, gameState, activeModule]);

  // Listen to canvas resizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resizeCanvas = () => {
      const container = containerRef.current;
      if (container && canvas) {
        canvas.width = container.clientWidth;
        canvas.height = container.clientHeight;
      }
    };

    resizeCanvas();
    const observer = new ResizeObserver(() => resizeCanvas());
    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, []);

  // Controls Event Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const state = stateRef.current;
      if (!state.isPlaying || state.isPaused) return;

      const lanesCount = state.module.categories.length;

      // Handle Lane Shifts
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        if (state.targetLane > 0) {
          state.targetLane--;
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        // If module has only 2 lanes (Left, Right)
        const maxLane = lanesCount === 2 ? 2 : 2;
        if (state.targetLane < maxLane) {
          // If 2 categories, we jump from 0 directly to 2
          if (lanesCount === 2) {
            state.targetLane = state.targetLane === 0 ? 2 : 2;
          } else {
            state.targetLane++;
          }
        }
      } else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        // Jump
        if (!state.isJumping) {
          state.isJumping = true;
          state.playerJumpV = 13; // Jump velocity
          playJumpSound();
          state.triggerJumpParticles = true;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Frame Loop
  useEffect(() => {
    let animationId: number;

    const gameLoop = (timestamp: number) => {
      const state = stateRef.current;
      
      // Calculate FPS
      if (state.lastTime === 0) {
        state.lastTime = timestamp;
      }
      const delta = timestamp - state.lastTime;
      state.lastTime = timestamp;
      state.fps = Math.round(1000 / (delta || 16.66));
      state.frames++;

      if (state.isPlaying && !state.isPaused && state.gameState === 'playing') {
        updateGame(delta);
      }

      renderGame();

      animationId = requestAnimationFrame(gameLoop);
    };

    animationId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animationId);
  }, []);

  // Update Game Logic
  const updateGame = (delta: number) => {
    const state = stateRef.current;

    // 1. Advance Distance
    let currentSpeed = state.speed;
    if (state.powerups.boost) {
      currentSpeed = state.speed * 2.2;
    } else if (state.powerups.slow) {
      currentSpeed = state.speed * 0.6;
    }
    
    state.stats.distance += Math.round(currentSpeed * 100);
    
    // Scale speed slowly based on distance
    const speedMultiplier = 1 + Math.min(0.5, state.stats.distance / 20000);
    state.speed = 0.012 * speedMultiplier;

    // 2. Decrement Power-up Timers
    let powerupsChanged = false;
    const pKeys: (keyof ActivePowerUps)[] = ['shieldDuration', 'boostDuration', 'doubleDuration', 'slowDuration'];
    const pStatus: { [key: string]: keyof ActivePowerUps } = {
      shieldDuration: 'shield',
      boostDuration: 'boost',
      doubleDuration: 'double',
      slowDuration: 'slow'
    };

    pKeys.forEach((key) => {
      const val = state.powerups[key] as number;
      if (val > 0) {
        const newVal = val - delta;
        (state.powerups[key] as any) = newVal <= 0 ? 0 : newVal;
        if (newVal <= 0) {
          (state.powerups[pStatus[key as string]] as any) = false;
          powerupsChanged = true;
        }
      }
    });

    if (powerupsChanged) {
      onPowerUpsUpdate({ ...state.powerups });
    }

    // Flashes
    if (state.flashRedTime > 0) state.flashRedTime -= delta;
    if (state.flashGreenTime > 0) state.flashGreenTime -= delta;

    // 3. Smooth Lane Transition
    // playerXOffset moves from current to target
    const targetOffset = (state.targetLane - 1) * 160; // 160px gap between lanes
    state.playerXOffset += (targetOffset - state.playerXOffset) * 0.18;
    if (Math.abs(state.playerXOffset - targetOffset) < 0.5) {
      state.playerLane = state.targetLane;
    }

    // 4. Jump physics
    if (state.isJumping) {
      state.playerY += state.playerJumpV;
      state.playerJumpV -= 0.65; // gravity
      if (state.playerY <= 0) {
        state.playerY = 0;
        state.isJumping = false;
        state.playerJumpV = 0;
        playLandingSound();
        state.triggerLandingParticles = true;
      }
    }

    // 5. Spawning Logic
    const distanceSinceLastSpawn = state.stats.distance - state.lastSpawnDistance;
    const distanceSinceLastGate = state.stats.distance - state.lastGateSpawnDistance;

    // Spawn Grammar Gate every 1200 - 1500 meters, if no active challenge gates exist
    const hasGateInStream = state.entities.some(e => e.type === 'gate');
    
    if (distanceSinceLastGate > 1400 && !hasGateInStream && !state.challengeActive) {
      spawnGrammarGates();
    } 
    // Spawn standard obstacles or coins every 250 - 400 meters
    else if (distanceSinceLastSpawn > 320 && !hasGateInStream) {
      spawnRoadEntities();
    }

    // 6. Entity Movement & Collision
    const entitiesToKeep: GameEntity[] = [];
    
    state.entities.forEach((ent) => {
      // Entities move closer: Z increases towards 1 (screen bottom)
      const scrollRate = state.powerups.boost ? currentSpeed * 1.5 : currentSpeed;
      ent.z += scrollRate;

      if (ent.z >= 1.05) {
        // Entity exited bottom of screen
        if (ent.type === 'gate' && !state.challengeAnswered && ent.lane === state.playerLane) {
          // Player missed/passed the gates completely
          resolveGateAnswer(null);
        }
        return; // discarded
      }

      // Check Collision if entity is close in depth (Z between 0.82 and 0.94) and not collected
      if (!ent.collected && ent.z >= 0.80 && ent.z <= 0.94) {
        let isEntityLane = ent.lane === state.targetLane;
        
        // If 2 lanes module, check lane mapping
        if (state.module.categories.length === 2) {
          // Lanes are 0 (Left) and 2 (Right)
          isEntityLane = ent.lane === state.targetLane;
        }

        if (isEntityLane) {
          // If gate, height check doesn't matter (you pass through the frame)
          // If coin/obstacle/powerup, height/jump check is required
          if (ent.type === 'coin') {
            if (state.playerY < 50) { // must be near ground
              ent.collected = true;
              collectCoin();
            }
          } else if (ent.type === 'powerup') {
            if (state.playerY < 50) {
              ent.collected = true;
              collectPowerUp(ent.powerupType!);
            }
          } else if (ent.type === 'obstacle') {
            // Can jump over obstacles if playerY is high enough
            if (state.playerY < 40) {
              ent.collected = true;
              triggerCollision();
            }
          } else if (ent.type === 'gate') {
            // Check gate category answer!
            ent.collected = true;
            resolveGateAnswer(ent.category!);
          }
        }
      }

      // Auto-magnet for coins and auto-gate alignment when in Boost mode
      if (state.powerups.boost && !ent.collected) {
        if (ent.type === 'coin' && ent.z > 0.5 && ent.z < 0.9) {
          // Magnetize coin to active lane
          ent.lane = state.targetLane;
        }
        if (ent.type === 'gate' && ent.z > 0.4 && ent.z < 0.85 && !state.challengeAnswered) {
          // Auto align player to correct gate lane!
          const correctCategory = state.activeChallengeWord?.category;
          if (ent.category === correctCategory) {
            state.targetLane = ent.lane;
          }
        }
      }

      entitiesToKeep.push(ent);
    });

    state.entities = entitiesToKeep;
  };

  // Spawn Grammar Gates corresponding to active target word
  const spawnGrammarGates = () => {
    const state = stateRef.current;
    
    // Choose a random word from the module pool
    const moduleWords = state.words.filter(w => state.module.words.includes(w.id));
    if (moduleWords.length === 0) return;

    const chosenWord = moduleWords[Math.floor(Math.random() * moduleWords.length)];
    state.activeChallengeWord = chosenWord;
    state.challengeActive = true;
    state.challengeAnswered = false;
    
    setActiveWord(chosenWord);
    onWordEncountered(chosenWord);

    state.lastGateSpawnDistance = state.stats.distance;

    // Create 2 or 3 gates depending on module categories
    const categories = state.module.categories;
    
    if (categories.length === 2) {
      // 2 lanes: Left (0) and Right (2)
      // Randomly assign category positions
      const shuffledCats = [...categories].sort(() => Math.random() - 0.5);
      
      state.entities.push({
        id: `gate_${state.nextEntityId++}`,
        type: 'gate',
        lane: 0,
        z: 0.0,
        width: 100,
        height: 120,
        category: shuffledCats[0],
        word: chosenWord,
      });

      state.entities.push({
        id: `gate_${state.nextEntityId++}`,
        type: 'gate',
        lane: 2,
        z: 0.0,
        width: 100,
        height: 120,
        category: shuffledCats[1],
        word: chosenWord,
      });
    } else {
      // 3 lanes: Left (0), Center (1), Right (2)
      const shuffledCats = [...categories].sort(() => Math.random() - 0.5);

      shuffledCats.forEach((cat, index) => {
        state.entities.push({
          id: `gate_${state.nextEntityId++}`,
          type: 'gate',
          lane: index,
          z: 0.0,
          width: 80,
          height: 110,
          category: cat,
          word: chosenWord,
        });
      });
    }
  };

  // Spawn Standard Obstacles or Coins or Power-ups
  const spawnRoadEntities = () => {
    const state = stateRef.current;
    state.lastSpawnDistance = state.stats.distance;

    const rand = Math.random();
    const lanesCount = state.module.categories.length;
    const availableLanes = lanesCount === 2 ? [0, 2] : [0, 1, 2];
    const lane = availableLanes[Math.floor(Math.random() * availableLanes.length)];

    if (rand < 0.55) {
      // Spawn standard coin streak
      const coinCount = Math.floor(Math.random() * 3) + 2;
      for (let i = 0; i < coinCount; i++) {
        state.entities.push({
          id: `coin_${state.nextEntityId++}`,
          type: 'coin',
          lane,
          z: -0.08 * i, // staggered depth
          width: 25,
          height: 25,
        });
      }
    } else if (rand < 0.88) {
      // Spawn an obstacle
      state.entities.push({
        id: `obs_${state.nextEntityId++}`,
        type: 'obstacle',
        lane,
        z: 0.0,
        width: 45,
        height: 40,
      });
    } else {
      // Spawn a random Power-up
      const powerupTypes: ('shield' | 'boost' | 'double' | 'slow')[] = ['shield', 'boost', 'double', 'slow'];
      const pType = powerupTypes[Math.floor(Math.random() * powerupTypes.length)];
      
      state.entities.push({
        id: `pw_${state.nextEntityId++}`,
        type: 'powerup',
        lane,
        z: 0.0,
        powerupType: pType,
        width: 30,
        height: 30,
      });
    }
  };

  // Game Interactions
  const collectCoin = () => {
    const state = stateRef.current;
    const multiplier = state.powerups.double ? 20 : 10;
    state.stats.score += multiplier * state.stats.multiplier;
    state.stats.coins += 1;
    playCoinSound();
    onStatsUpdate({ ...state.stats });
  };

  const collectPowerUp = (type: 'shield' | 'boost' | 'double' | 'slow') => {
    const state = stateRef.current;
    playPowerupSound();
    
    // Activate powerup
    state.powerups[type] = true;
    state.powerups[`${type}Duration` as keyof ActivePowerUps] = 8000; // 8 seconds duration
    
    onPowerUpsUpdate({ ...state.powerups });

    // Instantly reward some score
    state.stats.score += 150;
    onStatsUpdate({ ...state.stats });
  };

  const triggerCollision = () => {
    const state = stateRef.current;
    
    if (state.powerups.shield) {
      // Consume shield
      state.powerups.shield = false;
      state.powerups.shieldDuration = 0;
      onPowerUpsUpdate({ ...state.powerups });
      
      state.flashGreenTime = 250; // soft green flash
      playCorrectSound(); // shield absorb sound (re-use correct/magic sound)
      return;
    }

    // Deduct heart and reset streak
    state.stats.hearts--;
    state.stats.streak = 0;
    state.stats.multiplier = 1;
    state.flashRedTime = 300; // red screen flash
    playCollisionSound();

    onStatsUpdate({ ...state.stats });

    if (state.stats.hearts <= 0) {
      endTheGame();
    }
  };

  const resolveGateAnswer = (selectedCategory: WordCategory | null) => {
    const state = stateRef.current;
    if (state.challengeAnswered) return;
    state.challengeAnswered = true;

    const correctWord = state.activeChallengeWord;
    if (!correctWord) return;

    if (selectedCategory === correctWord.category) {
      // CORRECT ANSWER!
      state.stats.streak++;
      // Increment multiplier every 4 streak, cap at x5
      state.stats.multiplier = Math.min(5, 1 + Math.floor(state.stats.streak / 4));
      
      const scoreGain = 300 * state.stats.multiplier * (state.powerups.double ? 2 : 1);
      state.stats.score += scoreGain;
      state.flashGreenTime = 300;
      playCorrectSound();

      onCorrectAnswer(correctWord);
    } else {
      // WRONG OR MISSED GATE
      if (state.powerups.shield) {
        // Shield saves the day!
        state.powerups.shield = false;
        state.powerups.shieldDuration = 0;
        onPowerUpsUpdate({ ...state.powerups });
        
        state.flashGreenTime = 250;
        playCorrectSound();
        
        // Count as correct visually, but don't add full score or update streak
        state.stats.score += 100;
        onCorrectAnswer(correctWord);
      } else {
        // Lose a life, reset streak
        state.stats.hearts--;
        state.stats.streak = 0;
        state.stats.multiplier = 1;
        state.flashRedTime = 400;
        playIncorrectSound();

        onMistake(correctWord, selectedCategory || 'ism'); // default fallback if missed
      }
    }

    onStatsUpdate({ ...state.stats });
    
    // Clear challenge from screen after 1.5s
    setTimeout(() => {
      state.challengeActive = false;
      state.activeChallengeWord = null;
      setActiveWord(null);
    }, 1500);

    // Update Particles
    state.particles = state.particles.filter(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.life++;
      p.alpha = Math.max(0, 1 - (p.life / p.maxLife));
      return p.life < p.maxLife;
    });

    if (state.stats.hearts <= 0) {
      endTheGame();
    }
  };

  const endTheGame = () => {
    const state = stateRef.current;
    state.isPlaying = false;
    state.gameState = 'gameover';
    playGameOverSound();

    // Check high score
    if (state.stats.score > state.stats.highScore) {
      state.stats.highScore = state.stats.score;
      localStorage.setItem('arabic_escape_high_score', state.stats.score.toString());
    }

    onGameOver({ ...state.stats });
  };

  // Render Game Scene using Canvas 2D
  const renderGame = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    const state = stateRef.current;

    // Clear Screen
    ctx.fillStyle = '#020617'; // slate-950
    ctx.fillRect(0, 0, width, height);

    // Dynamic Horizon and Vanishing Point
    const horizonY = height * 0.35;
    const vanishingX = width / 2;

    // 1. Draw Starry/Grid space background
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.08)'; // emerald neon faint
    ctx.lineWidth = 1;
    
    // Grid perspective lines
    const gridLinesCount = 14;
    for (let i = 0; i <= gridLinesCount; i++) {
      const targetX = (width / gridLinesCount) * i;
      ctx.beginPath();
      ctx.moveTo(vanishingX, horizonY);
      ctx.lineTo(targetX, height);
      ctx.stroke();
    }

    // Scrolling Horizontal perspective lines
    const speedAdjustedFrame = (state.stats.distance * 0.12) % 40;
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.05)';
    for (let d = 0; d < height - horizonY; d += 40) {
      const currentY = horizonY + d + speedAdjustedFrame;
      if (currentY < height) {
        ctx.beginPath();
        ctx.moveTo(0, currentY);
        ctx.lineTo(width, currentY);
        ctx.stroke();
      }
    }

    // 2. Draw 3 Road Lanes
    const lanesCount = state.module.categories.length;
    const laneWidthsAtBottom = width * 0.28;
    const totalWidthAtBottom = laneWidthsAtBottom * lanesCount;
    const startXAtBottom = (width - totalWidthAtBottom) / 2;

    // Drawing lane borders
    ctx.lineWidth = 2;
    for (let i = 0; i <= lanesCount; i++) {
      const bottomX = startXAtBottom + i * laneWidthsAtBottom;
      const topX = vanishingX + (i - lanesCount / 2) * (width * 0.05);

      // Gradient for neon glow
      const grad = ctx.createLinearGradient(vanishingX, horizonY, bottomX, height);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.1)');
      grad.addColorStop(0.7, 'rgba(16, 185, 129, 0.4)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.8)');

      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(topX, horizonY);
      ctx.lineTo(bottomX, height);
      ctx.stroke();
    }

    // Write Lane Labels at the very bottom
    ctx.font = 'bold 12px "JetBrains Mono", Courier, monospace';
    ctx.textAlign = 'center';
    
    if (lanesCount === 2) {
      // Left lane (Mapped to lane 0)
      const labelX0 = startXAtBottom + 0.5 * laneWidthsAtBottom;
      ctx.fillStyle = 'rgba(16, 185, 129, 0.6)';
      ctx.fillText(`ISM (اِسْمٌ) - NOUN`, labelX0, height - 15);

      // Right lane (Mapped to lane 2)
      const labelX2 = startXAtBottom + 1.5 * laneWidthsAtBottom;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.6)'; // amber
      ctx.fillText(`FI'L (فِعْلٌ) - VERB`, labelX2, height - 15);
    } else {
      // 3 Lanes
      const categoriesOrdered = state.module.categories; // ism, fi'l, harf typically
      const colors = ['rgba(16, 185, 129, 0.7)', 'rgba(245, 158, 11, 0.7)', 'rgba(59, 130, 246, 0.7)'];
      const labels = ['ISM (اِسْمٌ)', "FI'L (فِعْلٌ)", 'HARF (حَرْفٌ)'];

      for (let i = 0; i < 3; i++) {
        const labelX = startXAtBottom + (i + 0.5) * laneWidthsAtBottom;
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillText(labels[i], labelX, height - 15);
      }
    }

    // 3. Draw Game Entities (Gates, Coins, Obstacles, Power-ups)
    // Sort entities by Z position so furthest are drawn first
    const sortedEntities = [...state.entities].sort((a, b) => a.z - b.z);

    sortedEntities.forEach((ent) => {
      // Map pseudo-3D coordinates (lane, z) to 2D screen (X, Y)
      // z is 0 at horizon, 1 at player line (85% down the screen)
      const zScale = Math.pow(ent.z, 2.5); // Exponential perspective
      const screenY = horizonY + (height * 0.55 - 20) * ent.z;
      
      // Calculate Lane center X on screen
      let laneIndex = ent.lane;
      // In 2 lanes module, we space entity lane 2 as index 1
      if (lanesCount === 2 && ent.lane === 2) {
        laneIndex = 1;
      }
      
      const bottomLaneCenterX = startXAtBottom + (laneIndex + 0.5) * laneWidthsAtBottom;
      const topLaneCenterX = vanishingX + (laneIndex - lanesCount / 2 + 0.5) * (width * 0.05);
      const screenX = topLaneCenterX + (bottomLaneCenterX - topLaneCenterX) * ent.z;

      // Size scales with Z depth
      const sizeScale = 0.15 + 0.85 * ent.z;
      const entW = ent.width * sizeScale;
      const entH = ent.height * sizeScale;

      if (ent.collected && ent.type !== 'gate') return; // don't draw collected non-gates

      // --- Draw GATE ---
      if (ent.type === 'gate') {
        const isCorrectGate = ent.category === state.activeChallengeWord?.category;
        
        ctx.save();
        
        // Gate colors
        let gateColor = '#1e293b'; // slate-800 default
        let glowColor = 'rgba(100, 116, 139, 0.3)';
        
        if (state.challengeAnswered) {
          if (isCorrectGate) {
            gateColor = '#10b981'; // emerald
            glowColor = 'rgba(16, 185, 129, 0.8)';
          } else {
            gateColor = '#ef4444'; // red
            glowColor = 'rgba(239, 68, 68, 0.3)';
          }
        } else {
          // Glow or subtle styling based on lane category
          if (ent.category === 'ism') {
            gateColor = '#059669'; // dark emerald
            glowColor = 'rgba(16, 185, 129, 0.5)';
          } else if (ent.category === "fi'l") {
            gateColor = '#d97706'; // dark amber
            glowColor = 'rgba(245, 158, 11, 0.5)';
          } else {
            gateColor = '#2563eb'; // blue
            glowColor = 'rgba(59, 130, 246, 0.5)';
          }
        }

        // Draw glowing shadow
        ctx.shadowColor = glowColor;
        ctx.shadowBlur = 15 * ent.z;

        // Draw pillars
        ctx.fillStyle = gateColor;
        ctx.fillRect(screenX - entW / 2, screenY - entH, 10 * sizeScale, entH); // left
        ctx.fillRect(screenX + entW / 2 - 10 * sizeScale, screenY - entH, 10 * sizeScale, entH); // right

        // Draw arch top
        ctx.fillRect(screenX - entW / 2, screenY - entH, entW, 20 * sizeScale);

        // Draw Category Label in Arabic on the arch
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 0;
        ctx.font = `bold ${Math.max(10, 14 * sizeScale)}px "Inter", sans-serif`;
        ctx.textAlign = 'center';
        
        let labelText = '';
        if (ent.category === 'ism') labelText = 'اِسْمٌ (Noun)';
        else if (ent.category === "fi'l") labelText = 'فِعْلٌ (Verb)';
        else if (ent.category === 'harf') labelText = 'حَرْفٌ (Particle)';

        ctx.fillText(labelText, screenX, screenY - entH + 14 * sizeScale);

        ctx.restore();
      }

      // --- Draw OBSTACLE ---
      else if (ent.type === 'obstacle') {
        ctx.save();
        ctx.fillStyle = '#ef4444'; // neon red
        ctx.strokeStyle = '#fca5a5';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = 'rgba(239, 68, 68, 0.6)';
        ctx.shadowBlur = 10 * ent.z;

        // Crystalline triangle/barrier shape
        ctx.beginPath();
        ctx.moveTo(screenX, screenY - entH);
        ctx.lineTo(screenX - entW / 2, screenY);
        ctx.lineTo(screenX + entW / 2, screenY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }

      // --- Draw COIN ---
      else if (ent.type === 'coin') {
        ctx.save();
        ctx.fillStyle = '#f59e0b'; // amber gold
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.5;
        ctx.shadowColor = 'rgba(245, 158, 11, 0.8)';
        ctx.shadowBlur = 12 * ent.z;

        // Spinning star/polygon coin
        const spinAngle = (state.frames * 0.08) % (Math.PI * 2);
        ctx.translate(screenX, screenY - entH / 2);
        ctx.rotate(spinAngle);
        
        ctx.beginPath();
        const r = entW / 2;
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner marker
        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.max(7, 10 * sizeScale)}px monospace`;
        ctx.fillText('$', 0, 3 * sizeScale);

        ctx.restore();
      }

      // --- Draw POWER-UP ---
      else if (ent.type === 'powerup') {
        ctx.save();
        
        let pColor = '#3b82f6'; // blue shield
        let pSymbol = '🛡️';
        if (ent.powerupType === 'boost') {
          pColor = '#f59e0b';
          pSymbol = '⚡';
        } else if (ent.powerupType === 'double') {
          pColor = '#ec4899'; // pink
          pSymbol = '💎';
        } else if (ent.powerupType === 'slow') {
          pColor = '#06b6d4'; // cyan
          pSymbol = '🕒';
        }

        ctx.fillStyle = pColor;
        ctx.shadowColor = pColor;
        ctx.shadowBlur = 15 * ent.z;

        // Draw diamond box for power-up
        ctx.beginPath();
        ctx.arc(screenX, screenY - entH / 2, entW / 2, 0, Math.PI * 2);
        ctx.fill();

        // Draw white symbol
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffffff';
        ctx.font = `${Math.max(10, 16 * sizeScale)}px serif`;
        ctx.fillText(pSymbol, screenX, screenY - entH / 2 + 5 * sizeScale);

        ctx.restore();
      }
    });

    // 4. Draw Player Character (Bobbing and Trailing)
    // Player screen positions mapping (Z = 0.88 approx)
    const playerZ = 0.88;
    const bottomLaneCenterX = startXAtBottom + (state.playerLane + 0.5) * laneWidthsAtBottom;
    // Map to actual interpolated lane offset for smooth movement
    const dynamicLaneX = startXAtBottom + 1.5 * laneWidthsAtBottom + state.playerXOffset;
    
    // Player Y coordinate (includes jump)
    const playerBaseY = horizonY + (height * 0.55 - 20) * playerZ;
    const playerScreenY = playerBaseY - state.playerY;

    // Draw Particle Trail
    if (!state.isPaused && state.isPlaying) {
      // Draw trailing lines/particles
      ctx.fillStyle = 'rgba(16, 185, 129, 0.15)';
      if (state.powerups.boost) ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
      
      for (let i = 1; i <= 6; i++) {
        const trailY = playerScreenY + i * 15;
        const trailX = dynamicLaneX - (state.playerXOffset * 0.12 * i);
        const trailSize = 18 - i * 2.5;
        if (trailSize > 0) {
          ctx.fillRect(trailX - trailSize / 2, trailY, trailSize, trailSize / 2);
        }
      }

      // A. Handle Jump Dust Particle Spawning
      if (state.triggerJumpParticles) {
        for (let i = 0; i < 10; i++) {
          state.particles.push({
            x: dynamicLaneX,
            y: playerBaseY,
            vx: (Math.random() - 0.5) * 4,
            vy: -Math.random() * 1.5 - 0.5,
            alpha: 0.6,
            size: Math.random() * 5 + 3,
            color: 'rgba(217, 119, 6, 0.4)', // sandy golden/dust
            life: 0,
            maxLife: 20
          });
        }
        state.triggerJumpParticles = false;
      }

      // B. Handle Landing Dust Particle Spawning
      if (state.triggerLandingParticles) {
        for (let i = 0; i < 15; i++) {
          state.particles.push({
            x: dynamicLaneX,
            y: playerBaseY,
            vx: (Math.random() - 0.5) * 7,
            vy: -Math.random() * 1.2,
            alpha: 0.7,
            size: Math.random() * 6 + 4,
            color: 'rgba(217, 119, 6, 0.5)',
            life: 0,
            maxLife: 25
          });
        }
        state.triggerLandingParticles = false;
      }

      // C. Handle Running Particles Spawning
      if (!state.isJumping && Math.random() < 0.35) {
        state.particles.push({
          x: dynamicLaneX - 12,
          y: playerBaseY,
          vx: -Math.random() * 2.5 - 1.5,
          vy: -Math.random() * 0.8,
          alpha: 0.45,
          size: Math.random() * 4 + 2,
          color: 'rgba(217, 119, 6, 0.35)',
          life: 0,
          maxLife: 15
        });
      }
    }

    // Draw all active particles
    state.particles.forEach(p => {
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw Character Body
    ctx.save();
    
    // Customize body color: Flashing green/red on feedback, gold on boost
    let playerColor = '#10b981'; // emerald-500
    let playerStroke = '#34d399'; // emerald-400
    let pGlow = 'rgba(16, 185, 129, 0.6)';

    if (state.flashRedTime > 0) {
      playerColor = '#ef4444';
      playerStroke = '#fca5a5';
      pGlow = 'rgba(239, 68, 68, 0.8)';
    } else if (state.flashGreenTime > 0) {
      playerColor = '#34d399';
      playerStroke = '#ffffff';
      pGlow = 'rgba(255, 255, 255, 0.9)';
    } else if (state.powerups.boost) {
      playerColor = '#f59e0b';
      playerStroke = '#fef08a';
      pGlow = 'rgba(245, 158, 11, 0.8)';
    }

    ctx.shadowColor = pGlow;
    ctx.shadowBlur = 18;

    // Player geometric vehicle/avatar: isometric tilted cube
    ctx.fillStyle = playerColor;
    ctx.strokeStyle = playerStroke;
    ctx.lineWidth = 2;

    const pW = 34;
    const pH = 45;

    // Drawing player as an elegant vertical tilted polygon (sleek tech look)
    ctx.beginPath();
    ctx.moveTo(dynamicLaneX, playerScreenY - pH); // Top point
    ctx.lineTo(dynamicLaneX + pW / 2, playerScreenY - pH * 0.4); // Right wing
    ctx.lineTo(dynamicLaneX + pW * 0.3, playerScreenY); // Bottom right
    ctx.lineTo(dynamicLaneX - pW * 0.3, playerScreenY); // Bottom left
    ctx.lineTo(dynamicLaneX - pW / 2, playerScreenY - pH * 0.4); // Left wing
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner detail
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(dynamicLaneX, playerScreenY - pH * 0.85);
    ctx.lineTo(dynamicLaneX + pW * 0.2, playerScreenY - pH * 0.4);
    ctx.lineTo(dynamicLaneX, playerScreenY - pH * 0.2);
    ctx.lineTo(dynamicLaneX - pW * 0.2, playerScreenY - pH * 0.4);
    ctx.closePath();
    ctx.fill();

    // Draw active Shield dome orbiter
    if (state.powerups.shield) {
      ctx.shadowColor = '#06b6d4';
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.6)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(dynamicLaneX, playerScreenY - pH / 2, 45, 0, Math.PI * 2);
      ctx.stroke();

      // Shield floating node
      const shieldNodeAngle = state.frames * 0.05;
      const nodeX = dynamicLaneX + Math.cos(shieldNodeAngle) * 45;
      const nodeY = playerScreenY - pH / 2 + Math.sin(shieldNodeAngle) * 45;
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(nodeX, nodeY, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 5. Screen Flashes for collision/correct
    if (state.flashRedTime > 0) {
      ctx.fillStyle = `rgba(239, 68, 68, ${0.15 * (state.flashRedTime / 400)})`;
      ctx.fillRect(0, 0, width, height);
    }
    if (state.flashGreenTime > 0) {
      ctx.fillStyle = `rgba(16, 185, 129, ${0.12 * (state.flashGreenTime / 300)})`;
      ctx.fillRect(0, 0, width, height);
    }

    // 6. Draw "TAP TO JUMP / TAP TO MOVE" indicator on overlay if playing on touch
    if (state.isPlaying && !state.isPaused && state.gameState === 'playing' && state.frames < 250) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('[ Tap Left/Right edges of Canvas to change lanes ]', width / 2, horizonY - 40);
      ctx.fillText('[ Tap Center area to jump ]', width / 2, horizonY - 24);
    }
  };

  // Click on canvas translates to controls (for mobile / trackpads in iframe)
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const state = stateRef.current;
    if (!state.isPlaying || state.isPaused) return;

    const rect = canvas.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;
    
    const clickRatio = clickX / rect.width;
    const lanesCount = state.module.categories.length;

    if (clickRatio < 0.3) {
      // Tap Left
      if (state.targetLane > 0) {
        state.targetLane--;
      }
    } else if (clickRatio > 0.7) {
      // Tap Right
      const maxLane = lanesCount === 2 ? 2 : 2;
      if (state.targetLane < maxLane) {
        if (lanesCount === 2) {
          state.targetLane = state.targetLane === 0 ? 2 : 2;
        } else {
          state.targetLane++;
        }
      }
    } else {
      // Tap Center -> Jump
      if (!state.isJumping) {
        state.isJumping = true;
        state.playerJumpV = 13;
        playJumpSound();
      }
    }
  };

  return (
    <div ref={containerRef} className="flex-1 w-full h-full min-h-[300px] bg-slate-950 relative overflow-hidden flex flex-col justify-end">
      {/* Target Word Display Overlay at Top */}
      {activeWord ? (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10 flex flex-col items-center">
          <div className="bg-slate-950/95 px-6 md:px-12 py-3 border border-emerald-500/50 shadow-[0_0_15px_rgba(16,185,129,0.15)] flex flex-col items-center rounded-sm">
            <p className="text-[9px] text-emerald-400 font-bold uppercase tracking-[0.25em]">IDENTIFY THIS ARABIC WORD</p>
            <span className="text-3xl md:text-5xl font-serif text-white mt-1 leading-normal tracking-wide select-none">
              {activeWord.arabic}
            </span>
            <div className="flex gap-4 items-center mt-1">
              <span className="text-xs text-slate-400 font-mono tracking-tight italic">
                "{activeWord.transliteration}"
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-700"></span>
              <span className="text-xs text-emerald-300 font-medium font-sans">
                {activeWord.english}
              </span>
            </div>
            
            {/* Visual countdown progress of incoming gates */}
            <div className="w-full h-1 bg-slate-900 mt-3 rounded-full overflow-hidden">
              <div 
                className="h-full bg-emerald-500 transition-all duration-75"
                style={{ 
                  width: `${Math.min(100, Math.max(0, (stateRef.current.entities.find(e => e.type === 'gate')?.z || 0) * 100))}%` 
                }}
              ></div>
            </div>
          </div>
        </div>
      ) : (
        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-10 flex flex-col items-center">
          <div className="bg-slate-950/80 px-6 py-2 border border-slate-800 rounded-sm">
            <span className="text-xs text-slate-400 font-mono">WAITING FOR NEXT CHALLENGE...</span>
          </div>
        </div>
      )}

      {/* Floating Active Power-ups Bar on Center-Right side of game container */}
      <div className="absolute top-20 right-4 z-10 flex flex-col gap-2">
        {stateRef.current.powerups.boost && (
          <div className="bg-amber-950/90 border border-amber-500/50 px-3 py-1.5 text-xs text-amber-300 flex items-center gap-2 rounded-sm shadow-md animate-pulse">
            <span>⚡</span>
            <div>
              <p className="font-bold text-[9px] uppercase tracking-wide">SPEED BOOST</p>
              <div className="h-0.5 w-16 bg-slate-800 mt-1">
                <div 
                  className="h-full bg-amber-500" 
                  style={{ width: `${(stateRef.current.powerups.boostDuration / 8000) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}
        {stateRef.current.powerups.shield && (
          <div className="bg-cyan-950/90 border border-cyan-500/50 px-3 py-1.5 text-xs text-cyan-300 flex items-center gap-2 rounded-sm shadow-md">
            <span>🛡️</span>
            <div>
              <p className="font-bold text-[9px] uppercase tracking-wide">SHIELD SHIELDED</p>
              <div className="h-0.5 w-16 bg-slate-800 mt-1">
                <div 
                  className="h-full bg-cyan-400" 
                  style={{ width: `${(stateRef.current.powerups.shieldDuration / 8000) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}
        {stateRef.current.powerups.double && (
          <div className="bg-pink-950/90 border border-pink-500/50 px-3 py-1.5 text-xs text-pink-300 flex items-center gap-2 rounded-sm shadow-md">
            <span>💎</span>
            <div>
              <p className="font-bold text-[9px] uppercase tracking-wide">DOUBLE SCORE</p>
              <div className="h-0.5 w-16 bg-slate-800 mt-1">
                <div 
                  className="h-full bg-pink-500" 
                  style={{ width: `${(stateRef.current.powerups.doubleDuration / 8000) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}
        {stateRef.current.powerups.slow && (
          <div className="bg-teal-950/90 border border-teal-500/50 px-3 py-1.5 text-xs text-teal-300 flex items-center gap-2 rounded-sm shadow-md">
            <span>🕒</span>
            <div>
              <p className="font-bold text-[9px] uppercase tracking-wide">SLOW MOTION</p>
              <div className="h-0.5 w-16 bg-slate-800 mt-1">
                <div 
                  className="h-full bg-teal-400" 
                  style={{ width: `${(stateRef.current.powerups.slowDuration / 8000) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}
      </div>

      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="w-full h-full cursor-pointer touch-none block"
      />
    </div>
  );
}
