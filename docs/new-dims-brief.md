# 새 차원 두 곳 — 이미지 AI 프롬프트

유저 2026.12.23: 거꾸로 된 숲 · 무너진 마법사의 도시(별빛 도서관). "배경이랑 아이템이 비슷해서 구별이 안 됨, 오브젝트에 계속 부딪힘" → 바닥은 어둡고 차분하게, 막는 물건은 진한 테두리와 다른 색, 장비는 바닥과 반대 색.
이름·수가 정해진 것은 유저가 준 것(포자 슬라임 · 덩굴 암살자 · 세계수의 그림자 / 움직이는 마도서 · 별빛 유령 · 금서의 수호자), 나머지(꿈나방 · 뿌리 거인 · 천구의 골렘 · 타락한 사서)는 제안.
바탕을 투명으로 못 만들면 숲은 #0000FF, 도서관은 #FF00FF 한 색. 무기는 세로(끝 위), 몬스터는 오른쪽을 봄.

## 거꾸로 된 숲

### 1. 지형 1 · 거꾸로 버섯 숲 (먼저)

```text
Pixel art tileset and prop sheet for a game area: an upside-down dream forest where giant roots hang down from the sky and mushrooms grow like trees.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Top rows: 12 square seamless ground tiles, all the same size, seen straight from above, each fills its whole square edge to edge: dark moss, moss with fallen red leaves, soft soil, soil with thin roots, dark clover, mossy stone path, path edges, shallow dark pond. The floor must stay calm: dark muted teal-green, low contrast, low saturation, no bright spots.
Middle rows: large solid objects: 6 giant mushrooms as tall as trees with crimson caps and cream spots, 3 upside-down trees whose leaves spread on the ground and whose roots reach up, 3 thick twisted roots, 3 mossy boulders, 2 hollow logs, a wooden signpost, a stone arch wrapped in roots.
Bottom rows: small decorations: tiny grass tufts, tiny flat mushrooms, fallen leaves, small pebbles, moss patches.
Solid objects that block the player must stand out from the floor: strong dark 2px outline, bright crimson or cream-colored tops, thick dark base touching the ground. Small walkable plants must be tiny, flat, and close to the floor color, so players can tell the two apart at a glance.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 2. 지형 2 · 뿌리 하늘 절벽

```text
Pixel art tileset and prop sheet for a game area: cliffs and bridges of an upside-down forest, with giant roots hanging from above.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Top rows: 12 square seamless ground tiles, all the same size, seen straight from above, each fills its whole square edge to edge: root-woven floor, cracked bark floor, dark soil, bark with moss, pale fungus floor, bark path. The floor must stay calm: dark muted teal-green, low contrast, low saturation, no bright spots.
Middle rows: large solid objects: 4 cliff wall pieces made of soil and roots that can be placed side by side, a wide straight stair made of roots, 2 root bridges, 4 hanging root curtains, 3 glowing amber cocoon pods, 2 huge flower buds, a broken stone shrine.
Bottom rows: small decorations: tiny flat ferns, thin roots, small amber drops, fallen petals.
Solid objects that block the player must stand out from the floor: strong dark 2px outline, bright crimson or cream-colored tops, thick dark base touching the ground. Small walkable plants must be tiny, flat, and close to the floor color, so players can tell the two apart at a glance.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 3. 기믹 · 치유 꽃과 독 안개

