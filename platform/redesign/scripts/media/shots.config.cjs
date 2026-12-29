// Which screen, at what window size, and which part of it (see shots.cjs). CSS pixels; x counts from
// the page's start edge (right in Arabic, left in English). Each crop starts high enough to keep the
// screen's own «بيانات تجريبية / Demo data» mark. The wallet needs 1440: its reward log collides below that.
exports.SHOTS = [
  { name: 's-overview', route: 'advertiser', w: 1280, h: 960, clip: { x: 240, y: 5, w: 1040, h: 780 } },
  { name: 's-reports', route: 'advertiser-reports', w: 1200, h: 960, clip: { x: 0, y: 0, w: 1200, h: 900 } },
  { name: 's-review', route: 'admin-review', w: 1280, h: 800, clip: { x: 240, y: 10, w: 1040, h: 780 } },
  { name: 's-wallet', route: 'clipper-wallet', w: 1440, h: 900, clip: { x: 244, y: 18, w: 784, h: 588 } },
  { name: 's-campaign', route: 'campaign', w: 880, h: 900, clip: { x: 8, y: 60, w: 864, h: 648 } },
  { name: 'm-overview', route: 'advertiser', w: 390, h: 780, clip: { x: 0, y: 0, w: 390, h: 780 } },
  { name: 'm-wallet', route: 'clipper-wallet', w: 390, h: 780, clip: { x: 0, y: 0, w: 390, h: 780 } },
];
