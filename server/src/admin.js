/* 관리 페이지 (/admin): 예전에 Supabase SQL로 하던 일(정지·조사·닫기·기록 받기)을 단추로 */
export default String.raw`<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Legend RPG 관리</title><style>
body{font:16px/1.6 system-ui,sans-serif;margin:0 auto;padding:16px;max-width:900px;background:#f7f4ec;color:#2b2118}
section{background:#fff;border:1px solid #d9cfba;border-radius:10px;padding:14px;margin:12px 0}h2{font-size:18px;margin:0 0 8px}
button{font:inherit;padding:7px 13px;margin:3px 3px 3px 0;border:1px solid #8a7450;border-radius:8px;background:#f1e6cc;cursor:pointer}button:active{background:#dfcfa6}
input,select{font:inherit;padding:7px;border:1px solid #b9a884;border-radius:8px;max-width:100%;box-sizing:border-box}
.t{overflow:auto;max-height:60vh}table{border-collapse:collapse;font-size:14px;white-space:nowrap}td,th{border-bottom:1px solid #e6dcc6;padding:4px 9px;text-align:left}th{position:sticky;top:0;background:#fff}
#msg{position:sticky;top:0;background:#2b2118;color:#ffe9b0;padding:8px 12px;border-radius:8px;min-height:24px;white-space:pre-wrap}.bad{color:#b3261e}</style></head><body>
<h1 style="font-size:22px">Legend RPG 관리</h1><div id="msg">관리 비밀번호를 넣어 주세요</div>
<section><input id="key" type="password" placeholder="관리 비밀번호 (ADMIN_KEY)" autocomplete="off"> <button id="go">들어가기</button><div id="info"></div></section>
<div id="all" hidden>
<section><h2>1. 예전 서버 기록 넣기</h2>supabase-export.sql로 받은 CSV 파일이나 여기서 받은 백업 파일. 서버가 닫혀 있을 때만 돼요.<br><input id="file" type="file"> <button id="imp">넣기</button></section>
<section><h2>2. 서버 열기 · 닫기</h2><button id="open">서버 열기</button><button id="shut">지금 닫기</button><br><input id="when" type="datetime-local"> <button id="shutat">이 시각에 닫기</button></section>
<section><h2>3. 플레이어</h2><button id="ppl">목록 보기</button><button id="fake">없는 학번만</button><button id="mac">매크로 의심</button><button id="sus">레벨이 갑자기 오른 사람</button><div class="t" id="list"></div></section>
<section><h2>4. 한 사람</h2><input id="sid" placeholder="아이디 또는 학번" maxlength="16" size="16" autocapitalize="off">
<button data-o="ban">정지</button><button data-o="unban">정지 풀기</button><button data-o="ok">멀티 승인</button><button data-o="idok">없는 학번 허용</button><button data-o="idno">허용 취소</button><button id="one">레벨 기록</button><button id="dev1">개발자로</button><button id="dev0">개발자 빼기</button><br>
<input id="pw" placeholder="새 비밀번호 (6자 이상)" autocomplete="off"> <button id="setpw">비밀번호 바꾸기</button><br>
경험치 <input id="bx" type="number" value="2" min="1" max="10" step="0.5" style="width:70px">배 <input id="bh" type="number" value="24" min="1" style="width:80px">시간 <button id="bst">이 사람에게</button><button id="bsta">모두에게</button></section>
<section><h2>이메일 로그인</h2><button id="mt">시험 메일 보내기</button> 게임용 지메일이 자기 자신에게 한 통 보내요</section>
<section><h2>5. 백업</h2><button id="bak">모든 기록 받기</button> 비밀번호는 안 들어가요. 아이디와 학번이 들어 있으니 다른 사람에게 보내지 마세요.</section>
<section><h2>6. 신고 · 문의</h2><button id="rep">새 신고 보기</button><button id="repa">끝낸 것까지</button> 줄을 누르면 신고당한 사람이 4번 칸에 들어가요. 채팅 글은 서버가 본 그대로예요.<br>4번 칸 사람: <button id="mu1">채팅 1일 멈춤</button><button id="mu7">7일 멈춤</button><button id="mu0">채팅 풀기</button><div class="t" id="rlist"></div></section>
</div><script>
var $=function(i){return document.getElementById(i)},key="";
function say(t,b){$("msg").textContent=t;$("msg").style.background=b?"#8c1d18":"#2b2118"}
async function call(op,a){var r;try{r=await(await fetch("/admin/api",{method:"POST",body:JSON.stringify({key:key,op:op,a:a||{}})})).json()}catch(e){r={error:"서버에 닿지 않아요"}}if(r.error){say(r.error,1);throw new Error(r.error)}return r.data}
function tm(t){if(!t)return"";var d=new Date(t);return isNaN(d)?"":(d.getMonth()+1)+"/"+d.getDate()+" "+d.getHours()+":"+("0"+d.getMinutes()).slice(-2)}
async function info(){var i=await call("info");$("all").hidden=false;$("info").textContent=(i.left===null?"🟢 열림":i.left<=0?"🔴 닫힘":"🟡 "+Math.ceil(i.left/60)+"분 뒤에 닫힘")+" · 계정 "+i.users+" · 기록 "+i.saves+" · 지금 접속 "+i.on+" · 오늘 통신량 "+Math.round(i.msg*100)+"%"+" · 승인 기다림 "+i.wait+" · 정지 "+i.bans+" · 새 신고 "+i.rep;return i}
$("go").onclick=async function(){key=$("key").value;await info();say("들어왔어요")};
$("key").onkeydown=function(e){if(e.key==="Enter")$("go").click()};
function table(H,R){var t=document.createElement("table"),h=t.insertRow();H.forEach(function(x){var c=document.createElement("th");c.textContent=x;h.appendChild(c)});R.forEach(function(r){var w=t.insertRow();r.forEach(function(x){w.insertCell().textContent=x==null?"":x});w.onclick=function(){if(/^[a-z0-9_]{4,16}$/.test(r[0]))$("sid").value=r[0]}});$("list").textContent="";$("list").appendChild(t);say(R.length+"명(줄). 줄을 누르면 아이디가 아래 칸에 들어가요")}
function csv(s){s=s.replace(/^\uFEFF/,"");var out=[],i=0,f="",q=false,row=[];for(;i<s.length;i++){var c=s[i];if(q){if(c==='"'){if(s[i+1]==='"'){f+='"';i++}else q=false}else f+=c}else if(c==='"')q=true;else if(c===","){row.push(f);f=""}else if(c==="\n"||c==="\r"){if(f||row.length){row.push(f);out.push(row);row=[];f=""}}else f+=c}if(f||row.length){row.push(f);out.push(row)}return out}
$("imp").onclick=async function(){var fl=$("file").files[0];if(!fl)return say("파일을 골라 주세요",1);var s=await fl.text(),L;try{L=/^\s*\[/.test(s)?JSON.parse(s):csv(s).filter(function(r){return r[0]!=="d"}).map(function(r){return JSON.parse(r[0])})}catch(e){return say("파일을 못 읽었어요. 글이 잘렸거나 다른 파일이에요: "+e.message,1)}
var c=L.filter(function(x){return x.t==="count"})[0],R=L.filter(function(x){return x.t!=="count"});if(!c)return say("맨 앞의 개수 줄이 없어요. SQL 결과를 통째로 받은 파일이 맞는지 보세요",1);if(c.r.n!==R.length)return say("다 안 받아졌어요: "+c.r.n+"줄이어야 하는데 "+R.length+"줄이에요. No limit으로 바꾸고 다시 받아 주세요",1);
var sum={},b=[],sz=0,done=0;async function send(){if(!b.length)return;var r=await call("import",{rows:b});for(var k in r)sum[k]=(sum[k]||0)+r[k];done+=b.length;b=[];sz=0;say("넣는 중… "+done+" / "+R.length)}
for(var i=0;i<R.length;i++){var n=JSON.stringify(R[i]).length;if(sz+n>1500000||b.length>=300)await send();b.push(R[i]);sz+=n}await send();await info();say("다 넣었어요! 계정 "+(sum.user||0)+" · 기록 "+(sum.save||0)+" · 정지 "+(sum.ban||0)+" · 개발자 "+(sum.dev||0)+"\n이제 이 파일은 지우세요")};
$("open").onclick=async function(){if(!confirm("서버를 열까요?"))return;await call("close",{at:null});await info();say("서버를 열었어요")};
$("shut").onclick=async function(){if(!confirm("지금 닫을까요? 하던 사람도 멈춰요"))return;await call("close",{at:Date.now()+30000});await info();say("30초 뒤에 닫혀요")};
$("shutat").onclick=async function(){var t=new Date($("when").value).getTime();if(!t)return say("시각을 골라 주세요",1);await call("close",{at:t});await info();say("정했어요")};
async function ppl(f,by){var L=(await call("people")).filter(f||function(){return true}).sort(by||function(a,b){return b.lv-a.lv});table(["아이디","이름","레벨","마지막 저장","가입","상태"],L.map(function(p){return[p.sid,p.nick,p.lv,tm(p.at),tm(p.made),[p.on&&"접속 중",p.dev&&"개발자",p.ban&&"정지",p.mail&&"이메일",!p.acc&&"계정 없음",p.acc&&!p.ok&&"승인 기다림",!p.real&&(p.idok?"허용한 학번":"없는 학번")].filter(Boolean).join(" · ")]}))}
$("ppl").onclick=function(){ppl()};$("fake").onclick=function(){ppl(function(p){return!p.real||p.idok})};
$("mac").onclick=async function(){var L=(await call("people")).filter(function(p){return p.mc}),n=function(p,k){return p.mc[k]||0};L.sort(function(a,b){return n(b,"u")-n(a,"u")||n(b,"r")-n(a,"r")||n(b,"f")-n(a,"f")||n(b,"b")-n(a,"b")||n(b,"a")-n(a,"a")});table(["아이디","이름","레벨","가짜 키","똑같은 간격","손 안 댐","보스방에 서 있음","오래 사냥","통과","실패","마지막"],L.map(function(p){return[p.sid,p.nick,p.lv].concat("urabtof".split("").map(function(k){return n(p,k)}),[tm(p.mc.d)])}))};
function logs(L){table(["아이디","이름","언제","전","후","골드","이유"],L.map(function(x){return[x.email,x.nick,tm(x.at),x.lv0,x.lv,x.gold,x.why]}))}
$("sus").onclick=async function(){logs(await call("log"))};
function sid(){var s=$("sid").value.trim().toLowerCase();if(!/^(\d{8}|[a-z][a-z0-9_]{3,15})$/.test(s)){say("아이디나 학번 8자리를 넣어 주세요",1);throw 0}return s}
async function reps(all){var L=await call("reports",{all:all?1:0}),t=document.createElement("table"),h=t.insertRow();["신고당한 사람","이름","까닭","채팅 · 글","신고한 사람","언제","상태",""].forEach(function(x){var c=document.createElement("th");c.textContent=x;h.appendChild(c)});L.forEach(function(r){var w=t.insertRow();[r.to_e,r.nick,r.kind,r.said,r.by_e,tm(r.at),[r.ban&&"정지",r.until>Date.now()&&"채팅 멈춤 ~"+tm(r.until),r.done&&"끝"].filter(Boolean).join(" · ")].forEach(function(x){var c=w.insertCell();c.textContent=x==null?"":x;c.style.whiteSpace="pre-wrap"});w.onclick=function(){if(r.to_e)$("sid").value=r.to_e};if(!r.done){var b=document.createElement("button");b.textContent="끝내기";b.onclick=async function(e){e.stopPropagation();await call("repdone",{id:r.id});w.remove();info()};w.insertCell().appendChild(b)}});$("rlist").textContent="";$("rlist").appendChild(t);say("신고 · 문의 "+L.length+"개")}
$("rep").onclick=function(){reps()};$("repa").onclick=function(){reps(1)};
[["mu1",24,"채팅을 1일 멈출까요?"],["mu7",168,"채팅을 7일 멈출까요?"]].forEach(function(x){$(x[0]).onclick=async function(){var s=sid();if(!confirm(s+": "+x[2]))return;await call("mute",{sid:s,h:x[1]});say(s+": 채팅을 멈췄어요")}});
$("mu0").onclick=async function(){var s=sid();await call("unmute",{sid:s});await info();say(s+": 채팅을 풀었어요")};
$("one").onclick=async function(){logs(await call("log",{sid:sid()}))};
document.querySelectorAll("[data-o]").forEach(function(b){b.onclick=async function(){var s=sid();if(!confirm(s+": "+b.textContent+"할까요?"))return;await call(b.dataset.o,{sid:s});await info();say(s+": "+b.textContent+" 했어요")}});
$("dev1").onclick=async function(){var s=sid();if(!confirm(s+"에게 개발자 권한을 줄까요?"))return;await call("dev",{sid:s,on:1});say("줬어요")};$("dev0").onclick=async function(){await call("dev",{sid:sid(),on:0});say("뺐어요")};
$("mt").onclick=async function(){say("보내는 중…");await call("mailtest");say("보냈어요! 게임용 지메일의 받은 편지함을 확인해 주세요")};
$("setpw").onclick=async function(){var s=sid();if(!confirm(s+" 비밀번호를 바꿀까요?"))return;await call("pw",{sid:s,pw:$("pw").value});$("pw").value="";say(s+" 비밀번호를 바꿨어요")};
$("bst").onclick=async function(){await call("boost",{sid:sid(),xp:+$("bx").value,h:+$("bh").value});say("버프를 줬어요 (5분 안에 받아요)")};$("bsta").onclick=async function(){if(!confirm("모두에게 줄까요?"))return;await call("boost",{sid:"*",xp:+$("bx").value,h:+$("bh").value});say("모두에게 줬어요")};
$("bak").onclick=async function(){var L=[],a="";for(;;){var r=await call("backup",{after:a});r.forEach(function(s){L.push({t:"save",r:{email:s.email,nick:s.nick,lv:s.lv,updated_at:s.at,data:JSON.parse(s.data)}})});say("받는 중… "+L.length);if(r.length<40)break;a=r[r.length-1].email}
L.unshift({t:"count",r:{n:L.length}});var u=document.createElement("a");u.href=URL.createObjectURL(new Blob([JSON.stringify(L)]));u.download="legend-backup-"+new Date().toISOString().slice(0,10)+".json";u.click();say(L.length-1+"명 기록을 받았어요")};
</script></body></html>`;
