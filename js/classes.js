"use strict";
/* 직업별 기본 공격: dm=피해 배율, cd=공격 간격(초), R=근접 사거리, n=한 번에 때리는 적 수, cone=정면 판정 폭(-1 전방위 ~ 1 정면만) */
var CLS = {
  "": { dm: 1, cd: 0.4, R: 66, n: 1, cone: -0.2 },
  war: {
    dm: 1.3 /* 1.128 → 1.3 (2026.12.17 "검사 일반 공격 좀 더 쌔게", +15%). 1.55로 올렸다가 유저 "검사 그냥도 세다 놔둬"로 되돌림 */,
    cd: 0.73 /* 0.6 → 0.66 (유저 "검사 공속 조금 더 너프") → 0.73 (2026.12.16 "검사 일반 공격 공속 너프") */,
    R: 74,
    n: 5,
    cone: -0.35,
  } /* 앞쪽 범위 베기: 최대 5마리. 1.45 → 1.305 ("10% 너프") → 1.109 ("15% 너프") → 1.18 ("검사 2.2에 맞춰") → 1.128 ("마법사 기준으로", 실측 보스 DPS) */,
  ass: {
    dm: 0.997 /* 0.831 → 0.997 (2026.12.23 유저 "딜이 약함, 20% 정도", J·Q·E 모두) */,
    cd: 0.4,
    R: 68 /* 60 → 68 (2026.12.23 유저 "범위 살짝만") */,
    n: 4 /* 범위 공격 (2026.12.17 유저 요청, 예전 1마리) */,
    cone: -0.2,
  } /* 사거리 46→60, 이동 속도 +15% 패시브(spdMul). 1.2 → 0.831 ("마법사 기준으로") */,
  arc: {
    dm: 0.83 /* 0.72 → 0.83 (2026.12.19 유저 "궁수 버프", +15%) */,
    cd: 0.42,
    R: 66,
    n: 1,
    cone: -0.2,
  } /* 원거리 너프 0.95→0.75→0.665 ("마법사 기준으로") */,
  mag: {
    dm: 0.95 /* 0.585 → 0.78 (2026.12.17 "아직도 암살자·힐러보다 약함") → 0.95 (2026.12.21 "마법사 좀 더 버프") */,
    cd: 0.28,
    R: 66,
    n: 1,
    cone: -0.2,
  } /* 0.65→0.52→0.56→0.616("10% 버프")→0.585("2.3에 맞춰") + 구슬 주변 50% 폭발(MAG_SPL) */,
  hea: {
    dm: 1.02,
    cd: 0.6,
    R: 84,
    n: 99,
    cone: -1,
  } /* 0.75→0.9→1.2("힐러 2.0")→1.02("1.7로"), "마법사 기준"으로 1.306 했다가 유저 "힐러는 그대로"로 1.02, 스킬 마나 ×0.7. 회복량은 dm과 상관없음 */,
};
var ASS_KN = 12 /* 암살자 스킬 단검 수 */,
  WAR_DR = 0.8 /* 검사 패시브: 받는 피해 ×0.8 */,
  ASS_EV = 0.15 /* 암살자 패시브: 공격 15% 회피 */,
  ASS_BOUNCE2 = 0.4 /* 암살자 Q 단검: 첫 튕김은 꼭, 두 번째 튕김 확률 (2026.12.18 유저) */,
  /* 암살자 E 그림자 연격 (유저 2026.12.23 "암살자 e스킬이 너무 별로" → 예전 그림자 이동): n번 베기, 한 번 = 기본 피해 × dm,
     곁의 적(sr 안)은 × sd, 결투 상대는 dm × pv. R = 적을 찾는 거리, gap = 베는 간격(초) */
  ASS_E = { n: 6, dm: 2.2, sd: 1.1, sr: 55, pv: 0.55, R: 200, gap: 0.11 },
  ASS_SK_CR = 0.03 /* 암살자 스킬 치명타 확률 +3%p (유저 2026.12.24 "쫌 높여줘"로 +10%p → "너무 사기다, 낮춰줘"). core.js JOBS의 글도 같이 바꿀 것 */,
  ASS_ATK = 1.1 /* 암살자 기본 공격만 +10% (유저 2026.12.23 "피해량도 살짝만") */,
  MAG_SPL = [60, 0.7] /* 마법사 구슬: 맞은 곳 반경 60 안의 다른 적에게 70% 피해 (예전 46 · 50%) */,
  ARC_PN = 5 /* 궁수 화살(기본·Q)이 꿰뚫는 적 수 (3 → 5, 2026.12.24 전체 밸런스: 다섯 마리 뭉침이 다른 직업의 절반이었음) */,
  ARC_QM = 1.6; /* 궁수 Q 화살 한 발 피해 배율 (1.1 → 1.4 → 2026.12.19 "궁수 버프" 1.6) */
