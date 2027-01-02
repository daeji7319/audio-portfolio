# Sound Portfolio

Live FOH · Broadcast Audio · Mixing & Mastering 포트폴리오 (정적 웹사이트, GitHub Pages).

- 구성: `index.html`, `styles.css`, `app.js`, `data.json`, `media/tracks.js`, `media/aspartame-before-raw.mp3`, `media/aspartame-after-master.mp3`, `assets/video/*.jpg`, `favicon.svg`

## 섹션

1. Hero / Overview — Live FOH · Broadcast Audio · Mixing & Mastering
2. Works — 라이브 밴드 영상(《월아한마당》), 배구 생중계, 방송부 장비·행사 관리 웹앱, EQ 귀 트레이닝 데모
3. Video Production — 직접 촬영·편집한 영상 작업물 6장(밴드부 멀티캠 2편, 댄스부 VAMOS 2편, 축제 패러디 예고편, 방송부 인스타그램 3분할 배너). 썸네일은 `assets/video/`에 번들, 확인된 YouTube 링크만 버튼 노출, 분류 필터(전체/라이브 밴드/댄스부/예고편/브랜딩) 지원
4. Case Studies — 문제 / 판단 근거 / 실제 조치 / 결과 · 배운 점 4단계 실전 트러블슈팅 3건 (FOH·송출 버스 분리, 백보컬 더커, REAPER 보컬·마스터링)
5. Signal Flow — X32 Live Signal Flow 인터랙티브 다이어그램 (Main LR / Mix Bus 9·10)
6. Workflow — REAPER 보컬·마스터 체인 + Before/After A/B 플레이어
7. Gear & Tools — Behringer X32, REAPER, Premiere Pro, CapCut, OBS Studio, Web
8. Contact — 연락처 (비어 있으면 `연락처 추가 예정` 표시)

## 관리자 편집 모드 (PIN)

방문자 화면은 그대로 깔끔한 포트폴리오이며, 푸터 오른쪽 구석의 아주 작은 `관리자` 자물쇠 버튼으로만 편집 모드에 들어갑니다.

- **인증**: PIN은 소스·DOM·README 어디에도 평문으로 저장하지 않습니다. `app.js`에는 `SHA-256(고정 솔트 + PIN)` 해시값만 들어 있고, 입력한 PIN의 해시를 계산해 비교합니다.
- **편집 모드에서 고칠 수 있는 것**
  - Hero & Overview — 헤드라인 3줄, 소개 문구, `SESSION READOUT` 각 행(라벨/값/강조), Overview 3항목
  - Works — 프로젝트 제목·설명·분류 라벨·역할 태그·레이아웃, 영상 카드(제목/아티스트/설명/링크/썸네일) 추가·수정·삭제, 도구 카드(웹앱) 추가·수정·삭제, **새 프로젝트 추가 / 삭제 / 순서 변경**
  - Video Production — 영상 작업물의 분류(필터)·라벨·제목·아티스트·역할 배지·설명·실무 스펙·썸네일 경로·링크 URL·버튼 문구, **영상 작업물 추가 / 삭제 / 순서 변경**
  - Case Studies — 태그·제목·장비 메타·`01 문제 / 환경` ~ `04 결과 / 배운 점`·실제 조치 목록(줄바꿈, `**굵게**` 지원)·수치 스펙, **케이스 추가 / 삭제 / 순서 변경**
  - Contact — `EMAIL`, `INSTAGRAM`, 선택 `NAME`(이름/닉네임). 비우면 방문자 화면에 `연락처 추가 예정` 유지, `NAME`은 비우면 숨김
  - Before / After A/B 음원 URL — `.mp3`/`.wav` 공개 직링크 2개
