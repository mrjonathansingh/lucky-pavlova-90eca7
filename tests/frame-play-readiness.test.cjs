'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('Play Edition targets API 36 and preserves application identity and signing configuration',()=>{
 const app=read('android/app/build.gradle'),root=read('android/build.gradle');
 assert.match(app,/compileSdk 36/);assert.match(app,/targetSdk 36/);assert.match(app,/applicationId 'app\.frame\.anime'/);assert.match(app,/minSdk 24/);assert.match(app,/versionCode 149/);assert.match(root,/version '8\.9\.2'/);
 for(const key of ['FRAME_RELEASE_STORE_FILE','FRAME_RELEASE_STORE_PASSWORD','FRAME_RELEASE_KEY_ALIAS','FRAME_RELEASE_KEY_PASSWORD'])assert.ok(app.includes(key));
 assert.match(app,/gradle\.taskGraph\.whenReady/);assert.match(app,/'bundleRelease', 'assembleRelease'/);assert.match(app,/throw new GradleException\('Play Edition release blocked/);
});
test('Play Edition handles system bars, display cutouts and IME with modern Android',()=>{
 const java=read('android/app/src/main/java/app/frame/anime/MainActivity.java');assert.match(java,/SDK_INT >= 35/);assert.match(java,/WindowInsets\.Type\.systemBars\(\)/);assert.match(java,/WindowInsets\.Type\.displayCutout\(\)/);assert.match(java,/WindowInsets\.Type\.ime\(\)/);assert.match(java,/root\.requestApplyInsets\(\)/);
});
test('Play Edition documentation explicitly blocks release and does not assert rights or data clearance',()=>{
 assert.match(read('play-edition/RELEASE-CHECKLIST.md'),/\[ \] Obtain written AniList authorization/);
 assert.match(read('play-edition/PRIVACY-POLICY-DRAFT.md'),/DRAFT — not approved for publication/);
 assert.match(read('play-edition/DATA-SAFETY-DRAFT.md'),/not a verified network capture/);
 assert.match(read('play-edition/RIGHTS-AND-DATA-SOURCES.md'),/No source below is considered cleared/);
 assert.match(read('play-edition/ANILIST-PERMISSION-REQUEST.md'),/will not treat this request as permission/);
});
