import {
  GAME_HEIGHT,
  GAME_WIDTH,
  GROUND_Y,
  MOVES,
  type FighterRuntime,
  type GameSnapshot,
  type ImpactEffect,
  type MoveId,
} from './engine';

interface Point { x: number; y: number }

export interface FighterSpriteFrame {
  image: HTMLCanvasElement;
  cellWidth: number;
  cellHeight: number;
  offsetX: number;
  offsetY: number;
}

export interface FighterArtSources {
  player: FighterSpriteFrame[] | null;
  ai: FighterSpriteFrame[] | null;
}

interface FighterPalette {
  hair: string;
  hairShade: string;
  skin: string;
  skinShade: string;
  jacket: string;
  jacketShade: string;
  shirt: string;
  trousers: string;
  shoe: string;
  accent: string;
}

interface Pose {
  bob: number;
  bodyX: number;
  bodyY: number;
  rotation: number;
  torsoLean: number;
  crouch: number;
  headTilt: number;
  frontUpperArm: number;
  frontLowerArm: number;
  backUpperArm: number;
  backLowerArm: number;
  frontThigh: number;
  frontShin: number;
  backThigh: number;
  backShin: number;
}

const OUTLINE = '#203344';
const PLAYER_PALETTE: FighterPalette = {
  hair: '#253b5d', hairShade: '#172840', skin: '#f2c5a8', skinShade: '#d99d82',
  jacket: '#356a99', jacketShade: '#24486f', shirt: '#fff7e7', trousers: '#273744',
  shoe: '#eef3f5', accent: '#54c2d9',
};
const AI_PALETTE: FighterPalette = {
  hair: '#492c4b', hairShade: '#2c1c32', skin: '#f3c5aa', skinShade: '#d89882',
  jacket: '#c44762', jacketShade: '#8f304b', shirt: '#f9d49f', trousers: '#303044',
  shoe: '#f1e7df', accent: '#ff667f',
};

const basePose: Pose = {
  bob: 0, bodyX: 0, bodyY: 0, rotation: 0, torsoLean: 0, crouch: 0, headTilt: 0,
  frontUpperArm: 0.42, frontLowerArm: 0.9, backUpperArm: -0.32, backLowerArm: 0.2,
  frontThigh: 0.12, frontShin: -0.08, backThigh: -0.12, backShin: 0.08,
};

function pointFrom(origin: Point, angle: number, length: number): Point {
  return { x: origin.x + Math.sin(angle) * length, y: origin.y + Math.cos(angle) * length };
}

function mix(a: number, b: number, amount: number): number {
  return a + (b - a) * amount;
}

function easeInOut(value: number): number {
  const clamped = Math.max(0, Math.min(1, value));
  return clamped * clamped * (3 - 2 * clamped);
}

function attackCurve(fighter: FighterRuntime): number {
  if (!fighter.currentMove) return 0;
  const move = MOVES[fighter.currentMove];
  const strike = move.startup + move.active;
  if (fighter.moveTime <= strike) return easeInOut(fighter.moveTime / Math.max(strike, 0.001));
  return 1 - easeInOut((fighter.moveTime - strike) / Math.max(move.recovery, 0.001));
}