- **관리자 액션 바(하단 고정)**: `저장`, `편집 종료`, `기본값 복원`, `data.json 내보내기`, `data.json 가져오기`, `내용 복사`, `인쇄 / PDF 저장`
- **인쇄**: 편집 모드 중이거나 일반 상태에서 인쇄해도 관리자 바·모달·버튼은 출력되지 않고, 편집 중이면 현재 편집값을 깔끔한 문서 레이아웃으로 바꿔 출력한 뒤 인쇄가 끝나면 편집 화면으로 돌아옵니다.

## 저장 방식

정적 GitHub Pages에는 서버가 없으므로 저장은 두 단계입니다.

1. **이 브라우저에 즉시 저장(`localStorage`)** — 키 `soundfolio:content:v1`. `저장`을 누르면 바로 적용되고 새로고침해도 유지됩니다. 이 브라우저의 방문자 화면에는 저장된 편집본이 우선 표시됩니다.
2. **다른 기기 방문자에게 배포** — 관리자 바에서 `data.json 내보내기`로 받은 `data.json`을 저장소 루트의 `data.json`에 덮어쓰고 커밋·푸시하면, 모든 방문자가 그 내용을 기본값으로 보게 됩니다.
   - 페이지는 시작할 때 `data.json`을 불러오고(실패하면 `app.js` 내장 기본값 사용), 이 브라우저에 저장된 편집본이 있으면 그것을 우선 표시합니다.
   - `기본값 복원`은 이 브라우저의 저장본을 지우고 발행본(`data.json`) 상태로 되돌립니다.
   - `data.json 가져오기`로 내보낸 파일을 불러와 복원할 수 있습니다. 공유 저장을 위해 다른 앱의 데이터베이스 테이블은 사용하지 않습니다.

## 인쇄 / PDF 저장

히어로 영역과 Case Studies 섹션 헤더의 `인쇄 / PDF 저장` 버튼(`window.print()`)과 관리자 바의 인쇄 버튼은 A4 세로 기준 인쇄 레이아웃(`@media print`)으로 출력합니다. 오디오 데모·파일 선택기·버튼·관리자 UI는 인쇄에서 자동으로 숨겨지고, 시그널 플로우는 인쇄 전용 요약 표로 출력됩니다.

## Before / After 음원 연결

### 현재 연결된 A/B 트랙

- 곡명: `EYESHALFSHUT — ASPARTAME (LEWITT Remix Challenge)`
- 출처/라이선스: `Multitrack: LEWITT × EYESHALFSHUT — "ASPARTAME" (recorded with LCT 540 S) · 비상업 포트폴리오 공개 허용`
- A 원본(Raw): `media/aspartame-before-raw.mp3` — 44.1 kHz / 24-bit WAV를 256 kbps 스테레오 MP3로 변환 (볼륨·톤 보정 없음)
- B 마스터(Master): `media/aspartame-after-master.mp3` — REAPER v7.78 믹싱·마스터링 렌더를 256 kbps 스테레오 MP3로 변환
- 실측 스펙과 작업 체인은 `index.html`의 `#abTrack` 블록에 표기합니다. 트랙을 바꾸면 `media/tracks.js`, `data.json`의 `ab`, `#abTrack` 블록을 함께 수정하세요.

1. 관리자 편집 모드의 `BEFORE / AFTER 음원 공개 직링크`에 A(원본)·B(마스터) URL을 넣고 `저장`합니다. (예: `https://.../before.mp3`, `media/before.mp3`) 또는 `data.json`의 `ab.before` / `ab.after`를 직접 적습니다.
2. 기존 방식(`media/tracks.js`의 `window.AB_TRACKS`)도 `data.json`의 A/B URL이 비어 있을 때 대체값으로 계속 동작합니다.

```js
window.AB_TRACKS = {
  before: 'media/before.mp3',
  after: 'media/after.mp3'
};
```

파일을 연결하지 않아도 방문자가 브라우저에서 직접 두 파일을 선택해 A/B 재생할 수 있습니다. (선택한 파일은 서버로 전송되지 않습니다.)

## 로컬 실행

```bash
python3 -m http.server 8000 -d audio-portfolio
# http://localhost:8000/
```
