import { describe, expect, it } from 'vitest';
import {
  FIXED_STEP,
  GameEngine,
  GROUND_Y,
  MOVES,
  PLAYER_MAX_JUMPS,
  clampToStage,
  guardBlocks,
  isMoveActive,
} from './engine';

function stepFor(engine: GameEngine, seconds: number): void {
  const steps = Math.ceil(seconds / FIXED_STEP);
  for (let index = 0; index < steps; index += 1) engine.step(FIXED_STEP);
}

function press(engine: GameEngine, key: string): void {
  engine.setKey(key, true);
  engine.step(FIXED_STEP);
  engine.setKey(key, false);
}

function runAtDisplayRate(hz: number, seconds: number): number {
  const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 330, initialAiX: 1000 });
  engine.startMatch();
  engine.setKey('d', true);
  let accumulator = 0;
  const frameTime = 1 / hz;
  for (let frame = 0; frame < Math.round(hz * seconds); frame += 1) {
    accumulator += frameTime;
    while (accumulator + Number.EPSILON >= FIXED_STEP) {
      engine.step(FIXED_STEP);
      accumulator -= FIXED_STEP;
    }
  }
  engine.setKey('d', false);
  return engine.player.x;
}

describe('格斗规则', () => {
  it('根据招式生效时间与高低段正确判定', () => {
    expect(isMoveActive(MOVES.playerLight, MOVES.playerLight.startup + 0.01)).toBe(true);
    expect(isMoveActive(MOVES.playerLight, 0.01)).toBe(false);
    expect(guardBlocks('high', 'guardHigh')).toBe(true);
    expect(guardBlocks('high', 'guardLow')).toBe(false);
    expect(guardBlocks('low', 'guardLow')).toBe(true);
    expect(guardBlocks('mid', 'guardHigh')).toBe(true);
    expect(guardBlocks('mid', 'guardLow')).toBe(true);
  });

  it('把角色限制在舞台范围内', () => {
    expect(clampToStage(-100)).toBe(82);
    expect(clampToStage(5000)).toBe(1198);
  });

  it('挥空不扣血', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 260, initialAiX: 980 });
    engine.startMatch();
    press(engine, 'j');
    stepFor(engine, 0.7);
    expect(engine.ai.health).toBe(100);
    expect(engine.stats.playerHits).toBe(0);
  });

  it('一次挥击只命中一次', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    press(engine, 'j');
    stepFor(engine, 0.8);
    expect(engine.ai.health).toBe(94);
    expect(engine.stats.playerHits).toBe(1);
  });

  it('蹲下可躲过上段攻击', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    engine.ai.state = 'crouch';
    press(engine, 'j');
    stepFor(engine, 0.5);
    expect(engine.ai.health).toBe(100);
  });

  it('跳跃可躲过扫腿与低位急踢', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    engine.player.y -= 90;
    engine.player.state = 'jump';
    engine.ai.state = 'attack';
    engine.ai.currentMove = 'aiGroinKick';
    engine.ai.moveTime = MOVES.aiGroinKick.startup - FIXED_STEP / 2;
    engine.step(FIXED_STEP);
    expect(engine.player.health).toBe(100);
    expect(engine.stats.aiHits).toBe(0);
  });

  it('允许二段跳、禁止第三跳，并在落地后重置次数', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 360, initialAiX: 980 });
    engine.startMatch();
    press(engine, 'w');
    expect(engine.player.jumpsUsed).toBe(1);
    stepFor(engine, 0.08);
    press(engine, 'w');
    expect(engine.player.jumpsUsed).toBe(PLAYER_MAX_JUMPS);
    const secondJumpVelocity = engine.player.vy;
    press(engine, 'w');
    expect(engine.player.jumpsUsed).toBe(PLAYER_MAX_JUMPS);
    expect(engine.player.vy).toBeGreaterThan(secondJumpVelocity);
    stepFor(engine, 1);
    expect(engine.player.y).toBe(GROUND_Y);
    expect(engine.player.jumpsUsed).toBe(0);
    press(engine, 'w');
    expect(engine.player.jumpsUsed).toBe(1);
  });

  it('空中受击硬直会阻止二段跳', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 360, initialAiX: 980 });
    engine.startMatch();
    press(engine, 'w');
    engine.player.state = 'hitHigh';
    engine.player.stunRemaining = 0.3;
    press(engine, 'w');
    expect(engine.player.jumpsUsed).toBe(1);
    expect(engine.player.state).toBe('hitHigh');
  });

  it('跳跃时保留水平操控并能从对手上方越身', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    engine.setKey('d', true);
    press(engine, 'w');
    stepFor(engine, 0.1);
    press(engine, 'w');
    stepFor(engine, 0.38);
    engine.setKey('d', false);
    expect(engine.player.x).toBeGreaterThan(engine.ai.x);
    expect(engine.player.y).toBeLessThan(GROUND_Y - 72);
    expect(engine.player.facing).toBe(-1);
  });

  it('双方都在地面时仍保持身体碰撞间距', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 550 });
    engine.startMatch();
    engine.step(FIXED_STEP);
    expect(Math.abs(engine.ai.x - engine.player.x)).toBeGreaterThanOrEqual(92);
  });

  it('下段防御可挡住低位急踢并只承受削减伤害', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    engine.setKey('s', true);
    engine.setKey(' ', true);
    engine.ai.state = 'attack';
    engine.ai.currentMove = 'aiGroinKick';
    engine.ai.moveTime = MOVES.aiGroinKick.startup - FIXED_STEP / 2;
    engine.step(FIXED_STEP);
    expect(engine.player.state).toBe('guardLow');
    expect(engine.player.health).toBe(98);
    expect(engine.stats.blocks).toBe(1);
  });

  it('特殊技消耗能量并进入冷却，按住按键不会重复发动', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 620 });
    engine.startMatch();
    engine.setKey('l', true);
    stepFor(engine, 1.2);
    engine.setKey('l', false);
    expect(engine.player.attackSerial).toBe(1);
    expect(engine.player.meter).toBe(10);
    expect(engine.player.cooldowns.playerDash).toBeGreaterThan(1.6);
  });

  it('支持双方同帧命中', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    engine.player.state = 'attack';
    engine.player.currentMove = 'playerLight';
    engine.player.moveTime = MOVES.playerLight.startup - FIXED_STEP / 2;
    engine.ai.state = 'attack';
    engine.ai.currentMove = 'aiPalm';
    engine.ai.moveTime = MOVES.aiPalm.startup - FIXED_STEP / 2;
    engine.step(FIXED_STEP);
    expect(engine.player.health).toBe(94);
    expect(engine.ai.health).toBe(94);
    expect(engine.stats.playerHits).toBe(1);
    expect(engine.stats.aiHits).toBe(1);
  });

  it('空中受击时不能用空中踢取消硬直', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    engine.player.y -= 20;
    engine.player.state = 'jump';
    engine.ai.state = 'attack';
    engine.ai.currentMove = 'aiSideKick';
    engine.ai.moveTime = MOVES.aiSideKick.startup - FIXED_STEP / 2;
    engine.step(FIXED_STEP);
    expect(engine.player.stunRemaining).toBeGreaterThan(0);
    engine.setKey('k', true);
    stepFor(engine, 0.14);
    engine.setKey('k', false);
    expect(engine.player.currentMove).toBeNull();
    expect(engine.player.state).not.toBe('attack');
    expect(engine.player.stunRemaining).toBeGreaterThan(0);
  });

  it('在命中停顿期间输入的攻击会进入短缓冲', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    press(engine, 'j');
    stepFor(engine, 0.12);
    expect(engine.hitStop).toBeGreaterThan(0);
    engine.setKey('k', true);
    stepFor(engine, 0.46);
    engine.setKey('k', false);
    expect(engine.player.attackSerial).toBe(2);
  });

  it('平血超时进入十秒一击决胜', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, roundSeconds: 0.05 });
    engine.startMatch();
    engine.player.y -= 75;
    engine.player.vy = -200;
    engine.player.stunRemaining = 0.5;
    engine.player.state = 'hitHigh';
    engine.ai.state = 'attack';
    engine.ai.currentMove = 'aiPalm';
    engine.ai.moveTime = 0;
    engine.ai.cooldowns.aiGroinKick = 3;
    stepFor(engine, 0.08);
    expect(engine.phase).toBe('suddenDeath');
    expect(engine.roundTime).toBeGreaterThan(9.9);
    expect(engine.player.health).toBe(1);
    expect(engine.ai.health).toBe(1);
    expect(engine.player.y).toBe(610);
    expect(engine.player.vy).toBe(0);
    expect(engine.player.stunRemaining).toBe(0);
    expect(engine.ai.currentMove).toBeNull();
    expect(engine.ai.cooldowns.aiGroinKick).toBeUndefined();
  });

  it('暂停时完整冻结反馈动画与公告计时', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    press(engine, 'j');
    stepFor(engine, 0.12);
    expect(engine.effects.length).toBeGreaterThan(0);
    engine.pause();
    const effectAge = engine.effects[0].age;
    const shake = engine.shake;
    const announcementTime = engine.announcementTime;
    stepFor(engine, 0.5);
    expect(engine.effects[0].age).toBe(effectAge);
    expect(engine.shake).toBe(shake);
    expect(engine.announcementTime).toBe(announcementTime);
  });

  it('AI 存在可见反应延迟，并会在满足条件时尝试低位急踢', () => {
    const engine = new GameEngine({ rng: () => 0, skipCountdown: true, initialPlayerX: 500, initialAiX: 600 });
    engine.startMatch();
    stepFor(engine, 0.18);
    expect(engine.stats.aiGroinAttempts).toBe(0);
    stepFor(engine, 0.4);
    expect(engine.stats.lastAIReactionDelay).toBeGreaterThanOrEqual(0.22);
    expect(engine.stats.lastAIReactionDelay).toBeLessThanOrEqual(0.35);
    expect(engine.stats.aiGroinAttempts).toBeGreaterThanOrEqual(1);
  });

  it('KO 后记录胜局并重置下一回合', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    engine.ai.health = 6;
    press(engine, 'j');
    stepFor(engine, 0.5);
    expect(engine.phase).toBe('roundOver');
    stepFor(engine, 2.8);
    expect(engine.player.wins).toBe(1);
    expect(engine.round).toBe(2);
    expect(engine.player.health).toBe(100);
    expect(engine.ai.health).toBe(100);
  });

  it('任一角色取得两胜后锁定整场比赛结果', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true, initialPlayerX: 500, initialAiX: 592 });
    engine.startMatch();
    engine.ai.health = 6;
    press(engine, 'j');
    stepFor(engine, 5.8);
    expect(engine.phase).toBe('fighting');
    engine.ai.health = 6;
    press(engine, 'j');
    stepFor(engine, 3.3);
    expect(engine.player.wins).toBe(2);
    expect(engine.phase).toBe('matchOver');
    expect(engine.roundWinner).toBe('player');
  });

  it('长时间移动不会越出舞台', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true });
    engine.startMatch();
    engine.setKey('a', true);
    stepFor(engine, 5);
    engine.setKey('a', false);
    expect(engine.player.x).toBeGreaterThanOrEqual(82);
  });

  it('30Hz、60Hz 与 144Hz 显示节奏下逻辑移动距离一致', () => {
    const at30 = runAtDisplayRate(30, 0.5);
    const at60 = runAtDisplayRate(60, 0.5);
    const at144 = runAtDisplayRate(144, 0.5);
    expect(at30).toBeCloseTo(at60, 6);
    expect(at144).toBeCloseTo(at60, 6);
  });

  it('页面失焦清理按键并暂停，恢复后不会继续粘键移动', () => {
    const engine = new GameEngine({ autoAI: false, skipCountdown: true });
    engine.startMatch();
    engine.setKey('d', true);
    stepFor(engine, 0.2);
    engine.clearInput();
    expect(engine.phase).toBe('paused');
    const pausedX = engine.player.x;
    engine.resume();
    stepFor(engine, 0.2);
    expect(engine.player.x).toBeCloseTo(pausedX, 6);
  });
});
