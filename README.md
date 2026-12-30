# Sound Portfolio

Live FOH · Broadcast Audio · Mixing & Mastering 포트폴리오 (정적 웹사이트).

- Live: https://daeji7319.github.io/audio-portfolio/
- 구성: `index.html`, `styles.css`, `app.js`, `media/tracks.js`, `favicon.svg`

## 섹션

1. Hero / Overview — Live FOH · Broadcast Audio · Mixing & Mastering
2. Works — 라이브 밴드 영상(《월아한마당》), 배구 생중계, 방송부 장비·행사 관리 웹앱, EQ 귀 트레이닝 데모
3. Signal Flow — X32 Live Signal Flow 인터랙티브 다이어그램 (Main LR / Mix Bus 9·10)
4. Workflow — REAPER 보컬·마스터 체인 + Before/After A/B 플레이어
5. Gear & Tools — Behringer X32, REAPER, Premiere Pro, CapCut, OBS Studio, Web
6. Contact — 연락처 자리표시자

## Before / After 음원 연결

1. 실제 원본(Raw)과 마스터(Master) 파일을 `media/` 폴더에 넣습니다. (예: `media/before.mp3`, `media/after.mp3`)
2. `media/tracks.js`의 `window.AB_TRACKS`에 경로를 적습니다.

```js
window.AB_TRACKS = {
  before: 'media/before.mp3',
  after: 'media/after.mp3'
};
```

파일을 연결하지 않아도 방문자가 브라우저에서 직접 두 파일을 선택해 A/B 재생할 수 있습니다. (선택한 파일은 서버로 전송되지 않습니다.)

## 연락처 교체

`index.html`의 `#contact` 섹션에서 `<span class="contact-val contact-placeholder">연락처 추가 예정</span>`을 실제 이메일/인스타그램 주소로 바꿉니다.

## 로컬 실행

```bash
python3 -m http.server 8000 -d audio-portfolio
# http://localhost:8000/
```
