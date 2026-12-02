# NIELIT Contact — Shareable Android APK Guide (Zero Features Cut)

Because AI Studio preview links require Google login, external URL-to-APK sites (like pwabuilder.com) cannot read the manifest.
To get a real `.apk` file that you can share via WhatsApp on 2, 3, or 50 phones (with 100% of all features intact):

## Method 1: Free Cloud APK via GitHub (No Android Studio Needed)
1. In the app, click **Connect & Export -> Updated Flutter Files -> Download Project ZIP** (`NIELIT_Contact_VSCode_Project.zip`).
2. Extract (Unzip) the folder on your computer/phone.
3. On **github.com**, create a new repository (e.g. `nielit-contact`) and upload all files from inside `nielit-contact-app/` (make sure `.github/workflows/build-apk.yml` is included — if hidden files were skipped on upload, click **Add file -> Create new file** on GitHub, name it `.github/workflows/build-apk.yml`, and paste the file content).
4. Open the **Actions** tab on GitHub -> click **Build NIELIT Contact Android APK** -> **Run workflow**.
5. After ~3 minutes, download **`NIELIT-Contact-APK`** from Artifacts, extract `app-debug.apk`, and share it on WhatsApp to install on any Android phone!

## Method 2: Fixing Copilot / Local VS Code "App not installed"
If Copilot builds an APK and your phone says **App not installed**:
1. Uninstall any old test version of the app from the phone first.
2. Tell Copilot:
   `Build a universal debug APK (flutter build apk --debug or ./gradlew assembleDebug) WITHOUT --split-per-abi, and set android:exported="true" in AndroidManifest.xml.`
3. Send the resulting `app-debug.apk` to any phone — it will install cleanly.
