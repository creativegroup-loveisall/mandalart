# 용두식탁 2027 만다라트

https://creativegroup-loveisall.github.io/mandalart/

## 스택
- Vite + React 19 + TypeScript
- Vitest (테스트), oxlint (린트)
- canvas로 이미지 저장(`src/mandalart/poster.ts`), lz-string (공유 링크 압축)

## 명령어
```bash
npm install
npm run dev     # 개발 서버
npm test        # 테스트
npm run build   # 빌드
```

## 디자인
최종 디자인은 `mandalart-web-v13.ai`(1440×900)이다. 화면의 그림은 모두 그 파일에서 뽑았고,
디자인이 바뀌면 다시 뽑는다: `python3 scripts/extract-art.py 디자인.ai`
이어서 `python3 scripts/walk-sheep.py`를 돌려 걷는 양의 머리와 다리를 다시 나눈다.
크기는 전부 디자인 단위 `--u`(아트보드 1px)로 적어서 창 크기에 맞춰 통째로 커지고 작아진다.

## 폴더 구조
```
src/
  mandalart/    도메인 로직 (데이터 모델, 저장, 공유 링크, 추천 단어, 요약, 이미지)
  assets/       v13에서 뽑은 그림과 글꼴
  components/   UI 컴포넌트 (보드, 칸, 추천 카드, 대화상자)
```
