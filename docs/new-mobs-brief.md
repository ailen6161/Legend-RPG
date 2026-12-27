# 새 차원 남은 포탈 몬스터 구상

> **2026.12.27: 다섯 마리와 사냥터를 모두 만들었어요.** 특기 = js/nd2-mobs.js, 땅 = `tools/build-new-dims.py`. 아래 글은 처음 구상이에요(숫자는 게임 쪽이 맞아요).

유저 2026.12.26: "신규 차원 남은 포탈 채울 몬스터 구상 좀"

입구 방의 룬 타일은 여섯 칸인데 숲은 네 칸, 도서관은 세 칸만 차 있어요. 숲 2곳 + 도서관 3곳이면 꽉 차요. 이미 있는 사냥터와 보스의 레벨은 그대로예요.

| 차원 | 레벨 | 몬스터 | 한 줄 |
| --- | --- | --- | --- |
| 숲 | 1371~1400 | **버섯뿔 사슴** | 돌진을 피하면 나무에 박혀 빈틈이 생겨요 |
| 숲 | 1401~1430 | **호박 전갈** | 호박 덩이에 맞으면 잠깐 굳어요 |
| (숲 보스) | 1500 | 세계수의 그림자 | 그대로 |
| 도서관 | 1591~1620 | **움직이는 마도서** | 전에 정한 몬스터, 그림만 있으면 돼요 |
| 도서관 | 1621~1650 | **잉크 표범** | 잉크 웅덩이 속으로 숨었다가 다른 웅덩이에서 튀어나와요 |
| 도서관 | 1651~1680 | **모래시계 기사** | 3초 전 체력으로 되돌아가요 |
| (도서관 보스) | 1750 | 금서의 수호자 | 그대로 |

지금 있는 몬스터가 둥근 것 · 사람 모양 · 나는 것 위주라, 새 몬스터는 **네발짐승 · 벌레 · 갑옷**으로 골라 멀리서도 구별돼요.

## 어떻게 싸우나

### 버섯뿔 사슴 (숲, Lv.1371)
- 사는 곳: 이끼 낀 넓은 풀밭. 거꾸로 선 나무가 드문드문 있어요
- 기본: 뿔로 들이받기
- 특기 1 **돌진**: 1초 동안 발을 구르고 곧게 달려요. 나무나 벽에 박으면 2초 동안 기절해서 이때 때리면 아파해요
- 특기 2 **포자 울음**: 뿔의 버섯이 빛나며 둘레에 느려지는 포자를 뿌려요
- 재료: 빛나는 뿔 조각 · 사슴 이끼털 · 버섯 등불

### 호박 전갈 (숲, Lv.1401)
- 사는 곳: 호박색 고치가 매달린 뿌리 굴
- 기본: 집게로 집기
- 특기 1 **호박 침**: 꼬리로 끈끈한 호박을 쏴요. 맞으면 1초 동안 못 움직여요 (바닥에 떨어질 자리가 먼저 보여요)
- 특기 2 **호박 껍질**: 체력이 반이 되면 껍질을 둘러 받는 피해가 줄어요. 여러 번 때리면 깨져요
- 재료: 굳은 호박 · 전갈 집게 · 독침

### 움직이는 마도서 (도서관, Lv.1591)
- 전에 정한 몬스터예요. 장비 그림은 이미 받았고, 몬스터 그림만 있으면 바로 넣을 수 있어요 (아래 3번)

### 잉크 표범 (도서관, Lv.1621)
- 사는 곳: 잉크가 쏟아진 서고. 바닥에 웅덩이가 있어요
- 기본: 앞발로 두 번 할퀴기
- 특기 1 **잉크 숨기**: 웅덩이로 녹아들었다가 가까운 웅덩이에서 덮쳐요. 나올 웅덩이가 먼저 부글거려요
- 특기 2 **꼬리 붓질**: 꼬리로 바닥에 반달 모양 잉크를 그려요. 밟으면 느려져요
- 재료: 살아 있는 잉크 · 표범 꼬리붓 · 검은 유리 눈

### 모래시계 기사 (도서관, Lv.1651)
- 사는 곳: 멈춘 시계탑 전당. 금빛 톱니와 모래가 흩어져 있어요
- 기본: 시곗바늘 창으로 찌르기
- 특기 1 **되감기**: 가슴의 모래시계를 뒤집어요. 1.5초 안에 충분히 때리면 끊기고, 못 끊으면 3초 전 체력으로 돌아가요 (한 마리에 한 번만)
- 특기 2 **느린 시간**: 둥근 모래 고리를 깔아요. 안에 있으면 공격 속도가 느려져요
- 재료: 시간의 모래 · 부러진 시곗바늘 · 금 톱니

마음에 안 들면 바꿔 넣을 후보: 숲 **거꾸로 매달린 올빼미**(그림자가 보인 자리로 덮쳐요), 도서관 **종이접기 용**(접었다 펴며 모양을 바꿔요).

## 이미지 AI 프롬프트 (7장)

지형은 전에 준 숲 · 도서관 그림으로 새로 짤 수 있어서 안 그려도 돼요. 숲은 바탕이 #0000FF, 도서관은 #FF00FF예요.

### 1. 버섯뿔 사슴

