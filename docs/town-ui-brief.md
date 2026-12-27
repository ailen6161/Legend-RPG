# 광장 건물 · UI 그림 — 이미지 AI 프롬프트

> **2026.12.27: 이 글의 그림이 모두 와서 게임에 넣었어요.** 광장 건물 = `tools/cut-town.py` · js/town.js, 창과 단추 = `tools/cut-ui3.py`. 아래 글은 기록으로 남겨요.

유저 2026.12.26: "결투장, 상점 등등 건물 다 다시 지으려 하는데 이미지 생성 AI한테 입력할 프롬포트 좀" · "UI에 쓸 디자인 뭐 필요한지 말해주고(이미지 AI한테 디자인해달라하게)"

## 쓰는 법

1. **1번(상점 + 여관)을 먼저** 만들어요. 마음에 들 때까지 다시 뽑아요.
2. 나머지 건물은 마음에 든 1번 그림을 **같이 첨부하고** 프롬프트 맨 앞에 이 줄을 붙여요. 그래야 모두 한 마을처럼 보여요.

```text
Use the attached picture as the style reference. Match its pixel size, outline thickness, stone color, wood color and camera angle exactly.
```

3. 바탕은 투명이 제일 좋고, 안 되면 **분홍 한 색(#FF00FF)**이면 돼요. 체크무늬 바탕은 안 돼요.
4. 글자는 넣지 않아요. 간판은 그림만, 한글은 게임이 써요.
5. 그림을 채팅에 올려 주면 자르고 크기 맞추고 자리에 세우는 건 제가 해요. 한꺼번에 다 안 해도 돼요.

## 건물 (7장)

### 1. 상점 + 여관 (먼저)

다른 건물의 기준이 되는 그림이에요.

```text
Pixel art building sprites for the town plaza of an RPG: a weapon shop and an inn.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every building is seen straight from the FRONT (front wall faces the viewer, roof visible from slightly above), not rotated, not isometric. The bottom edge of the front wall is one flat horizontal line.
All buildings belong to the same town: warm beige sandstone base (same stone as a sunny plaza floor), dark brown timber frame, cream plaster walls, thick dark outline. Only the roof color and the sign change.
The door is in the middle of the front wall and is about 1.3 times as tall as a person. One person is about 1/4 of the building height.
Do NOT draw any ground, stone floor, grass, stairs reaching forward, or shadow on the ground. Only the building and things attached to its walls.
Every art pixel is a clean square block of about 4x4 image pixels, the same size everywhere in the picture.
Left: WEAPON SHOP, one floor, crimson red tile roof, hanging sign with a sword picture, a small rack of swords and an axe beside the door, striped red and cream awning.
Right: INN, two floors, honey-gold thatched roof, brick chimney, hanging sign with a bed picture, warm yellow windows, flower boxes, a lantern beside the door.
Sheet rules: 1536x1024 landscape, the two buildings stand side by side, each about 680 pixels wide, with a wide empty gap between them, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 2. 물약 상점 + 방어구 상점

```text
Pixel art building sprites for the town plaza of an RPG: a potion shop and an armor shop.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every building is seen straight from the FRONT (front wall faces the viewer, roof visible from slightly above), not rotated, not isometric. The bottom edge of the front wall is one flat horizontal line.
All buildings belong to the same town: warm beige sandstone base (same stone as a sunny plaza floor), dark brown timber frame, cream plaster walls, thick dark outline. Only the roof color and the sign change.
The door is in the middle of the front wall and is about 1.3 times as tall as a person. One person is about 1/4 of the building height.
Do NOT draw any ground, stone floor, grass, stairs reaching forward, or shadow on the ground. Only the building and things attached to its walls.
Every art pixel is a clean square block of about 4x4 image pixels, the same size everywhere in the picture.
Left: POTION SHOP, rounded green tile roof with a crooked little tower, round window full of glowing colored bottles, hanging sign with a flask picture, climbing ivy.
Right: ARMOR SHOP, strong slate-blue tile roof, iron-studded door, hanging sign with a shield picture, a suit of armor on a stand at each side of the door.
Sheet rules: 1536x1024 landscape, the two buildings stand side by side, each about 680 pixels wide, with a wide empty gap between them, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 3. 대장간 + 음식점

```text
Pixel art building sprites for the town plaza of an RPG: a blacksmith and a restaurant.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every building is seen straight from the FRONT (front wall faces the viewer, roof visible from slightly above), not rotated, not isometric. The bottom edge of the front wall is one flat horizontal line.
All buildings belong to the same town: warm beige sandstone base (same stone as a sunny plaza floor), dark brown timber frame, cream plaster walls, thick dark outline. Only the roof color and the sign change.
The door is in the middle of the front wall and is about 1.3 times as tall as a person. One person is about 1/4 of the building height.
Do NOT draw any ground, stone floor, grass, stairs reaching forward, or shadow on the ground. Only the building and things attached to its walls.
Every art pixel is a clean square block of about 4x4 image pixels, the same size everywhere in the picture.
Left: BLACKSMITH, open stone front with a big glowing furnace inside, dark charcoal roof with a tall stone chimney, an anvil and a water barrel touching the front wall, hanging sign with a hammer picture.
Right: RESTAURANT, two floors, bright orange tile roof, large open window with a counter, hanging sign with a bowl of soup picture, strings of garlic and peppers, a steaming pot on the counter.
Sheet rules: 1536x1024 landscape, the two buildings stand side by side, each about 680 pixels wide, with a wide empty gap between them, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 4. 결투장

지금은 바닥 원판과 포탈만 있어요. 문 안쪽에 지금의 포탈을 넣을 거라 가운데 문은 비워 둬요.

```text
Pixel art building sprites for the town plaza of an RPG: a small coliseum gate used as the entrance of a duel arena.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every building is seen straight from the FRONT (front wall faces the viewer, roof visible from slightly above), not rotated, not isometric. The bottom edge of the front wall is one flat horizontal line.
All buildings belong to the same town: warm beige sandstone base (same stone as a sunny plaza floor), dark brown timber frame, cream plaster walls, thick dark outline. Only the roof color and the sign change.
The door is in the middle of the front wall and is about 1.3 times as tall as a person. One person is about 1/4 of the building height.
Do NOT draw any ground, stone floor, grass, stairs reaching forward, or shadow on the ground. Only the building and things attached to its walls.
Every art pixel is a clean square block of about 4x4 image pixels, the same size everywhere in the picture.
One wide building: a round sandstone COLISEUM front with three tall arches, the middle arch is the biggest and completely EMPTY and dark inside, so a glowing portal can be placed there later.
Two crossed stone swords above the middle arch, long crimson banners on both sides, stone gladiator statues between the arches, burning braziers on top of the wall, a few broken stones on the upper edge.
Sheet rules: 1536x1024 landscape, the building is centered and fills most of the picture, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 5. 빠칭코 가게 + 펫 조련사의 집

빠칭코는 지금 기계만 덩그러니 서 있어서 뒤에 세울 가게예요.

```text
Pixel art building sprites for the town plaza of an RPG: a lucky game tent house and a pet tamer's house.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every building is seen straight from the FRONT (front wall faces the viewer, roof visible from slightly above), not rotated, not isometric. The bottom edge of the front wall is one flat horizontal line.
All buildings belong to the same town: warm beige sandstone base (same stone as a sunny plaza floor), dark brown timber frame, cream plaster walls, thick dark outline. Only the roof color and the sign change.
The door is in the middle of the front wall and is about 1.3 times as tall as a person. One person is about 1/4 of the building height.
Do NOT draw any ground, stone floor, grass, stairs reaching forward, or shadow on the ground. Only the building and things attached to its walls.
Every art pixel is a clean square block of about 4x4 image pixels, the same size everywhere in the picture.
Left: GAME HOUSE, small festive building with a purple and gold striped tent roof, golden star on top, round colored light bulbs around the front, wide EMPTY space in the middle of the front so a game machine can stand there.
Right: PET HOUSE, cozy cottage with a turquoise roof shaped with two small cat-ear points, round door, hanging sign with a paw picture, small wooden pet door, bird nest box on the wall, a food bowl beside the door.
Sheet rules: 1536x1024 landscape, the two buildings stand side by side, each about 680 pixels wide, with a wide empty gap between them, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 6. 전직 교관의 훈련소 + 여행 안내소

둘 다 지금은 사람만 서 있어요.

```text
Pixel art building sprites for the town plaza of an RPG: a training tower and a travel office.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Every building is seen straight from the FRONT (front wall faces the viewer, roof visible from slightly above), not rotated, not isometric. The bottom edge of the front wall is one flat horizontal line.
All buildings belong to the same town: warm beige sandstone base (same stone as a sunny plaza floor), dark brown timber frame, cream plaster walls, thick dark outline. Only the roof color and the sign change.
The door is in the middle of the front wall and is about 1.3 times as tall as a person. One person is about 1/4 of the building height.
Do NOT draw any ground, stone floor, grass, stairs reaching forward, or shadow on the ground. Only the building and things attached to its walls.
Every art pixel is a clean square block of about 4x4 image pixels, the same size everywhere in the picture.
Left: TRAINING TOWER, tall round stone tower with a navy blue cone roof and a golden star weather vane, big blue banner with a star emblem, wooden training dummy and a book shelf leaning on the wall.
Right: TRAVEL OFFICE, small wooden station with a teal roof, big colorful map board on the front wall (map only, no writing), hanging sign with a compass picture, travel bags and a rolled map leaning on the wall.
Sheet rules: 1536x1024 landscape, the two buildings stand side by side, each about 680 pixels wide, with a wide empty gap between them, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

### 7. 분수와 광장 소품

분수는 광장 한가운데에 서요.

```text
Pixel art props for the sunny town plaza of an RPG.
Style: crisp 16-bit pixel art for a dark-fantasy top-down RPG (3/4 view from slightly above), hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Everything is made of the same warm beige sandstone, dark brown wood and black iron, thick dark outline.
Row 1 (large): one round stone FOUNTAIN with three water bowls and clear blue water, shown 3 times with slightly different falling water (3 animation frames, same size and position).
Row 2: a wooden quest notice board with blank paper sheets, a market stall with fruit, a market stall with cloth rolls, a wooden hand cart with hay.
Row 3: an iron street lamp, a stone bench, a wooden bench, a large flower pot, a stack of barrels, a stack of crates, a tall banner pole with a plain red banner, a round bush.
Do NOT draw any ground or shadow on the ground.
Every art pixel is a clean square block of about 4x4 image pixels, the same size everywhere in the picture.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #FF00FF background with no gradient. Never draw a checkerboard pattern.
```

## UI (6장)

지금은 창마다 틀이 달라요. 능력치 · 설정은 갈색 나무, 가방 · 상점은 양피지, 파티는 빨간 장식, 공지는 남색이에요. **1번 틀 하나로 모으면** 게임이 훨씬 정돈돼 보여요. 바탕은 투명, 안 되면 **초록 한 색(#00FF00)**이에요.

### UI 1. 창 틀 (먼저)

가방 · 상점 · 능력치 · 설정 · 퀘스트 · 파티 · 공지가 모두 같이 쓸 틀이에요. 늘려서 쓰기 때문에 모서리에만 장식이 있어야 해요.

```text
Pixel art user interface sheet for a fantasy RPG: window frames that will be stretched.
Style: crisp 16-bit pixel art, hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Look: dark brown carved wood, warm parchment, thin polished gold trim, small rivets. The same wood, parchment and gold color in every piece.
Flat front view, perfectly straight and symmetrical, crisp hard pixel edges, no blur, no perspective.
1) One large empty window: wood and gold frame, plain parchment inside. Decoration ONLY in the four corners, the straight sides are plain so they can be stretched.
2) One wide empty title plate that sits on top of the window.
3) One small empty panel with a thin frame, for item descriptions.
4) One empty speech box for talking to villagers.
5) A red close button with an X shape, 3 versions: normal, bright, pressed.
6) A tab, 2 versions: selected (gold) and not selected (dark wood).
All pieces are EMPTY inside.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #00FF00 background with no gradient. Never draw a checkerboard pattern.
```

### UI 2. 글자 없는 단추

지금 구매 · 강화 단추에 영어(BUY, UPGRADE)가 그려져 있어요. 빈 단추를 주면 한글을 넣을게요.

```text
Pixel art user interface sheet for a fantasy RPG: empty buttons with NO text on them.
Style: crisp 16-bit pixel art, hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Look: dark brown carved wood, warm parchment, thin polished gold trim, small rivets. The same wood, parchment and gold color in every piece.
Flat front view, perfectly straight and symmetrical, crisp hard pixel edges, no blur, no perspective.
Row 1: wide gold button, 4 versions: normal, bright, pressed, gray disabled.
Row 2: wide green button, 4 versions: normal, bright, pressed, gray disabled.
Row 3: wide red button, 4 versions: normal, bright, pressed, gray disabled.
Row 4: small square button, 4 versions: normal, bright, pressed, gray disabled. Then a square checkbox empty, a square checkbox with a green check mark, a slider bar and a round slider knob.
Every button is EMPTY, no words and no symbols on it.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #00FF00 background with no gradient. Never draw a checkerboard pattern.
```

### UI 3. 메뉴 아이콘 12개

오른쪽 메뉴 단추 여섯 개가 네모 · 육각형 · 두루마리로 모양이 다 달라요. 같은 틀에 넣고 싶어요.

```text
Pixel art user interface sheet for a fantasy RPG: 12 menu icons, 3 rows of 4.
Style: crisp 16-bit pixel art, hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Look: dark brown carved wood, warm parchment, thin polished gold trim, small rivets. The same wood, parchment and gold color in every piece.
Flat front view, perfectly straight and symmetrical, crisp hard pixel edges, no blur, no perspective.
Every icon sits inside the SAME square dark wood frame with a thin gold edge. All frames are exactly the same size.
Row 1: open monster book, letter with a quill, two people (party), leather backpack.
Row 2: muscular arm with a star (stats), quest scroll with an exclamation mark shape, gear (settings), speech bubble (chat).
Row 3: speaker with sound waves, speaker crossed out, four arrows pointing outward (full screen), house (go home).
Big simple pictures that are still readable at 32 pixels.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #00FF00 background with no gradient. Never draw a checkerboard pattern.
```

### UI 4. 능력치 · 상태 아이콘 24개

지금은 버프가 글자로 한 줄에 줄줄이 나와요. 작은 그림 + 남은 초로 바꾸려고요.

```text
Pixel art user interface sheet for a fantasy RPG: 24 small status icons, 4 rows of 6.
Style: crisp 16-bit pixel art, hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Look: dark brown carved wood, warm parchment, thin polished gold trim, small rivets. The same wood, parchment and gold color in every piece.
Flat front view, perfectly straight and symmetrical, crisp hard pixel edges, no blur, no perspective.
Every icon sits inside the SAME small round-cornered square, all exactly the same size. Good effects have a blue frame, bad effects have a red frame, stats have a gold frame.
Row 1 (gold): sword (attack), shield (defense), heart (health), blue drop (mana), winged boot (move speed), green cross (recovery).
Row 2 (gold): eye with a target (critical chance), crossed swords with lightning (attack speed), star (experience), coin (gold), paw (pet), clover (luck).
Row 3 (blue): sword with an up arrow, boot with an up arrow, lightning with an up arrow, angel wing (blessing), hooded shadow (stealth), roaring red face (rage).
Row 4 (red): snail (slow), spinning stars (stun), flame (burn), green skull (poison), broken shield (weak), chain (rooted).
Very simple bold shapes that are still readable at 20 pixels.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #00FF00 background with no gradient. Never draw a checkerboard pattern.
```

### UI 5. 빈 장비 칸과 물건 칸

아무것도 안 낀 자리에 희미한 그림이 있으면 무엇을 끼는 칸인지 바로 보여요.

```text
Pixel art user interface sheet for a fantasy RPG: inventory slots.
Style: crisp 16-bit pixel art, hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Look: dark brown carved wood, warm parchment, thin polished gold trim, small rivets. The same wood, parchment and gold color in every piece.
Flat front view, perfectly straight and symmetrical, crisp hard pixel edges, no blur, no perspective.
Row 1: 6 square slots with a dark faded silhouette inside: sword, helmet, chest armor, boots, ring, necklace.
Row 2: 6 EMPTY square slots with the same shape and different frame colors: gray, blue, orange, purple, gold, pink-red with a faint glow.
Row 3: a square slot with a small gold lock in the corner, a square slot with a small green up arrow in the corner, a potion slot with a cork shelf, an empty pet slot with a faded paw, an empty round skill slot, a round skill slot covered with a dark shade.
All slots are exactly the same size.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #00FF00 background with no gradient. Never draw a checkerboard pattern.
```

### UI 6. 여행 안내판 (글자 없는 간판)

여행 창의 간판이 영어(SLIME FIELD, ENTER, LORE)예요. 글자 없는 간판을 주면 한글로 써 넣을게요. 급하지 않아요.

```text
Pixel art user interface sheet for a fantasy RPG: empty travel sign boards, 4 rows of 3.
Style: crisp 16-bit pixel art, hard pixel edges, no blur, no anti-aliasing, light from the top-left.
Look: dark brown carved wood, warm parchment, thin polished gold trim, small rivets. The same wood, parchment and gold color in every piece.
Flat front view, perfectly straight and symmetrical, crisp hard pixel edges, no blur, no perspective.
Every sign has the same outer size and an EMPTY dark plank in the middle for a name. Only the decoration around it changes:
Row 1: green slime dripping, blue slime dripping, red slime dripping.
Row 2: goblin bones and rope, skeleton skulls, cracked stone golem.
Row 3: lava rock with fire, snowy mountain with pines, sea coral with shells.
Row 4: white clouds with crystals, upside-down roots with red leaves, floating books with golden stars.
All signs are EMPTY, no words.
Sheet rules: 1536x1024 landscape, sprites in clean straight rows, wide empty gap around every sprite, nothing overlapping or touching, nothing cut off at the edges. No text, no letters, no numbers, no labels, no grid lines, no frames.
Background: fully transparent PNG. If transparency is not possible, use one flat solid #00FF00 background with no gradient. Never draw a checkerboard pattern.
```

## 그림을 받으면 바뀌는 곳

| 그림 | 게임에서 바뀌는 곳 |
| --- | --- |
| 1~3번 건물 | 지금 있는 집 6채를 바꿔요 |
| 4번 결투장 | 왼쪽 결투장 원판 뒤에 새로 세워요 |
| 5 · 6번 | 빠칭코 · 펫 조련사 · 전직 교관 · 여행 안내인 뒤에 새로 세워요 |
| 7번 | 광장 분수와 소품 |
| UI 1 · 2 | 모든 창과 단추 |
| UI 3 | 오른쪽 메뉴 · 설정 |
| UI 4 | 왼쪽 아래 버프 글자, 능력치 창 |
| UI 5 | 가방 · 대장간 · 물약칸 |
| UI 6 | 여행 안내인 창 |
