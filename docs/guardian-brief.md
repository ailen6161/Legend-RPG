# 수호기사 그림 — 이미지 AI에게 줄 요청 정리

새 직업 **수호기사**: 안 죽는 방패 탱커. 적을 몰아 놓고 한꺼번에 터뜨림.
검은 **검사 무기를 같이 쓰고 게임이 따로 그림** → 캐릭터는 방패만 들고, 다른 손은 비워 둠.

받을 그림은 **2장**. 한 장씩 따로 부탁하는 게 잘 나옴.
- **1번 그림**: 캐릭터 (서 있기 · 걷기)
- **2번 그림**: 스킬 아이콘 3개 + 이펙트 10개

---

## 1번 그림: 캐릭터 — 그대로 복사해서 붙여넣기

```
16-bit pixel art character sprite sheet for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no labels, no ground shadow, no glow or effects.

Character: Guardian Knight, a holy shield tank. Chibi, about 2.5 heads tall, calm and sturdy.
Short golden-blond hair, NO helmet (face clearly visible), heavy silver-white plate armor with royal blue cloth and gold trim, big round shoulder plates, short royal blue cape.
Carries one large silver and blue kite shield with a gold lion emblem.
NO sword and NO other weapon. The other hand is an EMPTY closed fist (the game draws the sword there).

Shield position (important):
- Front view: shield is on the LEFT side of the image, empty fist on the RIGHT side of the image.
- Back view: shield is on the RIGHT side of the image, empty fist on the LEFT side of the image.
- Side view: character faces RIGHT, shield on the arm nearer to the viewer, held low so the face is visible, empty fist in front.

Layout: a grid of 4 columns x 3 rows, equal cells, wide empty space between frames, frames must NOT touch each other.
Row 1, front view (facing the viewer): idle, idle breathing, walk step left, walk step right.
Row 2, back view (facing away): idle, idle breathing, walk step left, walk step right.
Row 3, side view facing RIGHT: idle, idle breathing, walk step 1, walk step 2 (legs clearly apart).

All 12 frames: EXACTLY the same character height and head size, feet on the same baseline in each row.
Crisp 1px dark outline, no blur, no anti-aliasing. Big readable shapes, it will be scaled down to 44px tall.
```

## 2번 그림: 아이콘 · 이펙트 — 그대로 복사해서 붙여넣기

```
16-bit pixel art skill icons and effect sprites for a top-down 3/4 view medieval fantasy RPG.
Image size 1536x1024, REAL transparent background (PNG alpha). No checkerboard, no solid background, no text, no labels, no characters.
Color theme: bright gold, white and royal blue holy light. Crisp pixels, no blur.
Everything separated by wide empty space, nothing touching.

Row 1: three square skill icons, same dark metal frame, same size:
1) a lion roaring with a blue shockwave (taunt)
2) a glowing kite shield blocking sparks (shield block)
3) a golden light dome over a castle emblem (sanctuary)

Row 2, four sprites:
4) a wide shield-bash impact arc, like a crescent shockwave opening to the RIGHT, gold and white
5) a round taunt shockwave ring on the ground seen from above, blue and gold, with small arrows pointing INWARD to the center
6) a small red angry mark symbol to float above a taunted enemy's head
7) a tall translucent blue energy shield barrier, front view, with a gold rim

Row 3, three sprites:
8) the same energy barrier cracked and overflowing with golden light (fully charged)
9) a big round holy explosion seen from above, white core, gold flames and blue shards flying outward
10) a burst of broken blue shield fragments

Row 4, three large sprites:
11) a large round holy magic circle on the ground seen DIRECTLY from above, perfectly circular, gold lines, lion emblem in the center, readable when faint
12) a translucent golden light dome, side view, wide half-sphere, mostly see-through
13) one tall vertical pillar of golden holy light with small feathers, side view
```

---

## 받은 뒤 확인할 것 (이상하면 다시 부탁)
- 배경이 진짜 투명한지. 회색·흰색 체크무늬가 **그려져** 있으면 안 됨
- 캐릭터가 **검을 안 들고** 있는지, 방패가 앞모습에서 그림 **왼쪽**에 있는지
- 옆모습이 **오른쪽**을 보는지, 걷는 그림의 **키가 서 있는 그림과 같은지** (네크로맨서는 이게 달라서 걸을 때 작아졌음)
- 그림끼리 서로 안 붙어 있는지

다시 부탁할 때 쓰는 말:
```
Keep the same character and style, but: remove the sword, make every frame exactly the same height, more empty space between frames, real transparent background.
```

---

## 스킬 (숫자는 만들면서 사냥 속도를 재고 정함)

| 스킬 | 하는 일 | 쓰는 그림 |
|---|---|---|
| 기본 공격 방패 치기 | 앞쪽 적 여럿을 때림 (밀어내지 않음) | 4 |
| Q 도발 | 주변 적을 앞으로 끌어당기며 피해, 몇 초 동안 나만 노림 (보스도) | 1 · 5 · 6 |
| E 방패 막기 (2차) | 받는 피해를 크게 줄이고, 끝날 때 맞은 만큼 주변 폭발 (최대치 있음) | 2 · 7 · 8 · 9 · 10 |
| R 수호의 성역 (3차) | 성역 안 파티원 피해 감소, 안의 적은 계속 피해 | 3 · 11 · 12 · 13 |

- 세기 목표: 여러 마리 = 검사의 80~90%, 한 마리 = 힐러보다 세고 검사보다 약함
- 무기: 검사 무기를 같이 씀
