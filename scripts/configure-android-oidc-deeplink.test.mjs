import test from "node:test";
import assert from "node:assert/strict";
import { configureAndroidManifest } from "./configure-android-oidc-deeplink.mjs";

const manifest=`<manifest xmlns:android="http://schemas.android.com/apk/res/android">
    <application>
        <activity android:name=".MainActivity" android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>`;

test("Android OIDC callback is restricted to the exact application route",()=>{
  const updated=configureAndroidManifest(manifest);
  assert.match(updated,/android:scheme="axivestra"/);
  assert.match(updated,/android:host="auth"/);
  assert.ok(updated.includes('android:path="/callback"'));
  assert.match(updated,/android.intent.category.BROWSABLE/);
});

test("Android OIDC manifest patch is idempotent",()=>{
  const once=configureAndroidManifest(manifest);
  const twice=configureAndroidManifest(once);
  assert.equal(twice,once);
  assert.equal((twice.match(/android:scheme="axivestra"/g)||[]).length,1);
});

test("Android OIDC manifest patch refuses an unknown generated activity",()=>{
  assert.throws(()=>configureAndroidManifest('<manifest><application></application></manifest>'),/MainActivity/);
});
