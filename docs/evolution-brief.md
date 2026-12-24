# 직업 진화 구상 (유저 2026.12.23 "기사 → 군주, 마법사 → 대마법사 이런 식으로. 진화하면 스킬 q,e,r 전체가 개편됨")

상태: **게임에 들어감**(2026.12.24, js/evolve.js). 남은 그림은 **4. 군주 스킬**(수호기사 → 군주) 하나.

- 조건(제안): Lv.500 + 2차·궁극기를 배운 상태 + 용암 드래곤 1번 처치. 전직 교관에게서 진화. (용암 사냥터가 Lv.370에 끝나고 산이 Lv.501이라 그 사이의 목표가 됨)
- 진화하면 이름·캐릭터 그림·Q·E·R이 모두 바뀜. 기본 공격과 무기 종류는 그대로. 전체 피해는 진화 전의 약 1.25배로 맞추고, 결투는 따로 다시 맞춤.
- 쿨타임·마나는 지금과 같게 시작.

## 검사 → 검성

- **Q 검기 난무**: 둘레를 크게 두 번 베고, 검기 8갈래가 사방으로 날아가 꿰뚫어요
- **E 무아지경**: 10초 동안 공격력·공격 속도가 크게 올라요. 기본 공격마다 검기가 앞으로 날아가서 멀리 있는 적도 맞아요
- **R 천검 낙하**: 하늘에서 거대한 검이 떨어져 넓은 곳에 큰 피해 + 3초 기절. 꽂힌 검이 5초 동안 둘레를 계속 베어요

### 1. 검성 캐릭터

```text
16-bit pixel art character sprite sheet for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no labels, no ground shadow, no glow or effects.

Character: Sword Saint, the evolved form of a black-haired swordsman. Same young man: spiky black hair, red eyes, now with a few silver strands and a thin black-gold headband. Elegant black plate armor with glowing crimson lines and gold trim, one large layered shoulder plate, long torn crimson cape with a gold edge.
Chibi, about 2.5 heads tall. Looks clearly stronger and more luxurious than a normal hero, but with a simple, readable silhouette.
NO weapon in the hands. Both hands are EMPTY closed fists (the game draws the weapon on the RIGHT side of the image in the front view).

Layout: a grid of 4 columns x 3 rows, equal cells, wide empty space between frames, frames must NOT touch each other.
Row 1, front view (facing the viewer): idle, idle breathing, walk step left, walk step right.
Row 2, back view (facing away, face NOT visible): idle, idle breathing, walk step left, walk step right.
Row 3, side view facing RIGHT: idle, idle breathing, walk step 1, walk step 2 (legs clearly apart).

All 12 frames: EXACTLY the same character height and head size, feet on the same baseline in each row.
Crisp 1px dark outline, no blur, no anti-aliasing. Big readable shapes, it will be scaled down to 46px tall.
```

### 2. 검성 스킬 아이콘 · 이펙트

```text
16-bit pixel art skill icons and effect sprites for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no letters, no numbers, no labels.
Color theme: crimson red, black and white-hot silver sword energy. Crisp pixels, no blur.
Exactly 12 separate sprites in 4 rows of 3, wide empty space between them, nothing touching, nothing cut off.

Row 1: three square skill icons, same dark metal frame with gold corners, same size:
1) two crossing crimson sword slashes with small blades flying outward
2) a warrior's glowing red eye with a silver sword reflected in it
3) a gigantic silver sword falling from a red sky

Row 2, three sprites:
4) a huge double sword slash ring seen from above, crimson with white core
5) one flying crescent sword wave moving to the RIGHT, crimson with white edge
6) a small crescent sword wave moving to the RIGHT, silver

Row 3, three sprites:
7) a red and black battle aura that surrounds a standing person, front view, empty in the middle
8) a gigantic ornate silver and crimson sword pointing straight DOWN, side view
9) the same gigantic sword stuck in cracked ground, side view

Row 4, three large sprites:
10) a round ground impact with cracks and red light, seen from above
11) a ring of many small spinning blades, seen from above
12) a burst of red and silver sparks

Do not draw the main hero. Do not write the numbers in the image.
```

## 수호기사 → 군주

- **Q 왕의 방패**: 4초 동안 나는 받는 피해가 크게 줄고, 가까운 파티원도 같이 보호해요. 끝나면 막은 만큼 크게 폭발해요
- **E 군주의 명령**: 둘레 적을 끌어당겨 도발하고 왕의 깃발을 꽂아요. 깃발 둘레의 아군은 공격력이 올라요
- **R 왕의 군대**: 빛의 기사 6명이 줄지어 돌진해 앞쪽 적을 밀어붙이며 베고, 지나간 자리에 성역이 펼쳐져요

