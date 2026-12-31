/* =========================================================
   Before / After A/B 비교용 음원 경로
   ---------------------------------------------------------
   실제 Raw / Master 음원을 이 media/ 폴더에 넣고 아래 경로를
   채우면 페이지를 열 때 자동으로 플레이어에 연결됩니다.

   현재 연결된 트랙
     곡명    : EYESHALFSHUT — ASPARTAME (LEWITT Remix Challenge)
     출처    : Multitrack: LEWITT × EYESHALFSHUT — "ASPARTAME" (recorded with LCT 540 S)
     라이선스: 비상업 포트폴리오 공개 허용
     A 원본  : 44.1 kHz / 24-bit WAV → 256 kbps 스테레오 MP3 (볼륨·톤 보정 없음)
     B 마스터: REAPER v7.78 믹싱·마스터링 렌더 → 256 kbps 스테레오 MP3

   비워 두면(null) 빈 플레이어로 시작하고, 방문자는 페이지에서
   파일을 직접 선택해 A/B 비교 재생할 수 있습니다.
   ========================================================= */
window.AB_TRACKS = {
  before: 'media/aspartame-before-raw.mp3',
  after: 'media/aspartame-after-master.mp3'
};
