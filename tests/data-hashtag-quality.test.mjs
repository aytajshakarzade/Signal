import test from 'node:test';
import assert from 'node:assert/strict';
import { hashtagsOf, computeContentAnalytics } from '../src/v3/analytics.mjs';

test('imported hashtag lists ignore malformed entries and normalize whitespace', () => {
  const item = {
    platform: 'Instagram',
    details: {
      caption: 'Discover #DataScience and #Azərbaycan',
      hashtags: ['  #DataScience  ', ' #AZƏRBAYCAN ', null, false, 101, {}, '  ', '#x']
    }
  };
  assert.deepEqual(hashtagsOf(item), ['datascience', 'azərbaycan']);
});

test('normalized imported tags count each post only once per hashtag', () => {
  const result = computeContentAnalytics([
    { platform: 'Instagram', views: 100, likes: 10, details: { caption: '#Data', hashtags: [' #DATA ', '#data'] } },
    { platform: 'Instagram', views: 200, likes: 20, details: { caption: '#data' } }
  ]).byPlatform.Instagram;
  const tag = result.hashtags.find(entry => entry.key === 'data');
  assert.equal(tag?.count, 2);
  assert.equal(result.hashtags.filter(entry => entry.key === 'data').length, 1);
});
