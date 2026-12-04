import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const INTENT_FILTER = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="axivestra" android:host="auth" android:path="/callback" />
            </intent-filter>`;

export function configureAndroidManifest(manifest) {
  if (typeof manifest !== "string" || !manifest.includes("<manifest")) {
    throw new Error("A valid AndroidManifest.xml document is required.");
  }
  if (manifest.includes('android:scheme="axivestra"') &&
      manifest.includes('android:host="auth"') &&
      manifest.includes('android:path="/callback"')) {
    return manifest;
  }
  const activityStart = manifest.search(/<activity\\b[^>]*android:name="[^"]*MainActivity"[^>]*>/);
  if (activityStart < 0) {
    throw new Error("Could not find the generated Capacitor MainActivity in AndroidManifest.xml.");
  }
  const activityOpenEnd = manifest.indexOf(">", activityStart) + 1;
  const activityClose = manifest.indexOf("</activity>", activityOpenEnd);
  if (activityClose < 0) {
    throw new Error("The generated MainActivity element is not closed.");
  }
  return manifest.slice(0, activityClose) + INTENT_FILTER + "\\n        " + manifest.slice(activityClose);
}

async function main() {
  const manifestPath = resolve(process.cwd(), "android/app/src/main/AndroidManifest.xml");
  const original = await readFile(manifestPath, "utf8");
  const updated = configureAndroidManifest(original);
  if (updated !== original) await writeFile(manifestPath, updated, "utf8");
  process.stdout.write("AXIVESTRA native OIDC callback intent filter is configured.\\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    process.stderr.write((error instanceof Error ? error.message : String(error)) + "\\n");
    process.exitCode = 1;
  });
}
