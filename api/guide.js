export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "POST 요청만 허용됩니다." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Vercel 환경 변수에 GEMINI_API_KEY가 설정되지 않았습니다." });
  }

  try {
    const { dong, day, timeRange, schedule, question } = req.body || {};

    const prompt = [
      `대상 지역: ${dong || "군자동"}`,
      `기준 요일: ${day || "오늘"}요일`,
      `배출 가능 시간대: ${timeRange || "18:00 ~ 24:00"}`,
      `오늘 품목별 배출 상태: ${Array.isArray(schedule) ? schedule.join(", ") : "정보 없음"}`,
      `사용자 질문: ${question}`,
      "원룸에 거주하는 대학생에게 한국어로 짧고 명확하게(3~5문장) 안내해 주세요. 지자체 세부 규정이나 실제 데이터 반영 여부가 불확실한 부분은 '확인 필요'로 안내하거나 관할 행정기관 확인을 권고해 주세요."
    ].join("\n");

    const model = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: data?.error?.message || "Gemini API 호출 중 오류가 발생했습니다."
      });
    }

    const answer =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "답변을 생성하지 못했습니다.";

    return res.status(200).json({ answer });
  } catch (err) {
    return res.status(500).json({ error: err.message || "서버 오류가 발생했습니다." });
  }
}
