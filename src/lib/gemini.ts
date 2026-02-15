import { GoogleGenerativeAI } from "@google/generative-ai";

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

export interface GiftRecommendation {
  id: number;
  name: string;
  price: string;
  reason: string;
  tags: string[];
  imageKeyword: string; // 이미지 검색용 키워드
}

export const getGiftRecommendations = async (
  receiver: string,
  relation: string,
  age: string,
  budget: string,
  interest: string,
  language: 'ko' | 'en' | 'ja' = 'ko'
): Promise<GiftRecommendation[]> => {
  if (!API_KEY) {
    throw new Error("Gemini API Key가 설정되지 않았습니다.");
  }

  const genAI = new GoogleGenerativeAI(API_KEY);
  const model = genAI.getGenerativeModel({ model: "gemini-pro" });

  const prompt = `
    당신은 20년 경력의 선물 추천 전문가입니다.
    다음 조건에 맞는 최고의 선물 3가지를 추천해주세요.
    
    [조건]
    - 받는 사람: ${receiver}
    - 관계: ${relation}
    - 연령대: ${age}
    - 예산: 약 ${budget}원 (또는 이에 준하는 금액)
    - 관심사/특징: ${interest}
    - 응답 언어: ${language === 'ko' ? '한국어' : language === 'ja' ? '일본어(Japanese)' : '영어(English)'}

    [응답 규칙]
    - ${language === 'ko' ? '반드시 한국 상황에 맞는, 국내에서 구매 가능한 실제 브랜드나 제품명을 추천하세요.' : language === 'ja' ? '반드시 일본 상황에 맞는, 일본에서 구매 가능한 실제 브랜드나 제품명(예: 일본 백화점 브랜드, 아마존 재팬 인기템 등)을 추천하세요.' : 'Recommend actual products or brands available internationally.'}
    - 응답은 반드시 아래 JSON 형식을 지켜주세요.
    
    [응답 형식 (JSON 배열)]
    [
      {
        "id": 1,
        "name": "제품명",
        "price": "가격대",
        "reason": "추천 이유 (감성적인 1~2문장)",
        "tags": ["태그1", "태그2"],
        "imageKeyword": "대표 이모지 1개"
      }
    ]
  `;

  try {
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    // JSON 파싱 (혹시 모를 마크다운 제거)
    const jsonString = text.replace(/```json/g, "").replace(/```/g, "").trim();
    const recommendations = JSON.parse(jsonString);

    return recommendations;
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw new Error("선물 추천을 받아오는 중 문제가 발생했습니다.");
  }
};