### 3. 군주 캐릭터

```text
16-bit pixel art character sprite sheet for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no labels, no ground shadow, no glow or effects.

Character: Monarch, the evolved form of a holy shield knight. Same person: long golden-blond ponytail, blue eyes, now wearing a small golden crown. Majestic white and gold plate armor, long deep-blue royal cape with white fur collar and gold lion embroidery. Carries one large ornate gold and blue tower shield with a lion emblem and a crown on top.
Chibi, about 2.5 heads tall. Looks clearly stronger and more luxurious than a normal hero, but with a simple, readable silhouette.
Shield position: in the front view the shield is on the LEFT side of the image and an EMPTY closed fist is on the RIGHT side. In the back view this is mirrored. In the side view the shield is on the arm nearer to the viewer, held low so the face is visible.
NO sword and NO other weapon (the game draws the sword).

Layout: a grid of 4 columns x 3 rows, equal cells, wide empty space between frames, frames must NOT touch each other.
Row 1, front view (facing the viewer): idle, idle breathing, walk step left, walk step right.
Row 2, back view (facing away, face NOT visible): idle, idle breathing, walk step left, walk step right.
Row 3, side view facing RIGHT: idle, idle breathing, walk step 1, walk step 2 (legs clearly apart).

All 12 frames: EXACTLY the same character height and head size, feet on the same baseline in each row.
Crisp 1px dark outline, no blur, no anti-aliasing. Big readable shapes, it will be scaled down to 46px tall.
```

### 4. 군주 스킬 아이콘 · 이펙트

```text
16-bit pixel art skill icons and effect sprites for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no letters, no numbers, no labels.
Color theme: royal gold, white and deep blue royal light. Crisp pixels, no blur.
Exactly 12 separate sprites in 4 rows of 3, wide empty space between them, nothing touching, nothing cut off.

Row 1: three square skill icons, same dark metal frame with gold corners, same size:
1) a golden crowned shield glowing
2) a royal blue banner with a golden lion planted in the ground
3) a row of golden ghost knights charging

Row 2, three sprites:
4) a large golden crowned shield barrier, front view, translucent
5) the same barrier cracked and overflowing with white-gold light
6) a big round golden explosion seen from above with blue shards

Row 3, three sprites:
7) a royal blue banner with a golden lion emblem on a tall gold pole, side view
8) a round golden command circle on the ground with small arrows pointing INWARD, seen from above
9) a translucent golden ghost knight charging to the RIGHT with a lance, side view

Row 4, three large sprites:
10) the same ghost knight, second running pose, side view, facing RIGHT
11) a long golden light trail on the ground, horizontal
12) a large round royal magic circle with a crown in the center, seen directly from above

Do not draw the main hero. Do not write the numbers in the image.
```

## 궁수 → 신궁

- **Q 추적 화살**: 화살 10발이 적을 찾아 휘어 날아가요. 빗나가지 않아요
- **E 태양 화살**: 커다란 햇빛 화살이 꿰뚫고 날아가 폭발해요. 맞은 적은 6초 동안 표식이 찍혀 더 큰 피해를 받아요
- **R 별의 비**: 넓은 곳에 8초 동안 화살 비가 쏟아져요. 쏟아지는 동안에도 움직이면서 쏠 수 있어요

### 5. 신궁 캐릭터

```text
16-bit pixel art character sprite sheet for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no labels, no ground shadow, no glow or effects.

Character: Divine Archer, the evolved form of a green-hooded archer. Same person: bright green hair and green eyes, hood now down on the shoulders so the face and hair are visible, a thin golden leaf circlet with two white feathers. Emerald and white ranger armor with gold trim, long split green cape shaped like two wings, a quiver of glowing golden arrows on the back.
Chibi, about 2.5 heads tall. Looks clearly stronger and more luxurious than a normal hero, but with a simple, readable silhouette.
NO weapon in the hands. Both hands are EMPTY closed fists (the game draws the weapon on the RIGHT side of the image in the front view).

Layout: a grid of 4 columns x 3 rows, equal cells, wide empty space between frames, frames must NOT touch each other.
Row 1, front view (facing the viewer): idle, idle breathing, walk step left, walk step right.
Row 2, back view (facing away, face NOT visible): idle, idle breathing, walk step left, walk step right.
Row 3, side view facing RIGHT: idle, idle breathing, walk step 1, walk step 2 (legs clearly apart).

All 12 frames: EXACTLY the same character height and head size, feet on the same baseline in each row.
Crisp 1px dark outline, no blur, no anti-aliasing. Big readable shapes, it will be scaled down to 46px tall.
```

