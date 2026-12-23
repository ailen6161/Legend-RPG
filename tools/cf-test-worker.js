// Cloudflare 시험용 Worker: 학교 계정에서 사이트가 열리는지 · 실시간 연결(WebSocket)이 되는지 한 번에 보기
// Workers → 만든 Worker → Edit code → 있던 글을 모두 지우고 이것을 붙여 넣고 Deploy → 주소를 학교 계정에서 열기
const PAGE = `<!DOCTYPE html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<title>연결 시험</title><body style="font:20px sans-serif;padding:24px;line-height:1.8">
<b>1. 사이트 열림: 성공</b><div id="a">2. 실시간 연결: 확인 중...</div><script>
var a=document.getElementById("a"),t=Date.now(),ok=0;
try{var w=new WebSocket("wss://"+location.host+"/ws");
w.onopen=function(){w.send("hi")};
w.onmessage=function(){ok=1;a.innerHTML="<b>2. 실시간 연결: 성공</b> ("+(Date.now()-t)+"ms)"};
w.onclose=w.onerror=function(){if(!ok)a.innerHTML="<b>2. 실시간 연결: 막힘</b>"};}catch(e){a.textContent="2. 실시간 연결: 막힘 "+e}
setTimeout(function(){if(!ok)a.innerHTML="<b>2. 실시간 연결: 막힘 (10초 동안 대답 없음)</b>"},10000);
</script></body></html>`;
export default {
  async fetch(req) {
    if (req.headers.get("Upgrade") === "websocket") {
      const [me, you] = Object.values(new WebSocketPair());
      you.accept();
      you.addEventListener("message", (e) => you.send("ok " + e.data));
      return new Response(null, { status: 101, webSocket: me });
    }
    return new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8" } });
  },
};