```text
Pixel art sprite sheet of interactive objects for an upside-down dream forest.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Row 1: one large healing flower with golden-white petals, 6 frames: closed bud, opening, fully open and glowing, glowing brighter, hit and cracking, broken stem.
Row 2: healing burst when the flower breaks, 6 frames: a ring of golden light and petals expanding, seen from above.
Row 3: poison fog cloud, 6 looping frames, soft purple fog made of chunky pixels, wide flat shape.
Row 4: a round floor switch made of roots, 3 frames unlit and 3 frames glowing amber.
Row 5: spore mine mushroom, 6 frames: idle, idle, swelling, swelling red, explosion, smoke.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 4. 몬스터 1 · 포자 슬라임 (먼저)

```text
Pixel art monster sprite sheet, one single monster: a spore slime, a round glossy hot-pink jelly creature with a small red mushroom cap on its head and spores floating inside its body.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: jumps and slams down.
Row 3: skill 1: puffs up and shoots a fan of spores.
Row 4: skill 2: splits its body and throws a poison bubble.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: spore bullet, spore cloud, poison puddle on the floor, bubble, bubble burst, landing dust.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 5. 몬스터 2 · 덩굴 암살자

```text
Pixel art monster sprite sheet, one single monster: a vine assassin, a slim humanoid made of dark red thorny vines, bone-white wooden mask with glowing yellow eyes, two long thorn blades for arms.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: quick double slash with thorn blades.
Row 3: skill 1: melts into the ground as vines and jumps out with a rising slash.
Row 4: skill 2: throws three spinning thorn blades.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: slash arc, thorn blade projectile, vines bursting from the ground, thorn trap, leaf puff, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 6. 몬스터 3 · 꿈나방

```text
Pixel art monster sprite sheet, one single monster: a dream moth, a large fluffy moth with cream and orange wings that carry eye patterns, curled antennae, glowing dust falling from its wings.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: dives forward and bites.
Row 3: skill 1: flaps hard and sends a wave of sleep dust.
Row 4: skill 2: fires a spiral of glowing feather-like scales.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: dust wave, glowing scale projectile, spiral of scales, sleep ring on the floor, dust puff, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 7. 몬스터 4 · 뿌리 거인

```text
Pixel art monster sprite sheet, one single monster: a root giant walking on its hands, a heavy upside-down tree creature with pale bark, crimson leaves on its feet pointing up and one amber eye.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: smashes the ground with a root fist.
Row 3: skill 1: stomps and makes roots rise from the ground.
Row 4: skill 2: tears out a rock and throws it.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: shockwave ring, rising root spikes, rock projectile, rock breaking, dust, falling leaves.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 8. 보스 · 세계수의 그림자

```text
Pixel art boss sprite sheet, one single huge boss: the Shadow of the World Tree, a gigantic dark hollow tree spirit hanging upside down, crown of pale roots like antlers, crimson leaves, a cracked golden heart glowing in its chest, long branch arms.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Front view facing the viewer slightly downward. Exactly the same body size in every frame, same baseline inside each row.
4 rows, 4 large frames each:
Row 1: idle breathing.
Row 2: swinging a huge branch arm.
Row 3: both arms up, heart glowing, calling roots.
Row 4: hurt, broken open with exposed heart, collapsing, crumbling into leaves.
Strong dark outline, clear silhouette, bright glowing weak point.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 9. 보스 이펙트 · 세계수의 그림자

```text
Pixel art effect sprite sheet for the attacks of a boss called the Shadow of the World Tree. Effects only, no characters.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Row 1: 6 frames of giant roots bursting out of the ground.
Row 2: 6 frames of a wide branch swing arc in pale gold and crimson.
Row 3: 6 frames of a large circle of dark leaves spinning on the floor, seen from above.
Row 4: 6 frames of a falling glowing seed that explodes.
Row 5: 5 frames of a golden heart beating, then a shockwave ring.
Each row is one animation read left to right, all frames in a row centered the same way.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 10. 장비 1 · 포자, 덩굴, 꿈나방

```text
Pixel art equipment icon sheet for an RPG.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
3 item sets. Each set uses exactly 2 rows of 7 equal cells, one item centered in each cell, all icons the same size.
First row of a set, left to right: greatsword, longbow, magic staff, dagger, scythe, helmet, chest armor.
Second row of a set, left to right: boots, ring, necklace, crafting material 1, crafting material 2, crafting material 3, empty cell.
All weapons stand perfectly vertical with the tip pointing up. One weapon per cell.
Set 1 (rows 1-2): spore set, ivory metal with round ruby mushroom caps. Materials: glowing spore sac, pink jelly drop, red mushroom cap.
Set 2 (rows 3-4): thorn set, bone-white wood with sharp gold thorns and red ribbon. Materials: thorn blade, bone mask shard, coiled red vine.
Set 3 (rows 5-6): dream moth set, cream fur, gold and orange wing patterns. Materials: wing scale, orange silk thread, moth antenna.
Item colors: warm ivory, gold and ruby red with a bright thin outer rim. Do NOT use green or teal as the main color, because the floor of this area is green and the items must pop out.
Simple bold shapes that are still readable at 24 pixels.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

