import assert from 'node:assert/strict';
import { AD_CONFIG } from '../js/config.js';
let now = 0,
  earn = false,
  shows = 0;
const active = new Map(),
  ids = new Set();
const mock = {
  async initialize(opts) {
    assert.equal(opts.maxAdContentRating, 'Teen');
    assert.equal(opts.initializeForTesting, false);
  },
  async requestConsentInfo() {
    return { canRequestAds: true };
  },
  async addListener(event, fn) {
    active.set(event, fn);
    return { remove: () => active.delete(event) };
  },
};
for (const [type, event] of [
  ['Interstitial', 'interstitialAd'],
  ['RewardVideoAd', 'onRewardedVideoAd'],
  ['RewardInterstitialAd', 'onRewardedInterstitialAd'],
]) {
  mock['prepare' + type] = async (opts) => {
    ids.add(opts.adId);
    assert.equal(opts.isTesting, false);
  };
  mock['show' + type] = async () => {
    shows++;
    if (earn) active.get(event + 'Reward')?.();
    active.get(event + 'Dismissed')();
  };
}
globalThis.window = {
  Capacitor: { isNativePlatform: () => true, Plugins: { AdMob: mock } },
};
globalThis.performance = { now: () => now };
const { ads } = await import('../js/ads.js');
await ads.init();
assert.deepEqual(
  ids,
  new Set([
    AD_CONFIG.rewardedId,
    AD_CONFIG.rewardedInterstitialId,
    AD_CONFIG.interstitialId,
  ]),
);
assert.equal(await ads.maybeInterstitial(), false);
now = 60000;
assert.equal(await ads.maybeInterstitial(), true);
assert.equal(await ads.showRewarded(), false);
now = 110000;
earn = true;
assert.equal(await ads.showRewardedInterstitial(), true);
now = 154999;
assert.equal(await ads.maybeInterstitial(), false);
now++;
assert.equal(await ads.maybeInterstitial(), true);
assert.equal(active.size, 0);
assert.equal(shows, 4);
console.log('Mock AdMob consent, rewards and intervals OK');
