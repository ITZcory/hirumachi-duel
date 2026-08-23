export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;
export const GROUND_Y = 610;
export const FIXED_STEP = 1 / 60;
export const PLAYER_MAX_JUMPS = 2;

const PLAYER_JUMP_SPEED = 700;
const PLAYER_AIR_SPEED = 250;

export type FighterId = 'player' | 'ai';
export type GamePhase =
  | 'title'
  | 'countdown'
  | 'fighting'
  | 'suddenDeath'
  | 'roundOver'
  | 'matchOver'
  | 'paused';

export type FighterState =
  | 'idle'
  | 'walk'
  | 'crouch'
  | 'jump'
  | 'guardHigh'
  | 'guardLow'
  | 'attack'
  | 'hitHigh'
  | 'hitLow'
  | 'specialHit'
  | 'knockdown'
  | 'ko'
  | 'victory';

export type GuardHeight = 'high' | 'mid' | 'low';
export type MoveId =
  | 'playerLight'
  | 'playerHeavy'
  | 'playerAirKick'
  | 'playerDash'
  | 'aiPalm'
  | 'aiSideKick'
  | 'aiSweep'
  | 'aiGroinKick';

export type AIIntentType =
  | 'approach'
  | 'retreat'
  | 'idle'
  | 'jump'
  | 'guardHigh'
  | 'guardLow'
  | 'palm'
  | 'sideKick'
  | 'sweep'
  | 'groinKick';

export interface MoveDefinition {
  id: MoveId;
  label: string;
  startup: number;
  active: number;
  recovery: number;
  damage: number;
  chipDamage: number;
  hitStun: number;
  blockStun: number;
  push: number;
  reach: number;
  hitOffsetY: number;
  hitRadius: number;
  guard: GuardHeight;
  meterCost: number;
  meterGain: number;
  cooldown: number;
  heavy?: boolean;
  special?: boolean;
  knockdown?: boolean;
  dashSpeed?: number;
  airOnly?: boolean;
  reaction?: 'normal' | 'low' | 'groin';
}

export const MOVES: Record<MoveId, MoveDefinition> = {
  playerLight: {
    id: 'playerLight', label: '疾风直拳', startup: 0.1, active: 0.08, recovery: 0.17,
    damage: 6, chipDamage: 0, hitStun: 0.2, blockStun: 0.13, push: 22, reach: 100,
    hitOffsetY: -165, hitRadius: 32,
    guard: 'high', meterCost: 0, meterGain: 8, cooldown: 0, reaction: 'normal',
  },
  playerHeavy: {
    id: 'playerHeavy', label: '踏步重踢', startup: 0.22, active: 0.11, recovery: 0.36,
    damage: 12, chipDamage: 0, hitStun: 0.34, blockStun: 0.22, push: 55, reach: 137,
    hitOffsetY: -78, hitRadius: 38,
    guard: 'mid', meterCost: 0, meterGain: 13, cooldown: 0, heavy: true, reaction: 'normal',
  },
  playerAirKick: {
    id: 'playerAirKick', label: '飞身踢', startup: 0.12, active: 0.18, recovery: 0.25,
    damage: 10, chipDamage: 0, hitStun: 0.28, blockStun: 0.18, push: 42, reach: 128,
    hitOffsetY: -82, hitRadius: 42,
    guard: 'high', meterCost: 0, meterGain: 11, cooldown: 0, heavy: true, airOnly: true,
    reaction: 'normal',
  },
  playerDash: {
    id: 'playerDash', label: '苍闪突拳', startup: 0.24, active: 0.12, recovery: 0.46,
    damage: 16, chipDamage: 2, hitStun: 0.43, blockStun: 0.26, push: 78, reach: 145,
    hitOffsetY: -160, hitRadius: 38,
    guard: 'mid', meterCost: 40, meterGain: 0, cooldown: 3, heavy: true, special: true,
    dashSpeed: 360, reaction: 'normal',
  },
  aiPalm: {
    id: 'aiPalm', label: '流云掌', startup: 0.13, active: 0.08, recovery: 0.19,
    damage: 6, chipDamage: 0, hitStun: 0.2, blockStun: 0.13, push: 20, reach: 96,
    hitOffsetY: -165, hitRadius: 32,
    guard: 'high', meterCost: 0, meterGain: 8, cooldown: 0, reaction: 'normal',
  },
  aiSideKick: {
    id: 'aiSideKick', label: '赤霞侧踢', startup: 0.23, active: 0.11, recovery: 0.35,
    damage: 12, chipDamage: 0, hitStun: 0.34, blockStun: 0.22, push: 54, reach: 139,
    hitOffsetY: -78, hitRadius: 38,
    guard: 'mid', meterCost: 0, meterGain: 13, cooldown: 0, heavy: true, reaction: 'normal',
  },
  aiSweep: {
    id: 'aiSweep', label: '旋身扫踢', startup: 0.31, active: 0.13, recovery: 0.49,
    damage: 14, chipDamage: 1, hitStun: 0.42, blockStun: 0.25, push: 62, reach: 132,
    hitOffsetY: -40, hitRadius: 31,
    guard: 'low', meterCost: 25, meterGain: 0, cooldown: 4.2, heavy: true, special: true,
    knockdown: true, reaction: 'low',
  },
  aiGroinKick: {
    id: 'aiGroinKick', label: '低位急踢', startup: 0.39, active: 0.1, recovery: 0.64,
    damage: 18, chipDamage: 2, hitStun: 0.62, blockStun: 0.3, push: 68, reach: 108,
    hitOffsetY: -80, hitRadius: 30,
    guard: 'low', meterCost: 40, meterGain: 0, cooldown: 6, heavy: true, special: true,
    reaction: 'groin',
  },
};