```text
Pixel art monster sprite sheet, one single monster: a mushroom-antlered stag, a big proud forest deer with cream-white fur, moss on its back, and huge crimson antlers with small glowing amber mushrooms growing on them.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: lowers its head and hits with its antlers.
Row 3: skill 1: stamps its hoof, then charges forward at full speed, last frame: dizzy after hitting a tree.
Row 4: skill 2: raises its head and roars while its antler mushrooms glow and release spores.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: charge dust trail, spore cloud ring seen from above, amber glow burst, broken antler piece, dizzy stars, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 2. 호박 전갈

```text
Pixel art monster sprite sheet, one single monster: an amber scorpion, a wide low scorpion with a glossy orange amber shell that you can see light through, thick bark-brown legs, two big claws and a tall curled tail with a glowing golden stinger.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: snaps with its big claw.
Row 3: skill 1: bends its tail back and shoots a sticky ball of amber.
Row 4: skill 2: covers itself with a thick amber crystal shell, last frame: the shell breaks.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: amber ball projectile, amber splash puddle on the floor, amber crystal that traps a person (empty inside), shell fragments, poison drop, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 3. 움직이는 마도서 (먼저)

```text
Pixel art monster sprite sheet, one single monster: a living spell book, a floating thick crimson leather book with gold corners, sharp paper teeth, one big yellow eye on the cover and small paper arms.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: snaps forward and bites with its pages.
Row 3: skill 1: opens wide and shoots flying pages.
Row 4: skill 2: draws a glowing rune and fires a beam.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: flying page projectile, rune circle, beam segment, ink puddle on the floor, page burst, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 4. 잉크 표범

```text
Pixel art monster sprite sheet, one single monster: an ink panther, a sleek big cat made of shiny black ink with a bright white and gold outline of light, glowing golden eyes, and a tail that ends like a wet paint brush with red ink.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: scratches twice with its front paws.
Row 3: skill 1: melts down into an ink puddle and then jumps out of it with open claws.
Row 4: skill 2: swings its brush tail and paints a red curved line.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: ink puddle on the floor (calm), ink puddle bubbling, red crescent ink stroke, ink splash, claw slash, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 5. 모래시계 기사

```text
Pixel art monster sprite sheet, one single monster: an hourglass knight, a tall knight in cream-white and brass armor with a big glowing hourglass inside its open chest, a clock-ring behind its helmet, holding a long spear shaped like a clock hand.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: stabs forward with its clock-hand spear.
Row 3: skill 1: turns the hourglass in its chest upside down while golden sand flows upward around it.
Row 4: skill 2: hits the floor with the spear and a ring of golden sand spreads.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: golden sand ring on the floor seen from above, rewinding clock circle, flying clock hand, falling golden sand, brass gears flying, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 6. 장비 · 사슴, 전갈

```text
Pixel art equipment icon sheet for an RPG.
Style: crisp 16-bit pixel art, hard pixel edges, no blur, no anti-aliasing, light from the top-left.
2 item sets. Each set uses exactly 2 rows of 7 equal cells, one item centered in each cell, all icons the same size.
First row of a set, left to right: greatsword, longbow, magic staff, dagger, scythe, helmet, chest armor.
Second row of a set, left to right: boots, ring, necklace, crafting material 1, crafting material 2, crafting material 3, empty cell.
All weapons stand perfectly vertical with the tip pointing up. One weapon per cell.
Set 1 (rows 1-2): mushroom stag set, cream-white antler bone with crimson red cloth and small amber mushrooms. Materials: glowing antler piece, tuft of moss fur, mushroom lantern.
Set 2 (rows 3-4): amber scorpion set, glossy clear orange amber with dark bark-brown metal. Materials: hard amber lump, scorpion claw, golden stinger.
Item colors: cream-white, crimson and bright amber with a bright thin outer rim. Do NOT use green or teal as the main color, because the floor of this area is dark teal-green and the items must pop out.
Simple bold shapes that are still readable at 24 pixels.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 7. 장비 · 표범, 모래시계

```text
Pixel art equipment icon sheet for an RPG.
Style: crisp 16-bit pixel art, hard pixel edges, no blur, no anti-aliasing, light from the top-left.
2 item sets. Each set uses exactly 2 rows of 7 equal cells, one item centered in each cell, all icons the same size.
First row of a set, left to right: greatsword, longbow, magic staff, dagger, scythe, helmet, chest armor.
Second row of a set, left to right: boots, ring, necklace, crafting material 1, crafting material 2, crafting material 3, empty cell.
All weapons stand perfectly vertical with the tip pointing up. One weapon per cell.
Set 1 (rows 1-2): ink panther set, bright white and gold with crimson ink patterns and brush shapes. Materials: living ink bottle, brush-shaped panther tail, black glass eye with a gold rim.
Set 2 (rows 3-4): hourglass set, polished brass and cream-white with clear glass full of golden sand. Materials: small pile of time sand, broken clock hand, golden gear.
Item colors: bright silver-white, warm gold and crimson red with a bright thin outer rim. Do NOT use navy, blue or purple as the main color, because the floor of this area is dark blue and the items must pop out.
Simple bold shapes that are still readable at 24 pixels.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```