### 6. 신궁 스킬 아이콘 · 이펙트

```text
16-bit pixel art skill icons and effect sprites for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no letters, no numbers, no labels.
Color theme: emerald green, sunlight gold and sky blue wind. Crisp pixels, no blur.
Exactly 12 separate sprites in 4 rows of 3, wide empty space between them, nothing touching, nothing cut off.

Row 1: three square skill icons, same dark metal frame with gold corners, same size:
1) three green arrows curving toward a target
2) a blazing golden sun arrow
3) many star arrows raining from the night sky

Row 2, three sprites:
4) one emerald energy arrow flying to the RIGHT with a wind trail
5) one huge blazing golden sun arrow flying to the RIGHT
6) a round golden sunburst explosion

Row 3, three sprites:
7) a golden target mark symbol to float above an enemy, front view
8) one bright star arrow pointing straight DOWN with a light trail
9) a small star impact on the ground

Row 4, three large sprites:
10) a large round star magic circle on the ground seen directly from above, green and gold
11) a swirl of green wind around a standing person, empty in the middle
12) a burst of small golden feathers and sparks

Do not draw the main hero. Do not write the numbers in the image.
```

## 마법사 → 대마법사

- **Q 불사조**: 불새가 날아가며 적을 꿰뚫고 끝에서 폭발해요. 지나간 길은 3초 동안 불타요
- **E 절대 영도**: 내 둘레 넓은 곳의 적을 3초 동안 얼리고, 얼음이 깨질 때 한 번 더 피해를 줘요
- **R 종말의 운석**: 거대한 운석 하나가 떨어져 화면을 뒤흔들고, 작은 운석 20개가 뒤따라 쏟아져요

### 7. 대마법사 캐릭터

```text
16-bit pixel art character sprite sheet for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no labels, no ground shadow, no glow or effects.

Character: Archmage, the evolved form of a silver-lavender haired witch. Same person: long wavy silver-lavender hair, violet eyes. A larger wide-brimmed midnight-purple wizard hat with gold star ornaments and a floating crescent moon charm, layered robe with a starry night pattern inside, long cape with gold constellation embroidery, gold shoulder ornaments.
Chibi, about 2.5 heads tall. Looks clearly stronger and more luxurious than a normal hero, but with a simple, readable silhouette.
NO weapon in the hands. Both hands are EMPTY closed fists (the game draws the weapon on the RIGHT side of the image in the front view).

Layout: a grid of 4 columns x 3 rows, equal cells, wide empty space between frames, frames must NOT touch each other.
Row 1, front view (facing the viewer): idle, idle breathing, walk step left, walk step right.
Row 2, back view (facing away, face NOT visible): idle, idle breathing, walk step left, walk step right.
Row 3, side view facing RIGHT: idle, idle breathing, walk step 1, walk step 2 (legs clearly apart).

All 12 frames: EXACTLY the same character height and head size, feet on the same baseline in each row.
Crisp 1px dark outline, no blur, no anti-aliasing. Big readable shapes, it will be scaled down to 46px tall.
```

### 8. 대마법사 스킬 아이콘 · 이펙트

```text
16-bit pixel art skill icons and effect sprites for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no letters, no numbers, no labels.
Color theme: deep violet, cosmic blue and white starlight, with orange fire for the phoenix. Crisp pixels, no blur.
Exactly 12 separate sprites in 4 rows of 3, wide empty space between them, nothing touching, nothing cut off.

Row 1: three square skill icons, same dark metal frame with gold corners, same size:
1) a flying phoenix made of fire
2) a giant snowflake frozen inside a crystal
3) a gigantic burning purple meteor

Row 2, three sprites:
4) a fire phoenix flying to the RIGHT, wings up, side view
5) the same phoenix, wings down, side view, facing RIGHT
6) a long strip of burning ground, horizontal

Row 3, three sprites:
7) a big round fire explosion
8) a wide ring of ice spikes growing outward, seen from above
9) a tall block of ice that can cover an enemy, translucent, front view

Row 4, three large sprites:
10) the ice block shattering into pieces
11) one gigantic purple burning meteor falling diagonally from the upper right to the lower left
12) a very large round crater explosion with violet light, seen from above

Do not draw the main hero. Do not write the numbers in the image.
```

