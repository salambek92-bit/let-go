// Patches the iOS project after `cap sync`: portrait-only, full-screen, hidden status bar,
// iPhone-only, no export-compliance prompt, app icon. Also strips any leftover AdMob / ATT /
// SKAdNetwork keys so the binary does not declare tracking.
import fs from 'node:fs';
const plistPath = 'ios/App/App/Info.plist';
let p = fs.readFileSync(plistPath, 'utf8');
const del = (key) => { p = p.replace(new RegExp(`\\s*<key>${key}</key>\\s*(<string>[^<]*</string>|<true/>|<false/>|<array>[\\s\\S]*?</array>)`), ''); };
for (const k of ['GADApplicationIdentifier', 'NSUserTrackingUsageDescription', 'SKAdNetworkItems', 'UISupportedInterfaceOrientations', 'UISupportedInterfaceOrientations~ipad', 'UIRequiresFullScreen', 'UIStatusBarHidden', 'UIViewControllerBasedStatusBarAppearance', 'ITSAppUsesNonExemptEncryption', 'UIRequiredDeviceCapabilities']) del(k);
const add = `
	<key>UISupportedInterfaceOrientations</key>
	<array><string>UIInterfaceOrientationPortrait</string></array>
	<key>UIRequiresFullScreen</key>
	<true/>
	<key>UIStatusBarHidden</key>
	<true/>
	<key>UIViewControllerBasedStatusBarAppearance</key>
	<false/>
	<key>UIRequiredDeviceCapabilities</key>
	<array><string>arm64</string></array>
	<key>ITSAppUsesNonExemptEncryption</key>
	<false/>
</dict>
</plist>`;
p = p.replace(/<\/dict>\s*<\/plist>\s*$/, add + '\n');
fs.writeFileSync(plistPath, p);

const pbx = 'ios/App/App.xcodeproj/project.pbxproj';
let x = fs.readFileSync(pbx, 'utf8').replace(/TARGETED_DEVICE_FAMILY = "1,2";/g, 'TARGETED_DEVICE_FAMILY = 1;');
fs.writeFileSync(pbx, x);
if (fs.existsSync('assets/icon-1024.png')) fs.copyFileSync('assets/icon-1024.png', 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');
for (const f of ['splash-2732x2732.png','splash-2732x2732-1.png','splash-2732x2732-2.png']) if (fs.existsSync('assets/splash-2732.png')) fs.copyFileSync('assets/splash-2732.png', 'ios/App/App/Assets.xcassets/Splash.imageset/' + f);
console.log('iOS config applied (no AdMob / no ATT).');
