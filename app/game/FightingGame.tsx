'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  FIXED_STEP,
  GAME_HEIGHT,
  GAME_WIDTH,
  GameEngine,
  type GamePhase,
  type GameSnapshot,
  type SoundEvent,
} from './engine';
import { renderGame, type FighterArtSources, type FighterSpriteFrame } from './renderer';

interface HudState {
  phase: GamePhase;
  round: number;
  time: number;
  playerHealth: number;
  aiHealth: number;
  playerMeter: number;
  aiMeter: number;
  playerWins: number;
  aiWins: number;
  winner: 'player' | 'ai' | 'draw' | null;
  groinCooldown: number;
  aiGroinAttempts: number;
  playerX: number;
  playerY: number;
  aiX: number;
  playerJumps: number;
}

function hudFromSnapshot(snapshot: GameSnapshot): HudState {
  return {
    phase: snapshot.phase,
    round: snapshot.round,
    time: Math.max(0, Math.ceil(snapshot.roundTime)),
    playerHealth: snapshot.player.health,
    aiHealth: snapshot.ai.health,
    playerMeter: snapshot.player.meter,
    aiMeter: snapshot.ai.meter,
    playerWins: snapshot.player.wins,
    aiWins: snapshot.ai.wins,
    winner: snapshot.roundWinner,
    groinCooldown: snapshot.ai.cooldowns.aiGroinKick ?? 0,
    aiGroinAttempts: snapshot.stats.aiGroinAttempts,
    playerX: snapshot.player.x,
    playerY: snapshot.player.y,
    aiX: snapshot.ai.x,
    playerJumps: snapshot.player.jumpsUsed,
  };
}

interface PixelComponent {
  id: number;
  area: number;
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  centerX: number;
  centerY: number;
}

function extractFighterFrames(sourceCanvas: HTMLCanvasElement): FighterSpriteFrame[] {
  const columns = 4;
  const rows = 3;
  const { width, height } = sourceCanvas;
  const context = sourceCanvas.getContext('2d', { willReadFrequently: true });
  if (!context) return [];
  const sourceData = context.getImageData(0, 0, width, height);
  const pixels = sourceData.data;
  const labels = new Int32Array(width * height);
  const queue = new Int32Array(width * height);
  const components: PixelComponent[] = [];
  let componentId = 0;

  for (let seed = 0; seed < width * height; seed += 1) {
    if (labels[seed] !== 0 || pixels[seed * 4 + 3] <= 12) continue;
    componentId += 1;
    let head = 0;
    let tail = 1;
    let area = 0;
    let sumX = 0;
    let sumY = 0;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    queue[0] = seed;
    labels[seed] = componentId;
    const visit = (neighbor: number) => {
      if (labels[neighbor] !== 0 || pixels[neighbor * 4 + 3] <= 12) return;
      labels[neighbor] = componentId;
      queue[tail] = neighbor;
      tail += 1;
    };

    while (head < tail) {
      const pixelIndex = queue[head];
      head += 1;
      const x = pixelIndex % width;
      const y = Math.floor(pixelIndex / width);
      area += 1;
      sumX += x;
      sumY += y;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);

      if (x > 0) visit(pixelIndex - 1);
      if (x + 1 < width) visit(pixelIndex + 1);
      if (y > 0) visit(pixelIndex - width);
      if (y + 1 < height) visit(pixelIndex + width);
    }

    components.push({
      id: componentId,
      area,
      minX,
      minY,
      maxX,
      maxY,
      centerX: sumX / area,
      centerY: sumY / area,
    });
  }

  const cellWidth = width / columns;
  const cellHeight = height / rows;
  const assignments: Array<PixelComponent | null> = Array.from({ length: columns * rows }, () => null);
  components.forEach((component) => {
    if (component.area < 220) return;
    const column = Math.max(0, Math.min(columns - 1, Math.floor(component.centerX / cellWidth)));
    const row = Math.max(0, Math.min(rows - 1, Math.floor(component.centerY / cellHeight)));
    const frameIndex = row * columns + column;
    if (!assignments[frameIndex] || component.area > assignments[frameIndex]!.area) assignments[frameIndex] = component;
  });

  return assignments.map((component, frameIndex) => {
    const column = frameIndex % columns;
    const row = Math.floor(frameIndex / columns);
    if (!component) {
      const startX = Math.round(column * cellWidth);
      const startY = Math.round(row * cellHeight);
      const endX = Math.round((column + 1) * cellWidth);
      const endY = Math.round((row + 1) * cellHeight);
      const image = document.createElement('canvas');
      image.width = endX - startX;
      image.height = endY - startY;
      image.getContext('2d')?.drawImage(sourceCanvas, startX, startY, image.width, image.height, 0, 0, image.width, image.height);
      return { image, cellWidth, cellHeight, offsetX: 0, offsetY: 0 };
    }

    const frameWidth = component.maxX - component.minX + 1;
    const frameHeight = component.maxY - component.minY + 1;
    const image = document.createElement('canvas');
    image.width = frameWidth;
    image.height = frameHeight;
    const frameContext = image.getContext('2d');
    if (frameContext) {
      const frameData = frameContext.createImageData(frameWidth, frameHeight);
      for (let y = 0; y < frameHeight; y += 1) {
        for (let x = 0; x < frameWidth; x += 1) {
          const sourceIndex = (component.minY + y) * width + component.minX + x;
          if (labels[sourceIndex] !== component.id) continue;
          const sourceOffset = sourceIndex * 4;
          const targetOffset = (y * frameWidth + x) * 4;
          frameData.data[targetOffset] = pixels[sourceOffset];
          frameData.data[targetOffset + 1] = pixels[sourceOffset + 1];
          frameData.data[targetOffset + 2] = pixels[sourceOffset + 2];
          frameData.data[targetOffset + 3] = pixels[sourceOffset + 3];
        }
      }
      frameContext.putImageData(frameData, 0, 0);
    }
    return {
      image,
      cellWidth,
      cellHeight,
      offsetX: component.minX - column * cellWidth,
      offsetY: component.minY - row * cellHeight,
    };
  });
}