function poseFor(fighter: FighterRuntime, time: number): Pose {
  const pose = { ...basePose };
  const idle = Math.sin(time * 4.2 + (fighter.id === 'ai' ? 1.2 : 0));
  pose.bob = idle * 2.5;
  pose.frontUpperArm += idle * 0.035;
  pose.backUpperArm -= idle * 0.035;

  if (fighter.state === 'walk') {
    const stride = Math.sin(time * 10.5);
    pose.bob = Math.abs(stride) * -4;
    pose.frontThigh = stride * 0.48;
    pose.backThigh = -stride * 0.48;
    pose.frontShin = -stride * 0.22;
    pose.backShin = stride * 0.22;
    pose.frontUpperArm = -stride * 0.36;
    pose.backUpperArm = stride * 0.36;
  }
  if (fighter.state === 'crouch' || fighter.state === 'guardLow') {
    pose.crouch = 35;
    pose.torsoLean = 0.18;
    pose.frontThigh = 0.78;
    pose.frontShin = -0.9;
    pose.backThigh = -0.72;
    pose.backShin = 0.88;
    pose.frontUpperArm = 0.72;
    pose.frontLowerArm = 1.25;
    pose.backUpperArm = 0.25;
    pose.backLowerArm = 0.95;
  }
  if (fighter.state === 'guardHigh') {
    pose.torsoLean = -0.08;
    pose.frontUpperArm = 1.95;
    pose.frontLowerArm = 2.55;
    pose.backUpperArm = 1.45;
    pose.backLowerArm = 2.1;
  }
  if (fighter.state === 'jump') {
    pose.frontThigh = 0.72;
    pose.frontShin = -0.18;
    pose.backThigh = -0.48;
    pose.backShin = 0.35;
    pose.frontUpperArm = 0.9;
    pose.backUpperArm = -0.75;
    pose.rotation = -0.04;
  }
  if (fighter.state === 'hitHigh') {
    const recoil = Math.sin(Math.min(1, fighter.stateTime / 0.26) * Math.PI);
    pose.bodyX = -20 * recoil;
    pose.torsoLean = -0.46 * recoil;
    pose.headTilt = -0.32 * recoil;
    pose.frontUpperArm = -0.9;
    pose.frontLowerArm = -1.2;
    pose.backUpperArm = 0.95;
    pose.backLowerArm = 1.4;
  }
  if (fighter.state === 'hitLow') {
    pose.crouch = 24;
    pose.bodyX = -13;
    pose.torsoLean = -0.25;
    pose.frontThigh = 0.65;
    pose.frontShin = -0.65;
    pose.backThigh = -0.55;
    pose.backShin = 0.62;
    pose.backUpperArm = 0.9;
    pose.frontUpperArm = 0.35;
  }
  if (fighter.state === 'specialHit') {
    const pulse = Math.sin(Math.min(1, fighter.stateTime / 0.45) * Math.PI);
    pose.crouch = 32 + pulse * 8;
    pose.torsoLean = 0.55;
    pose.headTilt = 0.28;
    pose.frontUpperArm = 0.42;
    pose.frontLowerArm = 0.18;
    pose.backUpperArm = -0.32;
    pose.backLowerArm = -0.1;
    pose.frontThigh = 0.78;
    pose.frontShin = -0.9;
    pose.backThigh = -0.72;
    pose.backShin = 0.88;
  }
  if (fighter.state === 'knockdown' || fighter.state === 'ko') {
    const fall = easeInOut(Math.min(1, fighter.stateTime / 0.42));
    pose.rotation = mix(0, -1.34, fall);
    pose.bodyX = -22 * fall;
    pose.bodyY = 18 * fall;
    pose.frontUpperArm = 1.2;
    pose.backUpperArm = -1.1;
    pose.frontThigh = 0.5;
    pose.backThigh = -0.45;
  }
  if (fighter.state === 'victory') {
    pose.frontUpperArm = 2.8;
    pose.frontLowerArm = 3.05;
    pose.backUpperArm = -2.65;
    pose.backLowerArm = -2.95;
    pose.torsoLean = -0.08;
    pose.bob = -5;
  }

  if (fighter.state === 'attack' && fighter.currentMove) {
    const value = attackCurve(fighter);
    applyAttackPose(pose, fighter.currentMove, value);
  }
  return pose;
}