### 11. 장비 2 · 뿌리 거인, 보스

```text
Pixel art equipment icon sheet for an RPG.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
2 item sets. Each set uses exactly 2 rows of 7 equal cells, one item centered in each cell, all icons the same size.
First row of a set, left to right: greatsword, longbow, magic staff, dagger, scythe, helmet, chest armor.
Second row of a set, left to right: boots, ring, necklace, crafting material 1, crafting material 2, crafting material 3, empty cell.
All weapons stand perfectly vertical with the tip pointing up. One weapon per cell.
Set 1 (rows 1-2): root giant set, pale bark plates with large amber gems. Materials: amber eye, pale bark piece, crimson leaf.
Set 2 (rows 3-4): mythic World Tree set, the most luxurious set, white-gold root antlers, a glowing golden heart gem, floating crimson leaves. Materials: golden heart fragment, white root, seed of light.
Item colors: warm ivory, gold and ruby red with a bright thin outer rim. Do NOT use green or teal as the main color, because the floor of this area is green and the items must pop out.
Simple bold shapes that are still readable at 24 pixels.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #0000FF background with no gradient. Never draw a checkerboard pattern.
```

## 무너진 마법사의 도시 · 별빛 도서관

### 12. 지형 1 · 무너진 마법사의 거리 (먼저)

```text
Pixel art tileset and prop sheet for a game area: the ruined streets of a wizard city at night, broken towers and floating debris.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Top rows: 12 square seamless ground tiles, all the same size, seen straight from above, each fills its whole square edge to edge: navy stone pavement, cracked pavement, pavement with dim gold rune lines, broken tiles, dark carpet, stone plaza circle pieces, street edges, dark water canal. The floor must stay calm: very dark desaturated navy stone, low contrast, thin dim gold rune lines, no bright spots.
Middle rows: large solid objects: 3 broken wizard tower bases, 3 collapsed house walls with warm lit windows, 3 street lamps with golden light, a dry fountain, 2 broken statues of wizards, a market stall, 2 fallen pillars, a tall iron gate.
Bottom rows: small decorations: tiny rubble, torn paper, small flat cracks, broken glass bits, thin grass.
Solid objects that block the player must stand out from the floor: strong dark 2px outline, warm brown wood and pale cream stone, thick dark base touching the ground. Small walkable debris must be tiny, flat, and close to the floor color, so players can tell the two apart at a glance.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 13. 지형 2 · 별빛 도서관

```text
Pixel art tileset and prop sheet for a game area: an endless starlight library floating in a night sky.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Top rows: 12 square seamless ground tiles, all the same size, seen straight from above, each fills its whole square edge to edge: polished dark navy marble, marble with thin gold star lines, dark wooden floor, wooden floor with rug, round star map floor pieces, balcony edges with a starry void below. The floor must stay calm: very dark desaturated navy stone, low contrast, thin dim gold rune lines, no bright spots.
Middle rows: large solid objects: 6 tall bookshelves full of colorful books in different shapes, 2 bookshelves that float on small rocks, a round reading desk with candles, a big golden globe, a brass telescope, 2 ladders, a wide marble staircase, 3 stacks of giant books, a cream stone pillar.
Bottom rows: small decorations: tiny scattered pages, small open books lying flat, small ink stains, tiny star dust.
Solid objects that block the player must stand out from the floor: strong dark 2px outline, warm brown wood and pale cream stone, thick dark base touching the ground. Small walkable debris must be tiny, flat, and close to the floor color, so players can tell the two apart at a glance.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 14. 기믹 · 색 마법진과 책장 스위치