export interface FighterRuntime {
  id: FighterId;
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  health: number;
  meter: number;
  wins: number;
  state: FighterState;
  stateTime: number;
  stunRemaining: number;
  currentMove: MoveId | null;
  moveTime: number;
  attackSerial: number;
  attackHasHit: boolean;
  cooldowns: Partial<Record<MoveId, number>>;
  jumpsUsed: number;
  flash: number;
  blockFlash: number;
  lastReaction: 'normal' | 'low' | 'groin';
}

export interface ImpactEffect {
  id: number;
  kind: 'hit' | 'heavy' | 'block' | 'special' | 'dust' | 'airJump';
  x: number;
  y: number;
  age: number;
  life: number;
  facing: 1 | -1;
  label?: string;
}

export type SoundEvent = 'swing' | 'jump' | 'hit' | 'heavy' | 'block' | 'special' | 'ko' | 'round';

export interface GameStats {
  playerHits: number;
  aiHits: number;
  blocks: number;
  aiGroinAttempts: number;
  aiSpecialAttempts: number;
  lastAIReactionDelay: number;
}

export interface GameSnapshot {
  phase: GamePhase;
  previousPhase: GamePhase;
  round: number;
  roundTime: number;
  phaseTime: number;
  hitStop: number;
  shake: number;
  announcement: string;
  announcementTime: number;
  roundWinner: FighterId | 'draw' | null;
  player: FighterRuntime;
  ai: FighterRuntime;
  effects: ImpactEffect[];
  stats: GameStats;
}

export interface GameEngineOptions {
  rng?: () => number;
  autoAI?: boolean;
  skipCountdown?: boolean;
  roundSeconds?: number;
  initialPlayerX?: number;
  initialAiX?: number;
}

interface PendingIntent {
  type: AIIntentType;
  delay: number;
}