function applyAttackPose(pose: Pose, moveId: MoveId, value: number): void {
  switch (moveId) {
    case 'playerLight':
    case 'aiPalm':
      pose.torsoLean = 0.16 * value;
      pose.bodyX = 8 * value;
      pose.frontUpperArm = mix(0.42, 1.48, value);
      pose.frontLowerArm = mix(0.9, 1.57, value);
      pose.backUpperArm = mix(-0.32, 0.85, value);
      pose.backLowerArm = mix(0.2, 1.25, value);
      break;
    case 'playerHeavy':
    case 'aiSideKick':
      pose.torsoLean = -0.24 * value;
      pose.frontThigh = mix(0.12, 1.32, value);
      pose.frontShin = mix(-0.08, 1.48, value);
      pose.backThigh = -0.28;
      pose.backShin = 0.22;
      pose.frontUpperArm = -0.72;
      pose.backUpperArm = 0.9;
      break;
    case 'playerAirKick':
      pose.rotation = -0.12 * value;
      pose.frontThigh = mix(0.45, 1.38, value);
      pose.frontShin = mix(-0.2, 1.52, value);
      pose.backThigh = -0.62;
      pose.backShin = 0.35;
      pose.frontUpperArm = -0.8;
      pose.backUpperArm = 0.75;
      break;
    case 'playerDash':
      pose.torsoLean = 0.5 * value;
      pose.bodyX = 17 * value;
      pose.frontUpperArm = mix(0.42, 1.55, value);
      pose.frontLowerArm = mix(0.9, 1.57, value);
      pose.backUpperArm = -1.05;
      pose.backLowerArm = -0.55;
      pose.frontThigh = 0.38;
      pose.backThigh = -0.42;
      break;
    case 'aiSweep':
      pose.crouch = 41;
      pose.torsoLean = -0.12;
      pose.rotation = -0.2 * value;
      pose.frontThigh = mix(0.35, 1.48, value);
      pose.frontShin = mix(-0.15, 1.38, value);
      pose.backThigh = -0.85;
      pose.backShin = 0.95;
      pose.frontUpperArm = -0.8;
      pose.backUpperArm = 0.85;
      break;
    case 'aiGroinKick':
      pose.torsoLean = -0.1 * value;
      pose.crouch = 8 * (1 - value);
      pose.frontThigh = mix(0.1, 1.25, value);
      pose.frontShin = mix(-0.08, 1.45, value);
      pose.backThigh = -0.24;
      pose.backShin = 0.14;
      pose.frontUpperArm = -0.35;
      pose.frontLowerArm = 0.2;
      pose.backUpperArm = 0.78;
      pose.backLowerArm = 1.3;
      break;
  }
}

function capsule(ctx: CanvasRenderingContext2D, start: Point, end: Point, width: number, fill: string): void {
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = width + 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
  ctx.strokeStyle = fill;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
}