```text
Pixel art sprite sheet of interactive objects for a magic library.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Row 1: a round magic circle on the floor seen from above in RED with a sword symbol, 6 frames from dim to bright.
Row 2: the same circle in BLUE with a star symbol, 6 frames from dim to bright.
Row 3: the same circle in GOLD with a crown symbol, 6 frames from dim to bright.
Row 4: a book pedestal, 3 frames closed book and 3 frames open glowing book.
Row 5: a sliding bookshelf door, 6 frames from closed to open.
The three circles must have the same size and shape and differ only in color and symbol.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 15. 몬스터 1 · 움직이는 마도서 (먼저)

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

### 16. 몬스터 2 · 별빛 유령

```text
Pixel art monster sprite sheet, one single monster: a starlight ghost, a white and gold translucent spirit wearing a torn wizard hood, body made of star dust, holding a small lantern.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: swings its lantern.
Row 3: skill 1: raises the lantern and drops small falling stars.
Row 4: skill 2: disappears and appears again with a cold ring of light.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: small falling star, star impact, ring of light on the floor, lantern orb projectile, star dust puff, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 17. 몬스터 3 · 천구의 골렘

```text
Pixel art monster sprite sheet, one single monster: an orrery golem, a heavy brass and cream stone golem whose head is a golden globe with spinning rings around its body.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: punches with a heavy brass fist.
Row 3: skill 1: spins its rings around the body like blades.
Row 4: skill 2: throws a small orbiting planet.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: spinning ring blade, planet projectile, planet explosion, ground crack, brass gears flying, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 18. 몬스터 4 · 타락한 사서

```text
Pixel art monster sprite sheet, one single monster: a corrupted librarian, a tall thin figure in a long crimson and cream robe, face hidden behind a stack of floating books, long quill in hand.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every frame shows the same monster in side view facing RIGHT, exactly the same body size and proportions in every frame, feet on the same baseline inside each row.
6 rows, 6 frames each:
Row 1: walking or moving loop.
Row 2: basic attack: stabs with a giant quill.
Row 3: skill 1: writes a glowing word shape in the air that explodes, use abstract strokes, not real letters.
Row 4: skill 2: slams a huge book down.
Row 5: getting hurt (2 frames), then dying and fading away (4 frames).
Row 6: separate effects without the monster: quill projectile, abstract glowing stroke, stroke explosion, falling giant book, ink splash, hit spark.
The monster must read clearly at about 60 pixels tall: big simple silhouette, strong dark outline, colors clearly different from the ground.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 19. 보스 · 금서의 수호자

```text
Pixel art boss sprite sheet, one single huge boss: the Guardian of the Forbidden Book, a giant armored wizard king in cracked white-gold armor and crimson cape, chained to a huge floating forbidden book, face is a mask with one burning red eye.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Front view facing the viewer slightly downward. Exactly the same body size in every frame, same baseline inside each row.
4 rows, 4 large frames each:
Row 1: idle, book floating beside him.
Row 2: striking with a chain of light.
Row 3: book wide open, casting, runes spinning.
Row 4: hurt, book burning, armor breaking, collapsing into pages.
Strong dark outline, clear silhouette, bright glowing weak point.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 20. 보스 이펙트 · 금서의 수호자

```text
Pixel art effect sprite sheet for the attacks of a boss called the Guardian of the Forbidden Book. Effects only, no characters.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Row 1: 6 frames of golden chains shooting out of the ground.
Row 2: 6 frames of a storm of pages spinning, seen from above.
Row 3: 6 frames of a big red magic seal on the floor, seen from above, from dim to exploding.
Row 4: 6 frames of a falling star with impact.
Row 5: 6 frames of a vertical pillar of white-gold light.
Each row is one animation read left to right, all frames in a row centered the same way.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 21. 장비 1 · 마도서, 별빛, 천구의

