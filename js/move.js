"use strict";
/* ===== 서버 이사 (유저 2026.12.23 "12시 30분부터 서버 닫고 이때 저장된 애들 기록으로 옮길게") =====
   닫는 시각은 서버에만 있다(tools/supabase-close.sql close_left() = 남은 초, 없으면 null). 1분마다 물어보고
   15분 전부터 알림 → 20초 전에 기록 올림 → 0초에 화면을 멈춤. 다시 열면(set_close(null)) 새로고침해서 바로 됨. */
var MV = { left: null, at: 0, said: 99, tm: 0, tm2: 0 };
var MV_TXT = "서버를 옮기는 중이라 잠깐 닫았어요. 기록은 안전하게 저장돼 있어요. 다시 열리면 알려 줄게요!";
async function mvAsk() {
  var c = typeof sbClient === "function" && sbClient();
  if (!c || sbFull()) return null;
  try {
    var r = await Promise.race([
      c.rpc("close_left"),
      new Promise(function (ok) {
        setTimeout(ok, 4000);
      }),
    ]);
    return r && !r.error && typeof r.data === "number" ? r.data : r && !r.error ? null : undefined;
  } catch (e) {
    return undefined; /* 못 물어봄: 전에 알던 대로 */
  }
}
function mvClose() {
  if (!started || $("tablock")) return;
  tabLock = true; /* 이 뒤로는 기기에도 서버에도 저장하지 않음 */
  var b = document.createElement("div");
  b.id = "tablock";
  b.textContent = MV_TXT;
  var rb = document.createElement("button");
  rb.textContent = "새로고침";
  rb.onclick = function () {
    location.reload();
  };
  b.appendChild(rb);
  document.body.appendChild(b);
}
function mvSet(left) {
  if (left === undefined || tabLock) return;
  clearTimeout(MV.tm);
  clearTimeout(MV.tm2);
  MV.left = left;
  if (left === null || !started) return;
  if (left <= 0) return mvClose();
  if (left > 900) return;
  var m = Math.ceil(left / 60);
  if (m !== MV.said) {
    MV.said = m;
    fx.push({
      x: P.x,
      y: P.y - 60,
      t: 6,
      s: "⚠ " + m + "분 뒤에 서버를 닫아요 (서버 이사)",
      c: "#ffe066",
      big: 1,
    });
  }
  if (left > 90) return;
  MV.tm2 = setTimeout(
    function () {
      saveNow(true);
    },
    Math.max(0, left - 20) * 1000,
  );
  MV.tm = setTimeout(mvClose, left * 1000);
}
setInterval(function () {
  if (started && !tabLock) mvAsk().then(mvSet);
}, 60000);
(function () {
  var v0 = verOK;
  verOK = async function () {
    var l = await mvAsk();
    if (typeof l === "number" && l <= 0) {
      tmsg(MV_TXT, true);
      return false;
    }
    setTimeout(function () {
      if (started) mvSet(l);
    }, 8000);
    return v0();
  };
})();