## 힐러 → 대신관

- **Q 천사의 노래**: 주변 아군을 바로 회복하고, 6초 동안 조금씩 더 회복해요. 범위 안 적은 피해를 받아요
- **E 심판의 빛**: 빛의 창 5개가 차례로 떨어져요. 맞은 적은 앞이 안 보여서 공격을 자주 놓쳐요
- **R 부활의 날개**: 주변 아군의 공격력·공격 속도·이동 속도를 15초 올리고, 쓰러진 파티원을 그 자리에서 살려요

### 9. 대신관 캐릭터

```text
16-bit pixel art character sprite sheet for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no labels, no ground shadow, no glow or effects.

Character: High Priest, the evolved form of a gentle holy healer. Same person: long wavy golden-blond hair, blue eyes. A tall white and gold ceremonial miter with a sky-blue gem, a thin golden halo ring behind the head, layered white robe with gold embroidery and light blue inner cloth, a pair of small folded white angel wings on the back.
Chibi, about 2.5 heads tall. Looks clearly stronger and more luxurious than a normal hero, but with a simple, readable silhouette.
NO weapon in the hands. Both hands are EMPTY closed fists (the game draws the weapon on the RIGHT side of the image in the front view).

Layout: a grid of 4 columns x 3 rows, equal cells, wide empty space between frames, frames must NOT touch each other.
Row 1, front view (facing the viewer): idle, idle breathing, walk step left, walk step right.
Row 2, back view (facing away, face NOT visible): idle, idle breathing, walk step left, walk step right.
Row 3, side view facing RIGHT: idle, idle breathing, walk step 1, walk step 2 (legs clearly apart).

All 12 frames: EXACTLY the same character height and head size, feet on the same baseline in each row.
Crisp 1px dark outline, no blur, no anti-aliasing. Big readable shapes, it will be scaled down to 46px tall.
```

### 10. 대신관 스킬 아이콘 · 이펙트

```text
16-bit pixel art skill icons and effect sprites for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no letters, no numbers, no labels.
Color theme: warm white, soft gold and light sky blue holy light. Crisp pixels, no blur.
Exactly 12 separate sprites in 4 rows of 3, wide empty space between them, nothing touching, nothing cut off.

Row 1: three square skill icons, same dark metal frame with gold corners, same size:
1) an angel singing with golden musical light, no letters or notes
2) five golden spears of light falling
3) large open angel wings with a rising soul

Row 2, three sprites:
4) a round golden healing circle on the ground seen directly from above
5) a soft ring wave of golden light, seen from above
6) a small golden healing sparkle

Row 3, three sprites:
7) one tall spear of light pointing straight DOWN
8) a holy light impact on the ground
9) a pair of large open white-gold angel wings, front view, empty in the middle

Row 4, three large sprites:
10) a vertical pillar of warm light with feathers
11) a small glowing soul rising upward
12) a burst of white feathers

Do not draw the main hero. Do not write the numbers in the image.
```

## 암살자 → 암살왕

- **Q 그림자 칼날비**: 단검 16개를 사방으로 던지고, 1초 뒤 모두 나에게 돌아오며 한 번 더 베어요
- **E 그림자 분신**: 적들 사이를 번쩍이며 9번 베고, 분신 둘이 남아 6초 동안 같이 싸워요
- **R 암살의 밤**: 7초 동안 둘레가 어두워지고 나는 안 보여요. 그동안 때린 적에게 표식이 남고, 끝날 때 한꺼번에 베어요

### 11. 암살왕 캐릭터

```text
16-bit pixel art character sprite sheet for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no labels, no ground shadow, no glow or effects.

Character: Assassin King, the evolved form of a hooded assassin. Same person: black hood and black face mask, glowing violet eyes. Now a sharper black hood with a thin silver crown-like band, sleek black armor with purple glowing lines, a very long tattered scarf in dark purple that splits into two tails, silver arm guards.
Chibi, about 2.5 heads tall. Looks clearly stronger and more luxurious than a normal hero, but with a simple, readable silhouette.
NO weapon in the hands. Both hands are EMPTY closed fists (the game draws the weapon on the RIGHT side of the image in the front view).

Layout: a grid of 4 columns x 3 rows, equal cells, wide empty space between frames, frames must NOT touch each other.
Row 1, front view (facing the viewer): idle, idle breathing, walk step left, walk step right.
Row 2, back view (facing away, face NOT visible): idle, idle breathing, walk step left, walk step right.
Row 3, side view facing RIGHT: idle, idle breathing, walk step 1, walk step 2 (legs clearly apart).

All 12 frames: EXACTLY the same character height and head size, feet on the same baseline in each row.
Crisp 1px dark outline, no blur, no anti-aliasing. Big readable shapes, it will be scaled down to 46px tall.
```