```text
Pixel art equipment icon sheet for an RPG.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
3 item sets. Each set uses exactly 2 rows of 7 equal cells, one item centered in each cell, all icons the same size.
First row of a set, left to right: greatsword, longbow, magic staff, dagger, scythe, helmet, chest armor.
Second row of a set, left to right: boots, ring, necklace, crafting material 1, crafting material 2, crafting material 3, empty cell.
All weapons stand perfectly vertical with the tip pointing up. One weapon per cell.
Set 1 (rows 1-2): spell book set, crimson leather with gold corners and page edges. Materials: golden book corner, living page, red ink bottle.
Set 2 (rows 3-4): starlight set, bright silver-white metal with small gold stars. Materials: star fragment, lantern flame, silver cloth.
Set 3 (rows 5-6): orrery set, polished brass with cream stone and spinning rings. Materials: brass gear, small planet orb, cream stone core.
Item colors: bright silver-white, warm gold and crimson red with a bright thin outer rim. Do NOT use navy, blue or purple as the main color, because the floor of this area is dark blue and the items must pop out.
Simple bold shapes that are still readable at 24 pixels.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 22. 장비 2 · 사서, 보스

```text
Pixel art equipment icon sheet for an RPG.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
2 item sets. Each set uses exactly 2 rows of 7 equal cells, one item centered in each cell, all icons the same size.
First row of a set, left to right: greatsword, longbow, magic staff, dagger, scythe, helmet, chest armor.
Second row of a set, left to right: boots, ring, necklace, crafting material 1, crafting material 2, crafting material 3, empty cell.
All weapons stand perfectly vertical with the tip pointing up. One weapon per cell.
Set 1 (rows 1-2): librarian set, crimson and cream cloth with gold quill shapes. Materials: golden quill, wax seal, burnt page.
Set 2 (rows 3-4): mythic Forbidden Book set, the most luxurious set, white-gold armor plates, broken golden chains, one burning red eye gem. Materials: forbidden page, broken chain of light, burning red eye.
Item colors: bright silver-white, warm gold and crimson red with a bright thin outer rim. Do NOT use navy, blue or purple as the main color, because the floor of this area is dark blue and the items must pop out.
Simple bold shapes that are still readable at 24 pixels.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

## 공통

### 23. 스킬 룬 · 두 차원 공통

```text
Pixel art icon sheet of magic rune stones for an RPG skill upgrade system.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
5 rows of 6 icons. All icons have exactly the same size and the same round stone tablet shape.
Columns, left to right, symbol carved in the stone: sword slash, wide circle, hourglass, arrow splitting in three, heart, lightning.
Rows, top to bottom, stone color and glow: plain gray, blue, orange, purple, gold with bright rays.
Abstract symbols only. Readable at 24 pixels.
Sprite sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 24. 차원문과 카드 배너

```text
Pixel art sheet with 4 separate images, wide empty gap between them.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Top left: a ruined stone portal arch wrapped in upside-down roots and crimson leaves, glowing amber light inside.
Top right: a ruined wizard portal arch in cream stone and gold with floating books, glowing golden light inside.
Bottom left: a wide horizontal banner picture of an upside-down dream forest with giant crimson mushrooms and roots hanging from the sky, with a decorated root frame.
Bottom right: a wide horizontal banner picture of a starlight library with floating bookshelves in a night sky, with a decorated gold frame.
No text, no letters, no numbers. Nothing touching or cut off. 1536x1024 landscape.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```
