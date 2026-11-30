const PARENT_ITEM_ID = '2925229218';
const MONDAY_ENDPOINT = 'https://api.monday.com/v2';

const allowedInterests = new Set([
  '그림 그리기, 만들기 등 손으로 무언가 창작할 때',
  '자신만의 이야기나 세계관을 상상하고 말로 풀어낼 때',
  '게임, 애니메이션, 책 속 캐릭터와 스토리에 깊이 빠질 때',
  '새로운 디지털 기기나 툴을 호기심 있게 탐색할 때',
  '아직 뚜렷한 관심사를 찾는 중이에요 (탐색 단계)',
]);
const allowedExpectations = new Set([
  '정답 찾기가 아닌, 스스로 생각하고 표현하는 주체적인 힘',
  '나만의 그림책 출간·캐릭터 창작 등 작지만 확실한 성취 경험(Momentum)',
  '전 세계 또래 친구들과 소통하며 시야를 넓히는 글로벌 커뮤니티 경험',
  "디지털 기기를 단순 소비가 아닌 '창작의 도구'로 다루는 습관",
]);

function validText(value, max) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max;
}

function validSubmission(body) {
  return body && typeof body === 'object'
    && validText(body.parentName, 60)
    && validText(body.phone, 30)
    && /^[+\d][\d\s()+-]{7,29}$/.test(body.phone.trim())
    && validText(body.location, 120)
    && validText(body.childInfo, 120)
    && Array.isArray(body.interests)
    && body.interests.length >= 1 && body.interests.length <= allowedInterests.size
    && body.interests.every((value) => allowedInterests.has(value))
    && allowedExpectations.has(body.expectation)
    && (body.notes === undefined || (typeof body.notes === 'string' && body.notes.length <= 2000));
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!req.headers['content-type']?.startsWith('application/json')) return res.status(415).json({ error: 'JSON required' });
  if (Number(req.headers['content-length'] || 0) > 8000) return res.status(413).json({ error: 'Request too large' });
  if (req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host) return res.status(403).json({ error: 'Origin not allowed' });
    } catch {
      return res.status(403).json({ error: 'Origin not allowed' });
    }
  }
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; }
  catch { return res.status(400).json({ error: 'Invalid JSON' }); }
  if (!validSubmission(body)) return res.status(400).json({ error: 'Invalid submission' });
  if (!process.env.MONDAY_API_TOKEN) return res.status(503).json({ error: 'Service unavailable' });

  const parentName = body.parentName.trim();
  const details = [
    `관심사: ${body.interests.join(' / ')}`,
    `기대하는 변화: ${body.expectation}`,
    `아이의 이야기·질문: ${body.notes?.trim() || '없음'}`,
  ].join('\n');
  const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const columnValues = {
    text_mm0cqmpb: parentName,
    text7: body.childInfo.trim(),
    text_mkpjw31r: body.location.trim(),
    text67: body.phone.trim(),
    date: { date },
    text6: details,
    color_mkp67xev: { label: '공식 홈페이지' },
  };
  const query = `mutation ($parentId: ID!, $name: String!, $columns: JSON!) {
    create_subitem(parent_item_id: $parentId, item_name: $name, column_values: $columns) { id }
  }`;
  try {
    const upstream = await fetch(MONDAY_ENDPOINT, {
      method: 'POST',
      headers: { Authorization: process.env.MONDAY_API_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, variables: {
        parentId: PARENT_ITEM_ID,
        name: `상담 신청 · ${parentName}`,
        columns: JSON.stringify(columnValues),
      } }),
    });
    const result = await upstream.json();
    if (!upstream.ok || result.errors?.length || !result.data?.create_subitem?.id) {
      console.error('Monday submission failed', upstream.status, result.errors?.map((error) => error.message));
      return res.status(502).json({ error: 'Submission failed' });
    }
    return res.status(201).json({ ok: true });
  } catch (error) {
    console.error('Monday connection failed', error.message);
    return res.status(502).json({ error: 'Submission failed' });
  }
};
