import test from 'node:test';
import assert from 'node:assert/strict';
import {safeLanding} from '../src/client/visit-analytics.mjs';
const host = 'teammaker-seven.vercel.app', root = 'https://' + host + '/';
test('only exact initial canonical public root can count', () => {
  assert.ok(safeLanding(new URL(root), {}, '', host));
  for(const u of [root+'?secret=fixture',root+'#secret',root+'profile/test',root+'?a=b#c','http://'+host+'/', 'https://preview.vercel.app/', 'https://'+host+':8443/'])
    assert.equal(safeLanding(new URL(u), {}, '', host), false);
});
test('referrers and privacy signals fail closed', () => {
  assert.equal(safeLanding(new URL(root), {}, 'https://example.test/private?q=secret', host), false);
  for(const nav of [{globalPrivacyControl:true},{doNotTrack:'1'},{doNotTrack:'yes'},{msDoNotTrack:'1'}])
    assert.equal(safeLanding(new URL(root),nav,'',host),false);
  assert.equal(safeLanding(new URL(root),{},'',host,'1'),false);
});
