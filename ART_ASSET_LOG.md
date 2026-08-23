# 《昼街对决》角色素材生成记录

生成方式：内置 `imagegen`（新图生成与一次背景提取尝试）。人物均为原创成年角色；用户提供图片只用于日漫绘制完成度参考，没有复制其中人物、服装、构图、场景或水印。

最终站点素材：

- `public/fighters/yuma-actions.png` — 1448×1086，32 位 RGBA
- `public/fighters/rin-actions.png` — 1513×1040，32 位 RGBA

## 悠真：最终视觉源提示词

```text
Use case: stylized-concept
Asset type: production-ready 4-column by 3-row transparent full-body animation atlas for an original 2D browser fighting game
Input images: Image 1 is a rendering-quality reference only. Borrow only the high-detail Japanese-anime finish: luminous layered eyes, refined facial features, individual glossy hair locks, clean confident linework, soft skin gradients, and polished cel shading. Do not copy any character, hairstyle, clothing, beach setting, pose, composition, or watermark from Image 1.
Primary request: Create twelve consistent full-body poses of the same original adult male fighter named Yuma, age 24, slender and lightly athletic with no exaggerated muscles. He has short layered navy-black hair, cool cyan-gray eyes, a fitted blue casual jacket over a cream crew-neck shirt, tailored dark charcoal trousers, and clean blue-and-white street sneakers.
Style/medium: premium modern Japanese anime game illustration, highly detailed face and hair comparable in finish to a polished character key visual, elegant seven-head adult proportions, crisp cel shading with subtle gradient highlights, clean silhouette suitable for a fighting-game sprite.
Composition/framing: one landscape transparent PNG arranged as an exact 4 columns × 3 rows atlas of equal-sized cells. Every cell contains exactly one complete uncropped full-body Yuma at the same scale and ground baseline, side-view or slight three-quarter fighting-game view facing right. Keep generous clear space around every figure. Maintain exactly the same face, hair, outfit, colors, body proportions, and adult identity in all twelve cells.
Pose order, left to right:
Row 1: alert idle fighting stance; forward walking stride; low crouching guard; airborne second-jump tuck with both feet off the ground.
Row 2: fast straight punch; high forward roundhouse heavy kick; forward rushing punch with body lean; airborne forward kick.
Row 3: upper-body hit recoil; curled low-hit reaction protecting the lower abdomen/groin in a nonsexual arcade manner; knocked down on his side; confident victory pose.
Lighting/mood: bright neutral studio illumination with soft white-gold highlights and readable two-step cel shadows.
Constraints: genuinely transparent background and preserved alpha; no scenery; no floor; no cast shadows; no panels or cell borders; no text; no labels; no symbols; no logos; no trademarks; no watermark; no weapons; no blood; no wounds; no anatomical detail; no sexual framing; practical modest clothing; exactly twelve figures and no extras.
Avoid: chibi or super-deformed proportions, oversized head, child or teen appearance, muscular bodybuilder physique, swimsuit, exposed torso, fan-service pose, copied franchise character, inconsistent outfit, cropped shoes, cropped hair, merged limbs, extra fingers, duplicate figures, background color, grid lines, glow effects, motion trails.
```

## 悠真：未采用的内置背景提取尝试

该次调用仍输出烘焙棋盘格，因此未作为站点素材；最终只对视觉源做了透明通道提取，没有改画人物。

```text
Use case: background-extraction
Asset type: corrected production sprite atlas with genuine alpha transparency
Input images: Image 1 is the exact edit target.
Primary request: Remove only the baked pale gray-and-white checkerboard background from every empty area and replace it with genuine transparent alpha.
Constraints: preserve the exact 1448×1086 canvas size, exact 4-column × 3-row layout, all twelve male figures, their positions, scale, identity, faces, hair, clothing, anatomy, colors, linework, shading, and poses. Do not redraw, redesign, move, crop, resize, add, remove, or merge any figure. Preserve clean anti-aliased edges around hair, fingers, clothing, and shoes with no white halo. Empty areas must have alpha 0.
Avoid: visible checkerboard, solid background color, background texture, grid lines, shadows, text, watermark, extra figures, altered pose, altered clothing, altered face.
```

## 凛：最终视觉源提示词