### 12. 암살왕 스킬 아이콘 · 이펙트

```text
16-bit pixel art skill icons and effect sprites for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no letters, no numbers, no labels.
Color theme: black, deep purple and cold cyan moonlight. Crisp pixels, no blur.
Exactly 12 separate sprites in 4 rows of 3, wide empty space between them, nothing touching, nothing cut off.

Row 1: three square skill icons, same dark metal frame with gold corners, same size:
1) many daggers returning to the center in a circle
2) three shadow clones slashing together
3) a black moon with a purple blade across it

Row 2, three sprites:
4) one flying dark purple dagger pointing to the RIGHT with a short trail
5) a dark purple straight slash line, diagonal
6) a crossed double slash, cyan and purple

Row 3, three sprites:
7) a shadow clone of a hooded assassin, dark purple silhouette with glowing eyes, side view, facing RIGHT
8) the same shadow clone in a slashing pose, side view, facing RIGHT
9) a purple moon mark symbol to float above an enemy

Row 4, three large sprites:
10) a large round circle of darkness on the ground with a purple edge, seen from above
11) a big burst of many slashes in all directions
12) a puff of black and purple smoke

Do not draw the main hero. Do not write the numbers in the image.
```

## 네크로맨서 → 사령왕

- **Q 사령 군단**: 검 해골 4 · 활 해골 3 · 방패 해골 1로 된 군단을 불러요. 방패 해골은 적의 공격을 대신 맞아요
- **E 피의 계약**: 소환수를 모두 강화해요. 강화된 소환수는 사라질 때 폭발해요
- **R 해골 용 소환**: 뼈로 된 용이 15초 동안 날아다니며 넓은 곳에 영혼 불길을 내뿜어요

### 13. 사령왕 캐릭터

```text
16-bit pixel art character sprite sheet for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no labels, no ground shadow, no glow or effects.

Character: King of the Dead, the evolved form of a white-haired necromancer. Same person: short fluffy white hair, icy blue eyes, a small skull ornament. Now wearing a crown made of thin bones with a teal soul flame, long black and crimson royal robe with a high collar, bone shoulder plates, ragged cape with violet lining.
Chibi, about 2.5 heads tall. Looks clearly stronger and more luxurious than a normal hero, but with a simple, readable silhouette.
NO weapon in the hands. Both hands are EMPTY closed fists (the game draws the weapon on the RIGHT side of the image in the front view).

Layout: a grid of 4 columns x 3 rows, equal cells, wide empty space between frames, frames must NOT touch each other.
Row 1, front view (facing the viewer): idle, idle breathing, walk step left, walk step right.
Row 2, back view (facing away, face NOT visible): idle, idle breathing, walk step left, walk step right.
Row 3, side view facing RIGHT: idle, idle breathing, walk step 1, walk step 2 (legs clearly apart).

All 12 frames: EXACTLY the same character height and head size, feet on the same baseline in each row.
Crisp 1px dark outline, no blur, no anti-aliasing. Big readable shapes, it will be scaled down to 46px tall.
```

### 14. 사령왕 스킬 아이콘 · 이펙트

```text
16-bit pixel art skill icons and effect sprites for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no letters, no numbers, no labels.
Color theme: sickly violet, bone white and ghostly teal soul fire. Crisp pixels, no blur.
Exactly 12 separate sprites in 4 rows of 3, wide empty space between them, nothing touching, nothing cut off.

Row 1: three square skill icons, same dark metal frame with gold corners, same size:
1) a small army of skeletons with swords and bows
2) a glowing blood-red pact seal with a skull
3) a skeletal dragon breathing teal fire

Row 2, three sprites:
4) a violet summoning circle on the ground seen directly from above
5) a skeleton archer with a bow, side view, facing RIGHT
6) a skeleton with a big tower shield, side view, facing RIGHT

Row 3, three sprites:
7) a red and violet pact aura around a small standing figure, empty in the middle
8) a bone explosion with violet fire
9) a flying skeletal dragon, wings up, side view, facing RIGHT

Row 4, three large sprites:
10) the same skeletal dragon, wings down, side view, facing RIGHT
11) a long stream of teal soul fire breath to the RIGHT
12) a patch of teal soul fire on the ground, seen from above

Do not draw the main hero. Do not write the numbers in the image.
```
