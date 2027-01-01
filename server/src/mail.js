/* ===== 지메일로 메일 보내기 (유저 2027.1.1: 돈이 안 드는 방법으로) =====
   인터넷 주소를 사지 않아도 아무에게나 보낼 수 있음. 게임용 지메일의 "앱 비밀번호"로 smtp.gmail.com:465에 바로 연결.
   주소 · 코드 · 비밀번호는 오류 글에도 기록에도 남기지 않음. 잘 보냈으면 "", 아니면 어디서 막혔는지 */
import { connect } from "cloudflare:sockets";

const b64 = (s) => {
  let r = "";
  for (const c of new TextEncoder().encode(s)) r += String.fromCharCode(c);
  return btoa(r);
};
const wrap = (s) => b64(s).replace(/.{76}/g, "$&\r\n");
/* 머리글의 한글: 한 토막이 75자를 넘지 않게 나눔 */
const head = (s) => (s.match(/[\s\S]{1,12}/gu) || []).map((x) => "=?UTF-8?B?" + b64(x) + "?=").join("\r\n ");

export async function gmail(env, to, subject, text, html) {
  const user = String(env.GMAIL_USER || "").trim(),
    pass = String(env.GMAIL_PASS || "").replace(/\s/g, ""),
    test = env.TEST && env.SMTP_TEST; /* "주소:포트" = 시험용 가짜 메일 서버 */
  let so,
    at = "연결",
    tm;
  const run = async () => {
    so = test
      ? connect(test, { secureTransport: "off", allowHalfOpen: false })
      : connect({ hostname: "smtp.gmail.com", port: 465 }, { secureTransport: "on", allowHalfOpen: false });
    so.closed.catch(() => {});
    const r = so.readable.getReader(),
      w = so.writable.getWriter(),
      dec = new TextDecoder();
    let buf = "";
    /* 답 하나 읽기: "250-…"은 이어지는 줄, "250 …"이 마지막 줄 */
    const ans = async (ok) => {
      for (;;) {
        const m = /^(?:\d{3}-[^\n]*\n)*(\d{3})(?: [^\n]*)?\r?\n/.exec(buf);
        if (m) {
          buf = buf.slice(m[0].length);
          if (!m[1].startsWith(ok)) throw new Error(m[1]);
          return;
        }
        const { value, done } = await r.read();
        if (done || buf.length > 20000) throw new Error("끊김");
        buf += dec.decode(value, { stream: true });
      }
    };
    const say = async (s, ok) => {
      await w.write(new TextEncoder().encode(s + "\r\n"));
      await ans(ok);
    };
    await ans("220");
    at = "인사";
    await say("EHLO legend-rpg", "250");
    at = "지메일 로그인";
    await say("AUTH PLAIN " + b64("\0" + user + "\0" + pass), "235");
    at = "보내기";
    await say("MAIL FROM:<" + user + ">", "250");
    await say("RCPT TO:<" + to + ">", "25");
    await say("DATA", "354");
    const bd = "lg" + crypto.randomUUID().replace(/-/g, "");
    await say(
      [
        "From: Legend RPG <" + user + ">",
        "To: <" + to + ">",
        "Subject: " + head(subject),
        "Date: " + new Date().toUTCString().replace("GMT", "+0000"),
        "Message-ID: <" + crypto.randomUUID() + "@" + user.split("@")[1] + ">",
        "MIME-Version: 1.0",
        'Content-Type: multipart/alternative; boundary="' + bd + '"',
        "",
        "--" + bd,
        "Content-Type: text/plain; charset=UTF-8",
        "Content-Transfer-Encoding: base64",
        "",
        wrap(text),
        "--" + bd,
        "Content-Type: text/html; charset=UTF-8",
        "Content-Transfer-Encoding: base64",
        "",
        wrap(html),
        "--" + bd + "--",
        ".",
      ].join("\r\n"),
      "250",
    );
    /* 여기서부터는 이미 보낸 것 */
    w.write(new TextEncoder().encode("QUIT\r\n")).catch(() => {});
  };
  try {
    await Promise.race([
      run(),
      new Promise((_, no) => {
        tm = setTimeout(() => no(new Error("15초 넘게 답이 없음")), 15000);
      }),
    ]);
    return "";
  } catch (e) {
    return at + " 단계 (" + String((e && e.message) || e).slice(0, 80) + ")";
  } finally {
    clearTimeout(tm);
    if (so)
      try {
        so.close().catch(() => {});
      } catch (e) {}
  }
}