const ACTIVE_STATES: FighterState[] = ['idle', 'walk', 'crouch', 'guardHigh', 'guardLow'];
const PLAYER_KEYS = new Set(['a', 'd', 'w', 's', 'j', 'k', 'l', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ']);

function createFighter(id: FighterId, x: number): FighterRuntime {
  return {
    id,
    name: id === 'player' ? '悠真' : '凛',
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing: id === 'player' ? 1 : -1,
    health: 100,
    meter: 50,
    wins: 0,
    state: 'idle',
    stateTime: 0,
    stunRemaining: 0,
    currentMove: null,
    moveTime: 0,
    attackSerial: 0,
    attackHasHit: false,
    cooldowns: {},
    jumpsUsed: 0,
    flash: 0,
    blockFlash: 0,
    lastReaction: 'normal',
  };
}

export function normalizeGameKey(key: string): string {
  return key.length === 1 ? key.toLowerCase() : key.toLowerCase();
}

export function isMoveActive(move: MoveDefinition, moveTime: number): boolean {
  return moveTime >= move.startup && moveTime <= move.startup + move.active;
}

export function guardBlocks(height: GuardHeight, state: FighterState): boolean {
  if (height === 'mid') return state === 'guardHigh' || state === 'guardLow';
  if (height === 'high') return state === 'guardHigh';
  return state === 'guardLow';
}

export function clampToStage(x: number): number {
  return Math.max(82, Math.min(GAME_WIDTH - 82, x));
}

export class GameEngine {
  private readonly rng: () => number;
  private readonly autoAI: boolean;
  private readonly skipCountdown: boolean;
  private readonly roundSeconds: number;
  private readonly initialPlayerX: number;
  private readonly initialAiX: number;
  private held = new Set<string>();
  private pressed = new Set<string>();
  private bufferedAttack: 'j' | 'k' | 'l' | null = null;
  private attackBufferRemaining = 0;
  private soundQueue: SoundEvent[] = [];
  private effectSerial = 0;
  private aiDecisionTimer = 0.12;
  private aiPendingIntent: PendingIntent | null = null;
  private aiMoveDirection = 0;
  private aiActionRemaining = 0;
  private aiGuardRemaining = 0;
  private aiSpecialPity = 0;

  readonly player: FighterRuntime;
  readonly ai: FighterRuntime;
  readonly effects: ImpactEffect[] = [];
  readonly stats: GameStats = {
    playerHits: 0,
    aiHits: 0,
    blocks: 0,
    aiGroinAttempts: 0,
    aiSpecialAttempts: 0,
    lastAIReactionDelay: 0,
  };

  phase: GamePhase = 'title';
  previousPhase: GamePhase = 'title';
  round = 1;
  roundTime = 60;
  phaseTime = 0;
  hitStop = 0;
  shake = 0;
  announcement = '';
  announcementTime = 0;
  roundWinner: FighterId | 'draw' | null = null;

  constructor(options: GameEngineOptions = {}) {
    this.rng = options.rng ?? Math.random;
    this.autoAI = options.autoAI ?? true;
    this.skipCountdown = options.skipCountdown ?? false;
    this.roundSeconds = options.roundSeconds ?? 60;
    this.initialPlayerX = options.initialPlayerX ?? 330;
    this.initialAiX = options.initialAiX ?? 950;
    this.player = createFighter('player', this.initialPlayerX);
    this.ai = createFighter('ai', this.initialAiX);
    this.roundTime = this.roundSeconds;
  }

  getSnapshot(): GameSnapshot {
    return {
      phase: this.phase,
      previousPhase: this.previousPhase,
      round: this.round,
      roundTime: this.roundTime,
      phaseTime: this.phaseTime,
      hitStop: this.hitStop,
      shake: this.shake,
      announcement: this.announcement,
      announcementTime: this.announcementTime,
      roundWinner: this.roundWinner,
      player: this.player,
      ai: this.ai,
      effects: this.effects,
      stats: this.stats,
    };
  }

  consumeSounds(): SoundEvent[] {
    const sounds = this.soundQueue;
    this.soundQueue = [];
    return sounds;
  }

  setKey(key: string, down: boolean): boolean {
    const normalized = normalizeGameKey(key);
    if (!PLAYER_KEYS.has(normalized)) return false;
    if (this.phase !== 'fighting' && this.phase !== 'suddenDeath') {
      if (!down) this.held.delete(normalized);
      return true;
    }
    if (down) {
      if (!this.held.has(normalized)) {
        this.pressed.add(normalized);
        if (normalized === 'j' || normalized === 'k' || normalized === 'l') {
          this.bufferedAttack = normalized;
          this.attackBufferRemaining = 0.32;
        }
      }
      this.held.add(normalized);
    } else {
      this.held.delete(normalized);
    }
    return true;
  }

  clearInput(): void {
    this.held.clear();
    this.pressed.clear();
    this.clearAttackBuffer();
    if (this.phase === 'fighting' || this.phase === 'suddenDeath') this.pause();
  }

  startMatch(): void {
    this.stats.playerHits = 0;
    this.stats.aiHits = 0;
    this.stats.blocks = 0;
    this.stats.aiGroinAttempts = 0;
    this.stats.aiSpecialAttempts = 0;
    this.stats.lastAIReactionDelay = 0;
    this.player.wins = 0;
    this.ai.wins = 0;
    this.round = 1;
    this.roundWinner = null;
    this.resetFighters();
    this.soundQueue.push('round');
    if (this.skipCountdown) {
      this.phase = 'fighting';
      this.roundTime = this.roundSeconds;
      this.announcement = 'FIGHT!';
      this.announcementTime = 0.65;
    } else {
      this.beginCountdown('ROUND 1');
    }
  }

  restartMatch(): void {
    this.startMatch();
  }

  pause(): void {
    if (this.phase !== 'fighting' && this.phase !== 'suddenDeath') return;
    this.previousPhase = this.phase;
    this.phase = 'paused';
    this.held.clear();
    this.pressed.clear();
    this.clearAttackBuffer();
  }

  resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = this.previousPhase === 'suddenDeath' ? 'suddenDeath' : 'fighting';
  }

  togglePause(): void {
    if (this.phase === 'paused') this.resume();
    else this.pause();
  }

  step(dt = FIXED_STEP): void {
    const safeDt = Math.min(Math.max(dt, 0), 0.05);
    if (this.phase === 'paused') {
      this.pressed.clear();
      return;
    }
    this.updatePresentation(safeDt);

    if (this.phase === 'title' || this.phase === 'matchOver') {
      this.pressed.clear();
      return;
    }

    if (this.hitStop > 0) {
      this.hitStop = Math.max(0, this.hitStop - safeDt);
      return;
    }

    if (this.phase === 'countdown') {
      this.phaseTime -= safeDt;
      if (this.phaseTime <= 0) {
        this.phase = 'fighting';
        this.roundTime = this.roundSeconds;
        this.announcement = 'FIGHT!';
        this.announcementTime = 0.72;
      }
      this.pressed.clear();
      return;
    }

    if (this.phase === 'roundOver') {
      this.player.stateTime += safeDt;
      this.ai.stateTime += safeDt;
      if (this.player.state === 'specialHit' && this.player.stateTime >= 0.58) this.setState(this.player, 'ko', true);
      if (this.ai.state === 'specialHit' && this.ai.stateTime >= 0.58) this.setState(this.ai, 'ko', true);
      this.player.flash = Math.max(0, this.player.flash - safeDt * 7);
      this.ai.flash = Math.max(0, this.ai.flash - safeDt * 7);
      this.phaseTime -= safeDt;
      if (this.phaseTime <= 0) this.advanceAfterRound();
      this.pressed.clear();
      return;
    }

    if (this.phase === 'fighting' || this.phase === 'suddenDeath') {
      this.roundTime = Math.max(0, this.roundTime - safeDt);
      this.updateAttackBuffer(safeDt);
      this.updateFighterTimers(this.player, safeDt);
      this.updateFighterTimers(this.ai, safeDt);
      this.handlePlayer(safeDt);
      this.handleAI(safeDt);
      this.integrateFighter(this.player, safeDt);
      this.integrateFighter(this.ai, safeDt);
      this.resolveBodyCollision();
      this.updateFacing();
      this.resolveAttacks();

      if ((this.phase === 'fighting' || this.phase === 'suddenDeath') && this.roundTime <= 0) {
        this.handleTimeout();
      }
    }

    this.pressed.clear();
  }

  private updatePresentation(dt: number): void {
    this.shake = Math.max(0, this.shake - dt * 46);
    this.announcementTime = Math.max(0, this.announcementTime - dt);
    for (let index = this.effects.length - 1; index >= 0; index -= 1) {
      this.effects[index].age += dt;
      if (this.effects[index].age >= this.effects[index].life) this.effects.splice(index, 1);
    }
  }

  private resetFighters(): void {
    this.resetFighter(this.player, this.initialPlayerX, 1);
    this.resetFighter(this.ai, this.initialAiX, -1);
    this.aiDecisionTimer = 0.12;
    this.aiPendingIntent = null;
    this.aiMoveDirection = 0;
    this.aiActionRemaining = 0;
    this.aiGuardRemaining = 0;
    this.aiSpecialPity = 0;
    this.clearAttackBuffer();
    this.hitStop = 0;
    this.effects.splice(0);
  }

  private resetFighter(fighter: FighterRuntime, x: number, facing: 1 | -1): void {
    fighter.x = x;
    fighter.y = GROUND_Y;
    fighter.vx = 0;
    fighter.vy = 0;
    fighter.facing = facing;
    fighter.health = 100;
    fighter.meter = 50;
    fighter.state = 'idle';
    fighter.stateTime = 0;
    fighter.stunRemaining = 0;
    fighter.currentMove = null;
    fighter.moveTime = 0;
    fighter.attackHasHit = false;
    fighter.cooldowns = {};
    fighter.jumpsUsed = 0;
    fighter.flash = 0;
    fighter.blockFlash = 0;
    fighter.lastReaction = 'normal';
  }

  private beginCountdown(label: string): void {
    this.phase = 'countdown';
    this.phaseTime = 2.65;
    this.roundTime = this.roundSeconds;
    this.announcement = label;
    this.announcementTime = 2.2;
    this.roundWinner = null;
  }

  private updateFighterTimers(fighter: FighterRuntime, dt: number): void {
    fighter.stateTime += dt;
    fighter.flash = Math.max(0, fighter.flash - dt * 7);
    fighter.blockFlash = Math.max(0, fighter.blockFlash - dt * 8);
    Object.keys(fighter.cooldowns).forEach((key) => {
      const moveId = key as MoveId;
      fighter.cooldowns[moveId] = Math.max(0, (fighter.cooldowns[moveId] ?? 0) - dt);
    });

    if (fighter.stunRemaining > 0) {
      fighter.stunRemaining = Math.max(0, fighter.stunRemaining - dt);
      if (fighter.stunRemaining <= 0 && fighter.state !== 'ko') this.setState(fighter, 'idle');
    }

    if (fighter.state === 'attack' && fighter.currentMove) {
      const move = MOVES[fighter.currentMove];
      fighter.moveTime += dt;
      if (move.dashSpeed && fighter.moveTime <= move.startup + move.active) {
        fighter.x = clampToStage(fighter.x + fighter.facing * move.dashSpeed * dt);
      }
      if (fighter.moveTime >= move.startup + move.active + move.recovery) this.endMove(fighter);
    }
  }

  private handlePlayer(dt: number): void {
    const player = this.player;
    const left = this.isHeld('a') || this.isHeld('arrowleft');
    const right = this.isHeld('d') || this.isHeld('arrowright');
    const direction = Number(right) - Number(left);
    const jumpPressed = this.justPressed('w') || this.justPressed('arrowup');

    if (player.y < GROUND_Y) {
      if (player.state === 'jump' && player.stunRemaining <= 0) {
        player.vx = direction * PLAYER_AIR_SPEED;
        if (direction !== 0) player.x = clampToStage(player.x + player.vx * dt);

        if (jumpPressed && player.jumpsUsed < PLAYER_MAX_JUMPS) {
          player.vy = -PLAYER_JUMP_SPEED;
          player.jumpsUsed += 1;
          this.setState(player, 'jump', true);
          this.addEffect('airJump', player.x, player.y + 8, player.facing);
          this.soundQueue.push('jump');
          return;
        }
      }

      if (
        player.state === 'jump'
        && player.stunRemaining <= 0
        && this.isAttackBuffered('k')
        && this.startMove(player, 'playerAirKick')
      ) {
        this.clearAttackBuffer();
      }
      return;
    }
    if (!this.canAct(player)) return;

    if (jumpPressed) {
      player.vy = -PLAYER_JUMP_SPEED;
      player.jumpsUsed = 1;
      this.setState(player, 'jump');
      this.addEffect('dust', player.x, GROUND_Y + 6, player.facing);
      this.soundQueue.push('jump');
      return;
    }

    if (this.isAttackBuffered('l') && this.startMove(player, 'playerDash')) {
      this.clearAttackBuffer();
      return;
    }
    if (this.isAttackBuffered('k') && this.startMove(player, 'playerHeavy')) {
      this.clearAttackBuffer();
      return;
    }
    if (this.isAttackBuffered('j') && this.startMove(player, 'playerLight')) {
      this.clearAttackBuffer();
      return;
    }

    const crouching = this.isHeld('s') || this.isHeld('arrowdown');
    if (this.isHeld(' ')) {
      player.vx = 0;
      this.setState(player, crouching ? 'guardLow' : 'guardHigh');
      return;
    }
    if (crouching) {
      player.vx = 0;
      this.setState(player, 'crouch');
      return;
    }

    player.vx = direction * 285;
    this.setState(player, direction === 0 ? 'idle' : 'walk');
    if (direction !== 0) player.x = clampToStage(player.x + player.vx * dt);
  }

  private handleAI(dt: number): void {
    const ai = this.ai;
    if (!this.autoAI) return;
    if (!this.canAct(ai)) {
      this.aiPendingIntent = null;
      this.aiMoveDirection = 0;
      return;
    }

    if (this.aiGuardRemaining > 0) {
      this.aiGuardRemaining -= dt;
      this.setState(ai, ai.state === 'guardLow' ? 'guardLow' : 'guardHigh');
      return;
    }
    if (this.aiActionRemaining > 0) {
      this.aiActionRemaining -= dt;
      ai.vx = this.aiMoveDirection * 245;
      ai.x = clampToStage(ai.x + ai.vx * dt);
      this.setState(ai, this.aiMoveDirection === 0 ? 'idle' : 'walk');
      return;
    }
    if (ai.state === 'walk') this.setState(ai, 'idle');

    if (this.aiPendingIntent) {
      this.aiPendingIntent.delay -= dt;
      if (this.aiPendingIntent.delay <= 0) {
        const intent = this.aiPendingIntent.type;
        this.aiPendingIntent = null;
        this.executeAIIntent(intent);
      }
      return;
    }

    this.aiDecisionTimer -= dt;
    if (this.aiDecisionTimer <= 0) {
      this.aiDecisionTimer = 0.15 + this.rng() * 0.05;
      const delay = 0.22 + this.rng() * 0.13;
      this.stats.lastAIReactionDelay = delay;
      this.aiPendingIntent = { type: this.chooseAIIntent(), delay };
    }
  }

  private chooseAIIntent(): AIIntentType {
    const distance = Math.abs(this.player.x - this.ai.x);
    const roll = this.rng();
    const playerThreatening = this.player.state === 'attack';

    if (playerThreatening && distance < 170) {
      const incoming = this.player.currentMove ? MOVES[this.player.currentMove] : null;
      if (roll < 0.48) return incoming?.guard === 'low' ? 'guardLow' : 'guardHigh';
      if (roll < 0.7) return 'retreat';
    }

    if (distance > 300) {
      if (roll < 0.72) return 'approach';
      if (roll < 0.84) return 'jump';
      return 'idle';
    }
    if (distance > 155) {
      if (roll < 0.46) return 'approach';
      if (roll < 0.69) return 'sideKick';
      if (roll < 0.82) return 'guardHigh';
      return 'retreat';
    }

    const groinReady = this.canUseMove(this.ai, MOVES.aiGroinKick);
    if (groinReady) {
      this.aiSpecialPity += 1;
      const chance = Math.min(0.3 + this.aiSpecialPity * 0.1 + (this.ai.health < 38 ? 0.12 : 0), 0.78);
      if (roll < chance || this.aiSpecialPity >= 4) {
        this.aiSpecialPity = 0;
        return 'groinKick';
      }
    }
    if (this.canUseMove(this.ai, MOVES.aiSweep) && roll < 0.25) return 'sweep';
    if (roll < 0.5) return 'palm';
    if (roll < 0.72) return 'sideKick';
    if (roll < 0.84) return this.rng() < 0.45 ? 'guardLow' : 'guardHigh';
    return 'retreat';
  }

  private executeAIIntent(intent: AIIntentType): void {
    const toward = this.player.x < this.ai.x ? -1 : 1;
    switch (intent) {
      case 'approach':
        this.aiMoveDirection = toward;
        this.aiActionRemaining = 0.28 + this.rng() * 0.18;
        break;
      case 'retreat':
        this.aiMoveDirection = -toward;
        this.aiActionRemaining = 0.22 + this.rng() * 0.16;
        break;
      case 'jump':
        this.ai.vy = -660;
        this.ai.jumpsUsed = 1;
        this.setState(this.ai, 'jump');
        break;
      case 'guardHigh':
        this.setState(this.ai, 'guardHigh');
        this.aiGuardRemaining = 0.32 + this.rng() * 0.22;
        break;
      case 'guardLow':
        this.setState(this.ai, 'guardLow');
        this.aiGuardRemaining = 0.32 + this.rng() * 0.22;
        break;
      case 'palm':
        this.startMove(this.ai, 'aiPalm');
        break;
      case 'sideKick':
        this.startMove(this.ai, 'aiSideKick');
        break;
      case 'sweep':
        if (this.startMove(this.ai, 'aiSweep')) this.stats.aiSpecialAttempts += 1;
        break;
      case 'groinKick':
        if (this.startMove(this.ai, 'aiGroinKick')) {
          this.stats.aiSpecialAttempts += 1;
          this.stats.aiGroinAttempts += 1;
        }
        break;
      case 'idle':
      default:
        this.aiMoveDirection = 0;
        this.aiActionRemaining = 0.12 + this.rng() * 0.2;
        this.setState(this.ai, 'idle');
    }
  }

  private integrateFighter(fighter: FighterRuntime, dt: number): void {
    if (fighter.y < GROUND_Y || fighter.vy < 0) {
      fighter.vy += 1900 * dt;
      fighter.y += fighter.vy * dt;
      if (fighter.y >= GROUND_Y) {
        fighter.y = GROUND_Y;
        fighter.vy = 0;
        fighter.jumpsUsed = 0;
        if (fighter.state === 'jump') this.setState(fighter, 'idle');
        if (fighter.state === 'attack' && fighter.currentMove === 'playerAirKick') this.endMove(fighter);
        this.addEffect('dust', fighter.x, GROUND_Y + 5, fighter.facing);
      }
    }
    fighter.x = clampToStage(fighter.x);
  }

  private resolveBodyCollision(): void {
    const minimum = 92;
    if (Math.abs(this.player.y - this.ai.y) >= 72) return;
    const difference = this.ai.x - this.player.x;
    if (Math.abs(difference) >= minimum) return;
    const sign = difference >= 0 ? 1 : -1;
    const correction = (minimum - Math.abs(difference)) / 2;
    this.player.x = clampToStage(this.player.x - sign * correction);
    this.ai.x = clampToStage(this.ai.x + sign * correction);
  }

  private updateFacing(): void {
    if (this.player.state !== 'attack') this.player.facing = this.ai.x >= this.player.x ? 1 : -1;
    if (this.ai.state !== 'attack') this.ai.facing = this.player.x >= this.ai.x ? 1 : -1;
  }

  private resolveAttacks(): void {
    const pending: Array<{ attacker: FighterRuntime; defender: FighterRuntime; move: MoveDefinition; blocked: boolean }> = [];
    const check = (attacker: FighterRuntime, defender: FighterRuntime) => {
      if (attacker.state !== 'attack' || !attacker.currentMove || attacker.attackHasHit) return;
      const move = MOVES[attacker.currentMove];
      if (!isMoveActive(move, attacker.moveTime)) return;
      const signedDistance = (defender.x - attacker.x) * attacker.facing;
      if (signedDistance < 20 || signedDistance > move.reach) return;
      const defenderCrouches = defender.state === 'crouch' || defender.state === 'guardLow';
      const defenderTop = defender.y - (defenderCrouches ? 122 : 188);
      const defenderBottom = defender.y - 20;
      const strikeY = attacker.y + move.hitOffsetY;
      if (strikeY + move.hitRadius < defenderTop || strikeY - move.hitRadius > defenderBottom) {
        attacker.attackHasHit = true;
        return;
      }
      if (move.guard === 'low' && defender.y < GROUND_Y - 18) {
        attacker.attackHasHit = true;
        return;
      }
      if (move.guard === 'high' && (defender.state === 'crouch' || defender.state === 'guardLow')) {
        attacker.attackHasHit = true;
        return;
      }
      pending.push({ attacker, defender, move, blocked: guardBlocks(move.guard, defender.state) });
      attacker.attackHasHit = true;
    };
    check(this.player, this.ai);
    check(this.ai, this.player);
    if (pending.length === 0) return;

    pending.forEach((hit) => this.applyHit(hit.attacker, hit.defender, hit.move, hit.blocked));
    const cleanHits = pending.filter((hit) => !hit.blocked);

    if (this.phase === 'suddenDeath' && cleanHits.length > 0) {
      if (cleanHits.length > 1) this.finishRound('draw', '同时命中');
      else this.finishRound(cleanHits[0].attacker.id, '一击决胜');
      return;
    }
    const playerDown = this.player.health <= 0;
    const aiDown = this.ai.health <= 0;
    if (playerDown && aiDown) this.finishRound('draw', 'DOUBLE K.O.');
    else if (playerDown) this.finishRound('ai', 'K.O.');
    else if (aiDown) this.finishRound('player', 'K.O.');
  }

  private applyHit(attacker: FighterRuntime, defender: FighterRuntime, move: MoveDefinition, blocked: boolean): void {
    const contactX = attacker.x + attacker.facing * Math.min(move.reach - 15, 90);
    const contactY = attacker.y + move.hitOffsetY;

    if (blocked) {
      defender.health = Math.max(1, defender.health - move.chipDamage);
      defender.meter = Math.min(100, defender.meter + 5);
      attacker.meter = Math.min(100, attacker.meter + 3);
      defender.x = clampToStage(defender.x + attacker.facing * Math.max(18, move.push * 0.42));
      defender.stunRemaining = move.blockStun;
      defender.blockFlash = 1;
      this.stats.blocks += 1;
      this.hitStop = Math.max(this.hitStop, move.special ? 0.055 : 0.035);
      this.shake = Math.max(this.shake, move.special ? 3.5 : 1.5);
      this.addEffect('block', contactX, contactY, attacker.facing, '防住!');
      this.soundQueue.push('block');
      return;
    }

    defender.health = Math.max(0, defender.health - move.damage);
    defender.meter = Math.min(100, defender.meter + Math.ceil(move.damage * 0.65));
    attacker.meter = Math.min(100, attacker.meter + move.meterGain);
    defender.x = clampToStage(defender.x + attacker.facing * move.push);
    defender.vx = attacker.facing * move.push * 2.2;
    defender.flash = 1;
    defender.currentMove = null;
    defender.moveTime = 0;
    defender.attackHasHit = false;
    defender.lastReaction = move.reaction ?? 'normal';
    defender.stunRemaining = move.hitStun;

    if (move.reaction === 'groin') this.setState(defender, 'specialHit', true);
    else if (move.knockdown) this.setState(defender, 'knockdown', true);
    else this.setState(defender, move.guard === 'low' ? 'hitLow' : 'hitHigh', true);

    this.hitStop = Math.max(this.hitStop, move.special ? 0.095 : move.heavy ? 0.075 : 0.05);
    this.shake = Math.max(this.shake, move.special ? 9 : move.heavy ? 5 : 2.5);
    const effectKind = move.special ? 'special' : move.heavy ? 'heavy' : 'hit';
    this.addEffect(effectKind, contactX, contactY, attacker.facing, move.reaction === 'groin' ? '痛击!' : move.heavy ? '砰!' : '啪!');
    this.soundQueue.push(move.special ? 'special' : move.heavy ? 'heavy' : 'hit');
    if (attacker.id === 'player') this.stats.playerHits += 1;
    else this.stats.aiHits += 1;
  }

  private startMove(fighter: FighterRuntime, moveId: MoveId): boolean {
    const move = MOVES[moveId];
    if (!this.canUseMove(fighter, move)) return false;
    fighter.meter = Math.max(0, fighter.meter - move.meterCost);
    if (move.cooldown > 0) fighter.cooldowns[moveId] = move.cooldown;
    fighter.currentMove = moveId;
    fighter.moveTime = 0;
    fighter.attackSerial += 1;
    fighter.attackHasHit = false;
    fighter.stunRemaining = 0;
    this.setState(fighter, 'attack', true);
    this.soundQueue.push('swing');
    return true;
  }

  private canUseMove(fighter: FighterRuntime, move: MoveDefinition): boolean {
    return fighter.meter >= move.meterCost && (fighter.cooldowns[move.id] ?? 0) <= 0;
  }

  private endMove(fighter: FighterRuntime): void {
    fighter.currentMove = null;
    fighter.moveTime = 0;
    fighter.attackHasHit = false;
    if (fighter.state !== 'ko') this.setState(fighter, fighter.y < GROUND_Y ? 'jump' : 'idle', true);
  }

  private canAct(fighter: FighterRuntime): boolean {
    return fighter.stunRemaining <= 0 && ACTIVE_STATES.includes(fighter.state) && fighter.y >= GROUND_Y;
  }

  private setState(fighter: FighterRuntime, state: FighterState, force = false): void {
    if (!force && fighter.state === state) return;
    fighter.state = state;
    fighter.stateTime = 0;
  }

  private handleTimeout(): void {
    if (this.phase === 'suddenDeath') {
      this.announcement = '再战!';
      this.resetFighters();
      this.beginCountdown(`ROUND ${this.round}`);
      return;
    }
    if (this.player.health > this.ai.health) this.finishRound('player', 'TIME UP');
    else if (this.ai.health > this.player.health) this.finishRound('ai', 'TIME UP');
    else {
      this.phase = 'suddenDeath';
      this.roundTime = 10;
      this.resetFighters();
      this.player.health = 1;
      this.ai.health = 1;
      this.player.meter = 100;
      this.ai.meter = 100;
      this.player.x = 390;
      this.ai.x = 890;
      this.announcement = '一击决胜';
      this.announcementTime = 1.4;
      this.soundQueue.push('round');
    }
  }

  private finishRound(winner: FighterId | 'draw', label: string): void {
    if (this.phase === 'roundOver' || this.phase === 'matchOver') return;
    this.roundWinner = winner;
    if (winner === 'player') {
      this.player.wins += 1;
      this.setState(this.player, 'victory', true);
      this.setState(this.ai, this.ai.lastReaction === 'groin' ? 'specialHit' : 'ko', true);
    } else if (winner === 'ai') {
      this.ai.wins += 1;
      this.setState(this.ai, 'victory', true);
      this.setState(this.player, this.player.lastReaction === 'groin' ? 'specialHit' : 'ko', true);
    } else {
      this.setState(this.player, 'knockdown', true);
      this.setState(this.ai, 'knockdown', true);
    }
    this.phase = 'roundOver';
    this.phaseTime = 2.65;
    this.announcement = label;
    this.announcementTime = 2.2;
    this.soundQueue.push(label.includes('K.O') ? 'ko' : 'round');
  }

  private advanceAfterRound(): void {
    if (this.player.wins >= 2 || this.ai.wins >= 2) {
      this.phase = 'matchOver';
      this.roundWinner = this.player.wins >= 2 ? 'player' : 'ai';
      this.announcement = this.player.wins >= 2 ? '悠真 胜利' : '凛 胜利';
      this.announcementTime = 99;
      return;
    }
    if (this.roundWinner !== 'draw') this.round += 1;
    this.resetFighters();
    this.soundQueue.push('round');
    this.beginCountdown(`ROUND ${this.round}`);
  }

  private addEffect(kind: ImpactEffect['kind'], x: number, y: number, facing: 1 | -1, label?: string): void {
    this.effects.push({
      id: ++this.effectSerial,
      kind,
      x,
      y,
      age: 0,
      life: kind === 'dust' ? 0.48 : kind === 'airJump' ? 0.38 : kind === 'special' ? 0.72 : 0.42,
      facing,
      label,
    });
  }

  private isHeld(key: string): boolean {
    return this.held.has(key);
  }

  private justPressed(key: string): boolean {
    return this.pressed.has(key);
  }

  private updateAttackBuffer(dt: number): void {
    if (!this.bufferedAttack) return;
    this.attackBufferRemaining = Math.max(0, this.attackBufferRemaining - dt);
    if (this.attackBufferRemaining <= 0) this.clearAttackBuffer();
  }

  private isAttackBuffered(key: 'j' | 'k' | 'l'): boolean {
    return this.bufferedAttack === key && this.attackBufferRemaining > 0;
  }

  private clearAttackBuffer(): void {
    this.bufferedAttack = null;
    this.attackBufferRemaining = 0;
  }
}