function circle(ctx: CanvasRenderingContext2D, point: Point, radius: number, fill: string): void {
  ctx.fillStyle = fill;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawShoe(ctx: CanvasRenderingContext2D, ankle: Point, angle: number, palette: FighterPalette): void {
  ctx.save();
  ctx.translate(ankle.x, ankle.y);
  ctx.rotate(-angle * 0.16);
  ctx.fillStyle = palette.shoe;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(-10, -7, 37, 17, 8);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(5, -2);
  ctx.lineTo(19, -2);
  ctx.stroke();
  ctx.restore();
}

function drawTorso(ctx: CanvasRenderingContext2D, pelvis: Point, shoulder: Point, palette: FighterPalette, feminine: boolean): void {
  const widthTop = feminine ? 37 : 42;
  const widthBottom = feminine ? 27 : 31;
  ctx.fillStyle = palette.jacket;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(shoulder.x - widthTop, shoulder.y + 5);
  ctx.quadraticCurveTo(shoulder.x - widthTop - 5, shoulder.y + 48, pelvis.x - widthBottom, pelvis.y - 7);
  ctx.lineTo(pelvis.x + widthBottom, pelvis.y - 7);
  ctx.quadraticCurveTo(shoulder.x + widthTop + 5, shoulder.y + 48, shoulder.x + widthTop, shoulder.y + 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.shirt;
  ctx.beginPath();
  ctx.moveTo(shoulder.x - 13, shoulder.y + 4);
  ctx.lineTo(shoulder.x + 13, shoulder.y + 4);
  ctx.lineTo(pelvis.x + 9, pelvis.y - 10);
  ctx.lineTo(pelvis.x - 9, pelvis.y - 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = palette.jacketShade;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pelvis.x, pelvis.y - 10);
  ctx.lineTo(shoulder.x, shoulder.y + 10);
  ctx.stroke();

  ctx.fillStyle = palette.jacketShade;
  ctx.beginPath();
  ctx.moveTo(pelvis.x - 18, pelvis.y - 11);
  ctx.lineTo(pelvis.x - 39, pelvis.y + 23);
  ctx.lineTo(pelvis.x - 4, pelvis.y + 10);
  ctx.closePath();
  ctx.fill();
}

function drawHead(ctx: CanvasRenderingContext2D, head: Point, palette: FighterPalette, feminine: boolean, tilt: number): void {
  ctx.save();
  ctx.translate(head.x, head.y);
  ctx.rotate(-tilt);

  if (feminine) {
    ctx.strokeStyle = palette.hairShade;
    ctx.lineCap = 'round';
    ctx.lineWidth = 22;
    ctx.beginPath();
    ctx.moveTo(-20, -18);
    ctx.quadraticCurveTo(-64, -28, -76, 18);
    ctx.stroke();
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(-55, -14);
    ctx.quadraticCurveTo(-89, 10, -93, 43);
    ctx.stroke();
  }

  ctx.fillStyle = palette.skin;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(0, 0, feminine ? 29 : 31, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.skinShade;
  ctx.beginPath();
  ctx.ellipse(-17, 2, 7, 18, -0.1, Math.PI / 2, Math.PI * 1.5);
  ctx.fill();

  ctx.fillStyle = palette.hair;
  ctx.beginPath();
  ctx.arc(0, -8, 35, Math.PI, Math.PI * 2);
  ctx.lineTo(31, 5);
  ctx.lineTo(18, -5);
  ctx.lineTo(9, 13);
  ctx.lineTo(-2, -8);
  ctx.lineTo(-14, 10);
  ctx.lineTo(-24, -10);
  ctx.lineTo(-33, 5);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(8, -2);
  ctx.lineTo(20, -4);
  ctx.stroke();
  ctx.fillStyle = palette.accent;
  ctx.beginPath();
  ctx.ellipse(17, 2, 3.5, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(18, 0, 1.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#8f514c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(10, 18);
  ctx.lineTo(19, 17);
  ctx.stroke();
  ctx.restore();
}

function drawVectorFighter(ctx: CanvasRenderingContext2D, fighter: FighterRuntime, time: number): void {
  const feminine = fighter.id === 'ai';
  const sourcePalette = feminine ? AI_PALETTE : PLAYER_PALETTE;
  const palette = fighter.flash > 0.15
    ? { ...sourcePalette, jacket: '#fff4c7', jacketShade: '#f5d76f', trousers: '#fff8df', hair: '#fff4c7' }
    : fighter.blockFlash > 0.15
      ? { ...sourcePalette, jacket: '#94eaff', jacketShade: '#53bdd4' }
      : sourcePalette;
  const pose = poseFor(fighter, time);

  ctx.save();
  ctx.translate(fighter.x + pose.bodyX * fighter.facing, fighter.y + pose.bodyY + pose.bob);
  ctx.scale(fighter.facing, 1);
  ctx.rotate(pose.rotation);

  ctx.fillStyle = 'rgba(20,31,42,.24)';
  ctx.beginPath();
  ctx.ellipse(0, 13, fighter.state === 'ko' ? 95 : 55, fighter.state === 'ko' ? 12 : 10, 0, 0, Math.PI * 2);
  ctx.fill();

  const pelvis: Point = { x: 0, y: -95 + pose.crouch };
  const shoulder: Point = { x: Math.sin(pose.torsoLean) * 77, y: pelvis.y - Math.cos(pose.torsoLean) * 77 };
  const neck: Point = { x: shoulder.x + Math.sin(pose.torsoLean) * 13, y: shoulder.y - 11 };
  const head: Point = { x: neck.x + Math.sin(pose.headTilt) * 28, y: neck.y - 32 };

  const backHip = { x: pelvis.x - 12, y: pelvis.y };
  const backKnee = pointFrom(backHip, pose.backThigh, 55);
  const backAnkle = pointFrom(backKnee, pose.backShin, 54);
  const frontHip = { x: pelvis.x + 13, y: pelvis.y };
  const frontKnee = pointFrom(frontHip, pose.frontThigh, 56);
  const frontAnkle = pointFrom(frontKnee, pose.frontShin, 54);

  capsule(ctx, backHip, backKnee, 21, palette.trousers);
  capsule(ctx, backKnee, backAnkle, 18, palette.trousers);
  drawShoe(ctx, backAnkle, pose.backShin, palette);

  const backShoulder = { x: shoulder.x - 25, y: shoulder.y + 10 };
  const backElbow = pointFrom(backShoulder, pose.backUpperArm, 43);
  const backHand = pointFrom(backElbow, pose.backLowerArm, 39);
  capsule(ctx, backShoulder, backElbow, 17, palette.jacketShade);
  capsule(ctx, backElbow, backHand, 14, palette.skinShade);
  circle(ctx, backHand, 9, palette.skinShade);

  drawTorso(ctx, pelvis, shoulder, palette, feminine);
  ctx.fillStyle = palette.trousers;
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(pelvis.x - 29, pelvis.y - 14, 58, 32, 11);
  ctx.fill();
  ctx.stroke();

  capsule(ctx, frontHip, frontKnee, 23, palette.trousers);
  capsule(ctx, frontKnee, frontAnkle, 19, palette.trousers);
  drawShoe(ctx, frontAnkle, pose.frontShin, palette);

  const frontShoulder = { x: shoulder.x + 25, y: shoulder.y + 10 };
  const frontElbow = pointFrom(frontShoulder, pose.frontUpperArm, 45);
  const frontHand = pointFrom(frontElbow, pose.frontLowerArm, 41);
  capsule(ctx, frontShoulder, frontElbow, 18, palette.jacket);
  capsule(ctx, frontElbow, frontHand, 15, palette.skin);
  circle(ctx, frontHand, 9.5, palette.skin);

  capsule(ctx, shoulder, neck, 17, palette.skinShade);
  drawHead(ctx, head, palette, feminine, pose.headTilt);

  if (fighter.state === 'specialHit') {
    ctx.fillStyle = '#ffe96b';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    for (let index = 0; index < 3; index += 1) {
      const angle = time * 3.8 + (index * Math.PI * 2) / 3;
      const sx = head.x + Math.cos(angle) * 50;
      const sy = head.y - 35 + Math.sin(angle) * 12;
      drawStar(ctx, sx, sy, 10, 4);
    }
  }
  ctx.restore();
}

function spriteFrameFor(fighter: FighterRuntime): number {
  if (fighter.state === 'attack' && fighter.currentMove) {
    if (fighter.currentMove === 'aiGroinKick') {
      const move = MOVES.aiGroinKick;
      return fighter.moveTime >= move.startup && fighter.moveTime <= move.startup + move.active ? 6 : 7;
    }
    const attackFrames: Partial<Record<MoveId, number>> = {
      playerLight: 4,
      playerHeavy: 5,
      playerDash: 6,
      playerAirKick: 7,
      aiPalm: 4,
      aiSideKick: 5,
      aiSweep: 6,
    };
    return attackFrames[fighter.currentMove] ?? 0;
  }

  switch (fighter.state) {
    case 'walk': return 1;
    case 'crouch':
    case 'guardLow': return 2;
    case 'guardHigh': return fighter.id === 'ai' ? 2 : 0;
    case 'jump': return 3;
    case 'hitHigh': return 8;
    case 'hitLow':
    case 'specialHit': return 9;
    case 'knockdown':
    case 'ko': return 10;
    case 'victory': return 11;
    default: return 0;
  }
}

function drawGroundShadow(ctx: CanvasRenderingContext2D, fighter: FighterRuntime): void {
  const altitude = Math.max(0, Math.min(1, (GROUND_Y - fighter.y) / 190));
  const knockedDown = fighter.state === 'ko' || fighter.state === 'knockdown';
  ctx.save();
  ctx.globalAlpha = 0.25 - altitude * 0.12;
  ctx.fillStyle = '#142331';
  ctx.beginPath();
  ctx.ellipse(
    fighter.x,
    GROUND_Y + 10,
    knockedDown ? 104 : 58 - altitude * 18,
    knockedDown ? 12 : 10 - altitude * 2,
    0,
    0,
    Math.PI * 2,
  );
  ctx.fill();
  ctx.restore();
}

function drawSpriteFighter(
  ctx: CanvasRenderingContext2D,
  fighter: FighterRuntime,
  spriteFrames: FighterSpriteFrame[],
  time: number,
): void {
  drawGroundShadow(ctx, fighter);
  const frame = spriteFrames[spriteFrameFor(fighter)] ?? spriteFrames[0];
  if (!frame) return;
  const displayHeight = fighter.id === 'player' ? 342 : 336;
  const scale = displayHeight / frame.cellHeight;
  const idleBob = fighter.state === 'idle' ? Math.sin(time * 4.2 + (fighter.id === 'ai' ? 1.2 : 0)) * 2.2 : 0;
  const walkBob = fighter.state === 'walk' ? -Math.abs(Math.sin(time * 10.5)) * 3.5 : 0;
  const drive = fighter.state === 'attack' ? attackCurve(fighter) * (fighter.currentMove === 'playerDash' ? 10 : 6) : 0;
  const hitRock = fighter.state === 'hitHigh' ? -Math.sin(Math.min(1, fighter.stateTime / 0.28) * Math.PI) * 7 : 0;
  const baseDirection = fighter.id === 'player' ? fighter.facing : -fighter.facing;

  ctx.save();
  ctx.translate(fighter.x + fighter.facing * drive, fighter.y + idleBob + walkBob);
  ctx.rotate(hitRock * 0.006 * fighter.facing);
  ctx.scale(baseDirection, 1);
  if (fighter.flash > 0.15) ctx.filter = 'brightness(1.7) saturate(.55)';
  else if (fighter.blockFlash > 0.15) ctx.filter = 'brightness(1.28) saturate(1.35) hue-rotate(145deg)';
  else ctx.filter = 'none';
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    frame.image,
    (frame.offsetX - frame.cellWidth / 2) * scale,
    (frame.offsetY - frame.cellHeight) * scale + 23,
    frame.image.width * scale,
    frame.image.height * scale,
  );
  ctx.restore();
}

function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, outer: number, inner: number): void {
  ctx.beginPath();
  for (let index = 0; index < 10; index += 1) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (Math.PI * 2 * index) / 10;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (index === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawFallbackStreet(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  sky.addColorStop(0, '#62c8fa');
  sky.addColorStop(0.64, '#ebf8ff');
  sky.addColorStop(1, '#f7d4a5');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  ctx.fillStyle = '#edd9ba';
  ctx.fillRect(0, 300, GAME_WIDTH, 238);
  ctx.fillStyle = '#334b5c';
  for (let x = 24; x < GAME_WIDTH; x += 228) ctx.fillRect(x, 356, 168, 116);
  ctx.fillStyle = '#65717a';
  ctx.fillRect(0, 535, GAME_WIDTH, 185);
}

function drawEnvironment(ctx: CanvasRenderingContext2D, background: HTMLImageElement | null, time: number): void {
  if (background?.complete && background.naturalWidth > 0) ctx.drawImage(background, 0, 0, GAME_WIDTH, GAME_HEIGHT);
  else drawFallbackStreet(ctx);

  const sunWash = ctx.createLinearGradient(0, 0, 0, GAME_HEIGHT);
  sunWash.addColorStop(0, 'rgba(255,255,255,.03)');
  sunWash.addColorStop(0.67, 'rgba(255,242,203,.05)');
  sunWash.addColorStop(1, 'rgba(33,45,58,.14)');
  ctx.fillStyle = sunWash;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

  ctx.fillStyle = 'rgba(255,250,231,.92)';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(939, 307, 136, 48, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = OUTLINE;
  ctx.font = '800 21px "Yu Gothic UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('喫茶 ひより', 1007, 339);

  ctx.globalAlpha = 0.15;
  ctx.fillStyle = '#fff7cc';
  for (let index = 0; index < 4; index += 1) {
    const x = ((time * 13 + index * 353) % 1500) - 100;
    ctx.beginPath();
    ctx.ellipse(x, 510 + index * 17, 85, 5, -0.08, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawEffect(ctx: CanvasRenderingContext2D, effect: ImpactEffect): void {
  const progress = effect.age / effect.life;
  const fade = 1 - progress;
  ctx.save();
  ctx.translate(effect.x, effect.y);
  ctx.scale(effect.facing, 1);
  ctx.globalAlpha = fade;

  if (effect.kind === 'airJump') {
    ctx.strokeStyle = '#baf6ff';
    ctx.lineWidth = 5 * fade + 1;
    ctx.beginPath();
    ctx.ellipse(0, 0, 48 * (0.45 + progress), 19 * (0.45 + progress), 0, 0, Math.PI * 2);
    ctx.stroke();
    for (let index = 0; index < 6; index += 1) {
      const angle = (Math.PI * 2 * index) / 6 + 0.35;
      const distance = 18 + progress * 48;
      ctx.fillStyle = index % 2 === 0 ? '#ffffff' : '#68dff4';
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * distance, Math.sin(angle) * distance * 0.56, 4.5 * fade, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (effect.kind === 'dust') {
    ctx.fillStyle = '#f6e4c6';
    for (let index = 0; index < 5; index += 1) {
      const x = (index - 2) * 13 + progress * (index - 2) * 18;
      const y = -progress * (12 + index * 3);
      ctx.beginPath();
      ctx.arc(x, y, 8 * fade + 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  const size = effect.kind === 'special' ? 74 : effect.kind === 'heavy' ? 55 : 42;
  ctx.strokeStyle = effect.kind === 'block' ? '#75e5ff' : '#fff08a';
  ctx.lineWidth = 7 * fade + 2;
  ctx.beginPath();
  ctx.arc(0, 0, size * (0.35 + progress), 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = effect.kind === 'block' ? '#82eaff' : effect.kind === 'special' ? '#ff6c85' : '#ffe96b';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  drawStar(ctx, 0, 0, size * (1 - progress * 0.25), size * 0.38);

  for (let index = 0; index < 7; index += 1) {
    const angle = (Math.PI * 2 * index) / 7;
    const distance = progress * size * 1.45;
    ctx.fillStyle = index % 2 ? '#fff6c9' : '#ff8b75';
    ctx.beginPath();
    ctx.arc(Math.cos(angle) * distance, Math.sin(angle) * distance, 6 * fade, 0, Math.PI * 2);
    ctx.fill();
  }

  if (effect.label && progress < 0.72) {
    ctx.scale(effect.facing, 1);
    ctx.rotate(-0.12);
    ctx.font = `900 ${effect.kind === 'special' ? 38 : 29}px "Yu Gothic UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#fffdf4';
    ctx.strokeText(effect.label, 12, -size - 12);
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.strokeText(effect.label, 12, -size - 12);
    ctx.fillStyle = effect.kind === 'block' ? '#47bcd4' : '#e94f68';
    ctx.fillText(effect.label, 12, -size - 12);
  }
  ctx.restore();
}

function drawAnnouncement(ctx: CanvasRenderingContext2D, snapshot: GameSnapshot): void {
  if (snapshot.announcementTime <= 0) return;
  const fade = Math.min(1, snapshot.announcementTime * 3);
  const scale = 1 + Math.min(0.35, snapshot.announcementTime * 0.08);
  ctx.save();
  ctx.translate(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 34);
  ctx.scale(scale, scale);
  ctx.globalAlpha = fade;
  ctx.rotate(-0.025);
  ctx.textAlign = 'center';
  ctx.font = '1000 78px "Yu Gothic UI", sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#fff9e9';
  ctx.strokeText(snapshot.announcement, 0, 0);
  ctx.lineWidth = 9;
  ctx.strokeStyle = OUTLINE;
  ctx.strokeText(snapshot.announcement, 0, 0);
  ctx.fillStyle = snapshot.announcement.includes('凛') ? '#e04e67' : '#f4bd48';
  ctx.fillText(snapshot.announcement, 0, 0);
  ctx.restore();
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  snapshot: GameSnapshot,
  background: HTMLImageElement | null,
  fighterArt: FighterArtSources,
  time: number,
): void {
  ctx.clearRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  const shakeX = snapshot.shake > 0 ? (Math.random() - 0.5) * snapshot.shake : 0;
  const shakeY = snapshot.shake > 0 ? (Math.random() - 0.5) * snapshot.shake * 0.6 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);
  drawEnvironment(ctx, background, time);

  if (snapshot.player.currentMove === 'playerDash' || snapshot.ai.currentMove === 'aiGroinKick') {
    ctx.strokeStyle = 'rgba(255,255,255,.45)';
    ctx.lineWidth = 5;
    for (let index = 0; index < 9; index += 1) {
      const y = 270 + index * 34;
      ctx.beginPath();
      ctx.moveTo(index % 2 ? 30 : 840, y);
      ctx.lineTo(index % 2 ? 390 : 1250, y - 24);
      ctx.stroke();
    }
  }

  const fighters = [snapshot.ai, snapshot.player].sort((a, b) => a.x - b.x);
  fighters.forEach((fighter) => {
    const spriteFrames = fighter.id === 'player' ? fighterArt.player : fighterArt.ai;
    if (spriteFrames) drawSpriteFighter(ctx, fighter, spriteFrames, time);
    else drawVectorFighter(ctx, fighter, time);
  });
  snapshot.effects.forEach((effect) => drawEffect(ctx, effect));
  ctx.restore();
  drawAnnouncement(ctx, snapshot);
}