function loadFighterAtlas(source: string): Promise<FighterSpriteFrame[]> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error(`无法读取角色素材：${source}`));
        return;
      }
      context.drawImage(image, 0, 0);
      resolve(extractFighterFrames(canvas));
    };
    image.onerror = () => reject(new Error(`无法载入角色素材：${source}`));
    image.src = source;
  });
}

class AudioBus {
  private context: AudioContext | null = null;
  muted = false;

  async unlock(): Promise<void> {
    if (!this.context) this.context = new AudioContext();
    if (this.context.state === 'suspended') await this.context.resume();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  play(event: SoundEvent): void {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    switch (event) {
      case 'swing':
        this.tone(310, 135, 0.085, 'sine', 0.055, now);
        break;
      case 'jump':
        this.tone(330, 690, 0.11, 'triangle', 0.045, now);
        break;
      case 'hit':
        this.noise(0.065, 0.085, now);
        this.tone(142, 92, 0.09, 'square', 0.07, now);
        break;
      case 'heavy':
        this.noise(0.11, 0.12, now);
        this.tone(105, 54, 0.15, 'sawtooth', 0.085, now);
        break;
      case 'block':
        this.tone(710, 390, 0.11, 'triangle', 0.06, now);
        this.tone(1180, 800, 0.07, 'sine', 0.035, now + 0.018);
        break;
      case 'special':
        this.noise(0.16, 0.15, now);
        this.tone(84, 42, 0.24, 'sawtooth', 0.1, now);
        this.tone(520, 180, 0.2, 'square', 0.045, now + 0.025);
        break;
      case 'ko':
        this.tone(250, 48, 0.62, 'sawtooth', 0.09, now);
        break;
      case 'round':
        this.tone(440, 660, 0.12, 'triangle', 0.05, now);
        this.tone(660, 880, 0.15, 'triangle', 0.05, now + 0.14);
        break;
    }
  }

  private tone(start: number, end: number, duration: number, type: OscillatorType, volume: number, at: number): void {
    if (!this.context) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(start, at);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, end), at + duration);
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(at);
    oscillator.stop(at + duration + 0.02);
  }

  private noise(duration: number, volume: number, at: number): void {
    if (!this.context) return;
    const size = Math.max(1, Math.floor(this.context.sampleRate * duration));
    const buffer = this.context.createBuffer(1, size, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < size; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / size);
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1250;
    gain.gain.setValueAtTime(volume, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    source.buffer = buffer;
    source.connect(filter).connect(gain).connect(this.context.destination);
    source.start(at);
  }
}