function clsOf() {
  return CLS[atkJob()] || CLS[""]; /* 전직 전이면 장착한 무기 종류 (core.js atkJob) */
}
/* 힐러 기본 공격: 내 주변 원형 마법 (골렘 땅찍기처럼 범위 안 모든 적에게 약한 피해) */
function heaPulse() {
  var R = clsOf().R,
    dm = baseDmg(),
    cr = critTake();
  P.swing = 0.25;
  netFx(["h", P.x, P.y, 0]);
  rings.push({ x: P.x, y: P.y + 10, r: R, t: 0.4, T: 0.4, c: "150,255,170" });
  rings.push({ x: P.x, y: P.y + 10, r: R * 0.55, t: 0.3, T: 0.3, c: "255,240,160" });
  mobs.forEach(function (m) {
    if (m.dead || m.hide) return;
    var rr = R + m.r * 0.6;
    if (
      inEll(m.x, m.y + 12, P.x, P.y + 10, rr, rr * 0.55) ||
      (BHB[m.type] && bHit(m, P.x, P.y - 8, R * 0.55))
    ) {
      pfxCrit = cr;
      hitMob(m, dm, 8);
    }
  });
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}
/* 힐러 스킬: 반경 HEALR 안의 나 + 동료 모두 회복 (동료는 멀티플레이 연결 시 others 목록)
   + 같은 범위 안의 적에게는 피해 HEAL_DM × 기본 피해, 빨간 이펙트 (유저 요청: "범위 내 적은 피해를 입고, 아군은 힐을") */
var HEALR = 200,
  HEAL_DM = 2.4 /* 3 → 2.4 (2026.12.18 유저 "힐러 q 데미지 조금 낮춰") */,
  HEAL_P = 0.34 /* 회복량 최대 체력의 40% → 34% (2026.12.19 유저 "힐러 치유량 조금 감소") */,
  HEAL_DUEL = 0.3; /* 결투 중 힐러 자기 회복 = 최대 체력 × HEAL_P × 0.3 = 약 10%, 장신구 피회복 보너스는 안 받음
    (0.5인데 피회복 +676%까지 곱해져 높은 레벨 힐러는 5초마다 체력이 가득 차 못 이겼음, 2026.12.22 결투 밸런스) */
function healAura() {
  var h = Math.round(P.max * HEAL_P * (duelOn() ? HEAL_DUEL : healMul())),
    n = 0;
  P.hp = Math.min(P.max, P.hp + h);
  fx.push({ x: P.x, y: P.y - 30, t: 1, s: "+" + h, c: "#7fe08a" });
  sfx.push({ k: "fx_heal", x: P.x, y: P.y, t: 0.6, T: 0.6, sc: 1 });
  pfx("heal", P.x, P.y + 12, { follow: 1, sc: 1.1 });
  rings.push({ x: P.x, y: P.y + 10, r: HEALR, t: 0.8, T: 0.8, c: "120,255,150" });
  Object.keys(others).forEach(function (k) {
    var o = others[k];
    if (Math.hypot(o.x - P.x, o.y - P.y) > HEALR) return;
    if (duelOn() || o.du || o.dead)
      return; /* 결투 중이면(나든 상대든) 치유 안 함: 1 대 1 상대가 치유되던 문제 */
    n++;
    var ha = o.max ? Math.round(o.max * HEAL_P * healMul()) : 0;
    if (o.max) o.hp = Math.min(o.max, (o.hp || 0) + ha);
    if (o.id) NET.send("heal", { to: o.id, p: HEAL_P * healMul() }); /* 멀티: 상대 화면에서 회복 */
    fx.push({ x: o.x, y: o.y - 30, t: 1, s: ha ? "+" + ha : "치유!", c: "#7fe08a" });
    sfx.push({ k: "fx_heal", x: o.x, y: o.y, t: 0.6, T: 0.6, sc: 0.8 });
    pfx("heal", o.x, o.y + 12, {});
  });
  if (n) fx.push({ x: P.x, y: P.y - 48, t: 1.2, s: "동료 " + n + "명 치유", c: "#bff5c8" });
  /* 범위 안 적: 피해 + 빨간 빛 */
  var dm = Math.round(baseDmg() * (evOn() ? EV.hea.q.dm : HEAL_DM)),
    cr = critTake(),
    hitN = 0;
  mobs.forEach(function (m) {
    if (m.dead || m.hide) return;
    var rr = HEALR + m.r * 0.6;
    if (
      !inEll(m.x, m.y + 12, P.x, P.y + 10, rr, rr * 0.55) &&
      !(BHB[m.type] && bHit(m, P.x, P.y - 8, HEALR * 0.55))
    )
      return;
    var hp0 = m.hp;
    pfxCrit = cr;
    hitMob(m, dm, 6);
    if (m.hp === hp0 && !m.dead && !(MT[m.type] && MT[m.type].boss)) return; /* 안전지대 등으로 막힘 */
    hitN++;
    rings.push({ x: m.x, y: m.y + 10, r: 34 + m.r, t: 0.5, T: 0.5, c: "255,60,60" });
    rings.push({ x: m.x, y: m.y + 10, r: 16 + m.r * 0.5, t: 0.35, T: 0.35, c: "255,150,120" });
    rings.push({ x: m.x, y: m.y + 10, r: 54 + m.r, t: 0.7, T: 0.7, c: "200,20,40" });
    pfx("crit", m.x, m.y + 12, { sc: 0.9, sp: 1.1 });
  });
  if (hitN) rings.push({ x: P.x, y: P.y + 10, r: HEALR * 0.92, t: 0.6, T: 0.6, c: "255,70,70" });
  netFx(["H", P.x, P.y, 0, hitN ? 1 : 0]);
  mobs = mobs.filter(function (m) {
    return !m.dead;
  });
}
