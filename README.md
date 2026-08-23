# 昼街对决（HIRUMACHI DUEL）

一款运行在桌面浏览器中的日漫风单人 2D 格斗游戏。操控悠真，在日本白昼街道迎战会观察距离、格挡并寻找下段破绽的 CPU 格斗家凛。

## 在线试玩

🎮 **[打开公开游戏站点](https://hirumachi-duel.pages.dev/)**

无需注册或登录，打开即可开始游戏。

![昼街对决游戏主视觉](public/og.png)

## 游戏特色

- 玩家角色悠真（24 岁）与 CPU 角色凛（23 岁）均为原创成年角色。
- 高精度日漫赛璐璐角色立绘，包含移动、跳跃、攻防、受击、倒地和胜利动作。
- 支持轻拳、重踢、空中踢、二段跳、高低段防御和气势特殊技。
- 角色攻击拥有前摇、生效与收招，命中框跟随实际拳脚动作，每次挥击只结算一次。
- 普通、重击、格挡与特殊技拥有定格、闪白、粒子、击退、震屏和合成音效反馈。
- 三局两胜，每回合 60 秒；平血超时进入 10 秒“一击决胜”。
- 凛会根据距离、生命、气势和冷却作出攻防决策，并保留自然反应延迟。
- 无血、无伤口、无解剖细节的街机化表现。

## 操作

| 按键 | 操作 |
|---|---|
| `A` / `D` 或 `←` / `→` | 左右移动 |
| `W` 或 `↑` | 跳跃；空中再次按下可二段跳并越过对手 |
| `S` 或 `↓` | 下蹲 |
| `J` | 轻拳 |
| `K` | 重踢；空中使用时为飞身踢 |
| `L` | 特殊技“苍闪突拳”，消耗 40 点气势 |
| `Space` | 站立防御 |
| `S` + `Space` | 下段防御 |
| `Enter` | 开始对战 / 重新挑战 |
| `Esc` | 暂停 / 继续 |

## 技术栈

- Next.js 16、React 19、TypeScript
- Canvas 2D、Web Audio API
- Vinext、Vite 8
- Vitest、ESLint
- Cloudflare Pages

## 本地运行

需要 Node.js 22.13.0 或更高版本。

```bash
npm install
npm run dev
```

## 测试与构建

```bash
npm test
npm run lint
npx tsc --noEmit

# 应用构建
npm run build

# Cloudflare Pages 静态构建
npm run build:static
npm run preview:static
```

Cloudflare Pages 使用 `npm run build:static` 构建，输出目录为 `public-build`。

## 项目结构

```text
app/game/FightingGame.tsx  页面、输入、HUD 与音效
app/game/engine.ts         格斗规则、AI 和回合逻辑
app/game/renderer.ts       Canvas 场景与角色动作渲染
app/game/engine.test.ts    游戏规则自动测试
public/                    背景、角色动作图与分享图素材
vite.static.config.ts      静态站点构建配置
```

## 素材说明

游戏人物、街道场景和可见品牌均为本项目原创设计。角色素材的生成方式与完整提示词记录在 [`ART_ASSET_LOG.md`](ART_ASSET_LOG.md)。