```text
Use case: stylized-concept
Asset type: production-ready transparent 2D fighting-game character action sprite sheet, one single image containing exactly 12 full-body poses

Input images: Image 1 is a rendering-quality reference only. Use it only as a loose benchmark for polished modern Japanese anime rendering: crisp clean linework, refined cel shading, luminous detailed eyes, and carefully separated hair strands. Do NOT copy, trace, or reproduce any person, face, hairstyle, body, pose, swimsuit, beach, background, composition, signature, watermark, or other content from Image 1.

Primary request: Create an entirely original action pose sheet for the character “Rin,” a clearly adult 23-year-old woman. Show the exact same character identity and exact same outfit in all twelve cells.

Character identity: Mature 23-year-old adult facial structure and proportions; slender, light, non-muscular build; approximately seven heads tall; long dark-purple hair tied in one practical high ponytail; consistent face, hairline, ponytail length, body proportions, and colors in every pose. She is focused, capable, and non-sexualized.

Clothing invariant in every cell: red casual jacket, fully covering beige turtleneck top, full-length dark charcoal-gray trousers, and practical athletic sneakers. The outfit must stay identical in design, layers, coverage, and colors across all twelve poses. No exposed midriff, cleavage, underwear, or bare legs.

Style/medium: High-detail original Japanese anime cel illustration for a 2D fighting game. Crisp silhouette, clean confident outlines, controlled cel-shaded volume, refined adult eyes, individually readable dark-purple hair locks, natural hands, accurate limbs, polished game-production finish. Not chibi and not childlike.

Viewpoint and orientation: Consistent classic side-view fighting-game camera. In every cell Rin is shown primarily in profile or three-quarter profile facing toward the viewer’s LEFT. Keep a consistent apparent character scale. Every pose must show her complete body from the top of the ponytail to the soles of both shoes, never cropped.

Canvas and grid: One wide sprite-sheet canvas with a STRICT 4-column × 3-row layout: exactly twelve equal-sized rectangular cells, read left-to-right and top-to-bottom. Each cell contains exactly one depiction of Rin. Use even transparent gutters between cells so limbs and ponytail never cross into another cell. The cells are implied only by placement: absolutely no visible grid lines, borders, panels, boxes, labels, numbers, or text. Center each full-body pose within its own equal cell with generous transparent padding.

Exact action order:
Row 1, column 1 — IDLE: balanced ready stance facing left, hands prepared, subtle natural weight distribution.
Row 1, column 2 — FORWARD WALK: a clear forward walking step toward the left, readable heel-to-toe motion and gentle arm counter-swing.
Row 1, column 3 — HIGH GUARD: forearms raised clearly to protect head and upper torso, stable defensive stance facing left.
Row 1, column 4 — JUMP: clearly airborne with both shoes separated from the implied floor plane, knees naturally bent, full body and ponytail contained inside the cell.
Row 2, column 1 — PALM STRIKE: decisive open-palm strike extending toward the left, rear hand guarding, no impact effect.
Row 2, column 2 — SIDE KICK: clear side kick toward the left with one leg extended and the supporting body balanced, complete limbs visible.
Row 2, column 3 — SPINNING SWEEP KICK: readable rotating torso and a broad low sweeping kick toward the left, dynamic but anatomically clear, complete silhouette.
Row 2, column 4 — LOW UPWARD KICK WITH CLEAR ANTICIPATION: a low compressed preparatory stance before the upward kick, kicking leg visibly chambered low and back, torso coiled, arms braced; unmistakable wind-up/anticipation rather than the strike’s impact frame.
Row 3, column 1 — HIGH HIT REACTION: non-graphic upper-level hit reaction, head and shoulders recoiling while balance breaks, no attacker and no impact effect.
Row 3, column 2 — CURLED LOW SPECIAL HIT REACTION: fully clothed, non-sexual defensive curl low to the ground, knees bent, torso folded inward, arms protectively crossed over the abdomen; readable as a stylized fighting-game damage reaction, with no anatomical detail, fetish framing, or suggestive pose.
Row 3, column 3 — SIDE-LYING KNOCKDOWN: fully clothed side-on fallen pose lying on her side, complete body and ponytail visible, contained within the cell, non-graphic and non-sexual.
Row 3, column 4 — VICTORY: upright mature victory stance facing left, calm confident expression, one fist raised modestly, complete full-body silhouette.

Background/output: Genuine transparent RGBA background across the entire canvas and inside every gap. Preserve real alpha transparency. No white background, no colored background, no gray background, no checkerboard pattern, no floor, no horizon, no scenery, and no backdrop.

Constraints: exactly 4 columns and exactly 3 rows; exactly 12 equal cells; exactly one pose in every cell; exact row-major action order; same adult identity and same outfit throughout; full-body uncropped character in every cell; left-facing side-view fighting-game orientation; clean transparent separation; natural anatomy; five fingers when visible.

Avoid: any text; action names; letters; numbers; labels; borders; grid lines; cell frames; shadows; ground shadows; reflections; motion trails; speed lines; impact flashes; particles; special effects; weapons; props; scenery; logos; trademarks; signatures; watermarks; beach; ocean; swimsuits; bikinis; lingerie; nudity; sexualization; fetish posing; exposed skin beyond face and hands; childlike or teenage appearance; chibi proportions; oversized head; muscular body; blood; bruises; wounds; gore; anatomical detail; extra people; duplicate figures within a cell; inconsistent clothing; costume changes; incorrect grid order; cropped hair; cropped hands; cropped feet; merged cells; overlapping neighboring poses.
```
