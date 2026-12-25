'use strict';
/* 휴대폰 앱(Capacitor)으로 실행할 때 필요한 것만 모은다. 웹에서는 거의 하는 일이 없다 */
const Shell = {
  native: !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()), ver: '',
  /** 120Hz 화면에서도 1초에 60번쯤만 그려 열과 배터리를 아낀다 */
  gap: matchMedia('(pointer:coarse)').matches ? 10 : 0,
  app() { return this.native && window.Capacitor.Plugins && window.Capacitor.Plugins.App; },
  init() {
    const A = this.app(); if (!A) return;
    A.addListener('backButton', () => this.back()); A.getInfo().then(i => { this.ver = `${i.version} (${i.build})`; }).catch(() => { });
  },
  /** 뒤로 가기: 열린 창을 위에서부터 하나씩 닫고, 닫을 것이 없으면 끝낼지 묻는다 */
  back() {
    const up = q => !$(q).hidden;
    if (up('#ask')) return UI.acts.askN(); if (Guide.on) return Guide.ok(); if (up('#load') || Game.busy) return; if (up('#talk')) return UI.acts.talkOk(); if (UI.sheetOn) return UI.acts.sheetBack(); if (up('#story')) return UI.acts.skip();
    if (Battle.on) return UI.toast('전투가 끝난 뒤에 나갈 수 있습니다');
    UI.ask('게임을 끝낼까요? 지금까지의 기록은 저장됩니다.', '끝내기', '계속하기', () => this.quit());
  },
  quit() { Game.save(); const A = this.app(); if (A) A.exitApp(); }
};
