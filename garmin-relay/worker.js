// SIO ⌚ 가민 푸시 중계 (Cloudflare Workers 무료)
// 가민은 활동이 생기면 이 주소로 POST를 보내고 '바로 200 응답'을 기대해요.
// Apps Script 웹앱은 POST에 302로 답해서 가민이 실패로 볼 수 있어 → 여기서 200을 바로 주고, 내용은 Apps Script로 넘김.
// 환경 변수(Settings → Variables): GAS_URL = 웹앱 /exec 주소, RELAY_KEY = Apps Script의 GARMIN_RELAY_KEY와 같은 값 (Secret으로)
export default {
  async fetch(req, env, ctx) {
    if (req.method !== 'POST') return new Response('SIO garmin relay ok');
    const body = await req.text();
    const url = env.GAS_URL + '?action=garminPush&key=' + encodeURIComponent(env.RELAY_KEY);
    const send = async () => {
      for (let i = 0; i < 3; i++) {   // 실패하면 두 번 더
        try { const r = await fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, redirect: 'follow' }); if (r.ok) return; } catch (e) {}
        await new Promise(res => setTimeout(res, 2000 * (i + 1)));
      }
    };
    ctx.waitUntil(send());
    return new Response('', { status: 200 });
  }
};
