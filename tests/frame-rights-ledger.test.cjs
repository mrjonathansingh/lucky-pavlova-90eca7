'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{ledger,assertCommercialReady,host,canonical}=require('../tools/frame-rights-ledger.cjs');
const policy=require('../tools/frame-rights-policy.json');
const data=rows=>({snapshot:policy.dataset.snapshot,sourceSHA256:policy.dataset.upstreamSha256,rows});
test('cross-reference to CC0 or CC BY-SA source is not proof of provenance',()=>{
 const result=ledger(data([{title:'Sample',aliases:['Alt'],sources:['https://www.wikidata.org/wiki/Q1','https://api.tvmaze.com/shows/1','https://anilist.co/anime/1'],episodes:12,score:7,ids:['ani:1']}]));
 assert.equal(result.summary.commerciallyVerifiedRecords,0);assert.equal(result.summary.pendingRecords,1);
 assert.equal(result.lines[0].commercialStatus,'pending');assert.equal(result.lines[0].fields.facts.origin,'unresolved');
 assert.equal(result.lines[0].providerPolicies.find(p=>p.host==='anilist.co').status,'restricted');
 assert.equal(result.lines[0].providerPolicies.find(p=>p.host==='wikidata.org').status,'conditional');
 assert.throws(()=>assertCommercialReady(result),/Commercial export blocked/);
});
test('unknown or malformed snapshot rejects; missing ledger cannot unlock publishing',()=>{
 assert.throws(()=>ledger({snapshot:'wrong',rows:[]}),/Unreviewed/);
 assert.throws(()=>assertCommercialReady(null),/Missing or incomplete/);
 assert.throws(()=>assertCommercialReady({summary:{recordCount:2},lines:[{}]}),/incomplete/);
});
test('stable hash and no false source counts for duplicate or deceptive URLs',()=>{
 const rows=[{title:'Sample',sources:['https://kitsu.app/anime/1','https://kitsu.app/anime/1','https://user@kitsu.app/anime/1','https://kitsu.app.evil.net/anime/1']}],a=ledger(data(rows)),b=ledger(data(rows));
 assert.equal(a.lines[0].recordHash,b.lines[0].recordHash);assert.equal(a.summary.sourceReferenceCounts['kitsu.app'],1);
 assert.equal(a.lines[0].providerPolicies.find(p=>p.host==='kitsu.app.evil.net').status,'unknown');
 assert.equal(host('https://user@kitsu.app/anime/1'),null);assert.equal(canonical({b:2,a:1}),canonical({a:1,b:2}));
});