function RoundDots({ count, side }: { count: number; side: 'left' | 'right' }) {
  return (
    <span className={`round-dots round-dots-${side}`} aria-label={`已赢 ${count} 局`}>
      {[0, 1].map((index) => <i key={index} className={index < count ? 'won' : ''} />)}
    </span>
  );
}

export default function FightingGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundRef = useRef<HTMLImageElement | null>(null);
  const fighterArtRef = useRef<FighterArtSources>({ player: null, ai: null });
  const [engine] = useState(() => new GameEngine());
  const [audio] = useState(() => new AudioBus());
  const [hud, setHud] = useState(() => hudFromSnapshot(engine.getSnapshot()));
  const [muted, setMuted] = useState(false);

  const syncHud = useCallback(() => setHud(hudFromSnapshot(engine.getSnapshot())), [engine]);

  const start = useCallback(async () => {
    await audio.unlock();
    engine.startMatch();
    syncHud();
  }, [audio, engine, syncHud]);

  const restart = useCallback(async () => {
    await audio.unlock();
    engine.restartMatch();
    syncHud();
  }, [audio, engine, syncHud]);

  const togglePause = useCallback(() => {
    engine.togglePause();
    syncHud();
  }, [engine, syncHud]);

  const toggleMute = useCallback(() => {
    setMuted((value) => {
      audio.setMuted(!value);
      return !value;
    });
  }, [audio]);

  useEffect(() => {
    const image = new Image();
    image.src = '/street-stage.png';
    image.onload = () => { backgroundRef.current = image; };
    return () => { image.onload = null; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    void loadFighterAtlas('/fighters/yuma-actions.png').then((atlas) => {
      if (!cancelled) fighterArtRef.current.player = atlas;
    }).catch(() => undefined);
    void loadFighterAtlas('/fighters/rin-actions.png').then((atlas) => {
      if (!cancelled) fighterArtRef.current.ai = atlas;
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(GAME_WIDTH * pixelRatio);
    canvas.height = Math.round(GAME_HEIGHT * pixelRatio);
    const context = canvas.getContext('2d');
    if (!context) return;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.imageSmoothingEnabled = true;
    let frame = 0;
    let previous = performance.now();
    let accumulator = 0;
    let hudTimer = 0;

    const animate = (now: number) => {
      const frameDelta = Math.min((now - previous) / 1000, 0.1);
      previous = now;
      accumulator += frameDelta;
      let steps = 0;
      while (accumulator >= FIXED_STEP && steps < 6) {
        engine.step(FIXED_STEP);
        accumulator -= FIXED_STEP;
        steps += 1;
      }
      if (steps === 6) accumulator = Math.min(accumulator, FIXED_STEP * 0.999);
      renderGame(context, engine.getSnapshot(), backgroundRef.current, fighterArtRef.current, now / 1000);
      engine.consumeSounds().forEach((sound) => audio.play(sound));
      hudTimer += frameDelta;
      if (hudTimer >= 0.075) {
        hudTimer = 0;
        setHud(hudFromSnapshot(engine.getSnapshot()));
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [audio, engine]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        if (event.repeat) return;
        engine.togglePause();
        syncHud();
        return;
      }
      if (event.key === 'Enter' && (hud.phase === 'title' || hud.phase === 'matchOver')) {
        event.preventDefault();
        void (hud.phase === 'title' ? start() : restart());
        return;
      }
      if (engine.setKey(event.key, true)) event.preventDefault();
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (engine.setKey(event.key, false)) event.preventDefault();
    };
    const onBlur = () => {
      engine.clearInput();
      syncHud();
    };
    const onVisibility = () => {
      if (document.hidden) onBlur();
    };
    window.addEventListener('keydown', onKeyDown, { passive: false });
    window.addEventListener('keyup', onKeyUp, { passive: false });
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [engine, hud.phase, restart, start, syncHud]);

  const matchFinished = hud.phase === 'matchOver';
  const playerWon = matchFinished && hud.winner === 'player';

  return (
    <main className="game-page">
      <div className="page-sun" aria-hidden="true" />
      <section className="game-shell" aria-label="昼街对决游戏">
        <header className="game-titlebar">
          <div className="brand-lockup">
            <span className="brand-slash" aria-hidden="true" />
            <div>
              <p>HIRUMACHI DUEL</p>
              <h1>昼街对决</h1>
            </div>
          </div>
          <div className="title-actions">
            <span className="stage-chip">日和町 · 白昼</span>
            <button className="icon-button" type="button" onClick={toggleMute} aria-label={muted ? '开启声音' : '静音'}>
              {muted ? '静音' : '有声'}
            </button>
            <button className="icon-button" type="button" onClick={togglePause} disabled={!['fighting', 'suddenDeath', 'paused'].includes(hud.phase)}>
              {hud.phase === 'paused' ? '继续' : '暂停'}
            </button>
          </div>
        </header>

        <div className="battlefield">
          <canvas
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            aria-label="格斗游戏主画面"
            data-player-x={hud.playerX.toFixed(1)}
            data-player-y={hud.playerY.toFixed(1)}
            data-ai-x={hud.aiX.toFixed(1)}
            data-player-jumps={hud.playerJumps}
          />

          <div className="hud" aria-live="polite">
            <div className="fighter-card player-card">
              <div className="fighter-name-row">
                <div><strong>悠真</strong><span>PLAYER 1 · 24岁</span></div>
                <RoundDots count={hud.playerWins} side="left" />
              </div>
              <div className="health-track"><span style={{ width: `${hud.playerHealth}%` }} /></div>
              <div className="meter-row"><span style={{ width: `${hud.playerMeter}%` }} /><b>气势 {Math.floor(hud.playerMeter)}</b></div>
            </div>

            <div className="round-counter">
              <b>{hud.time.toString().padStart(2, '0')}</b>
              <span>{hud.phase === 'suddenDeath' ? 'SUDDEN' : `ROUND ${hud.round}`}</span>
            </div>

            <div className="fighter-card enemy-card">
              <div className="fighter-name-row">
                <RoundDots count={hud.aiWins} side="right" />
                <div><span>CPU · 23岁</span><strong>凛</strong></div>
              </div>
              <div className="health-track"><span style={{ width: `${hud.aiHealth}%` }} /></div>
              <div className="meter-row enemy-meter"><b>{hud.groinCooldown > 0 ? `低位急踢 ${hud.groinCooldown.toFixed(1)}s` : hud.aiMeter >= 40 ? '特殊技 READY' : '特殊技 蓄能'}</b><span style={{ width: `${hud.aiMeter}%` }} /></div>
            </div>
          </div>

          {hud.phase === 'title' && (
            <div className="game-overlay intro-overlay">
              <p className="overlay-kicker">白昼街角，一决胜负</p>
              <h2>昼街对决</h2>
              <p>操控悠真迎战会观察距离、格挡并寻找下段破绽的凛。空中再按一次跳跃即可越身。</p>
              <button type="button" onClick={() => void start()}>开始对战 <span>ENTER</span></button>
              <small>明确成年角色 · 无血街机表现 · 三局两胜</small>
            </div>
          )}

          {hud.phase === 'paused' && (
            <div className="game-overlay compact-overlay">
              <p className="overlay-kicker">PAUSED</p>
              <h2>对战暂停</h2>
              <button type="button" onClick={togglePause}>继续对战 <span>ESC</span></button>
            </div>
          )}

          {matchFinished && (
            <div className="game-overlay result-overlay">
              <p className="overlay-kicker">MATCH RESULT</p>
              <h2>{playerWon ? '悠真胜利' : '凛胜利'}</h2>
              <p>{playerWon ? '漂亮的攻防！你赢下了这场白昼街角对决。' : '凛抓住了破绽。调整防御节奏，再挑战一次吧。'}</p>
              <button type="button" onClick={() => void restart()}>重新挑战 <span>ENTER</span></button>
              <small>凛本场尝试低位急踢 {hud.aiGroinAttempts} 次</small>
            </div>
          )}
        </div>

        <footer className="control-strip" aria-label="键盘操作说明">
          <span><kbd>A</kbd><kbd>D</kbd>移动</span>
          <span><kbd>W</kbd><kbd>W</kbd>二段跳</span>
          <span><kbd>S</kbd>下蹲</span>
          <span><kbd>J</kbd>轻拳</span>
          <span><kbd>K</kbd>重踢 / 空中踢</span>
          <span><kbd>L</kbd>特殊技</span>
          <span><kbd>SPACE</kbd>防御</span>
          <span className="guard-tip">下段防御：<kbd>S</kbd> + <kbd>SPACE</kbd></span>
        </footer>
      </section>
      <p className="desktop-note">桌面键盘专属 · 建议使用较宽窗口游玩</p>
    </main>
  );
}
