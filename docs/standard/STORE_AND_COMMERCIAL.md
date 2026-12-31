# Store disclosures and commercial checklist

Checked against official pages on 31 December 2026. Recheck before submission. No store has reviewed or accepted MQSIO.

## Listing copy
**MQSIO: GIS Field Tools.** Capture stamped photos and silent video, organise field tasks, and export daily records or illustrated Word and Excel reports. Arabic and English. Works offline after the first start. Location is optional and depends on your device's accuracy. Export backups regularly.

**MQSIO: أدوات العمل الميداني.** وثّق العمل بصور ومقاطع فيديو مختومة دون صوت، ونظّم المهام، وصدّر السجلات اليومية وتقارير Word وExcel المصوّرة. بالعربية والإنجليزية، ويعمل دون اتصال بعد أول تشغيل. الموقع اختياري وتعتمد دقته على جهازك.

## Proposed data-safety answers
| Question | Answer for this version | Basis |
|---|---|---|
| Does the publisher collect data? | No records, account, analytics or ads | No server or SDK in the source |
| Is data shared with third parties? | Precise location to BigDataCloud, only after the user opts in | `src/places.ts` |
| Encrypted in transit? | Yes, HTTPS | Same file and the content security policy |
| Can users delete data? | Yes, per record on the device | Delete in Records |
| Tracking | None | No identifiers or advertising code |

The owner must confirm these with counsel. Google and Apple may treat the optional location request as collection, so declare it conservatively.

## Permission explanations
- Camera: "MQSIO uses the camera to capture stamped field photos and silent video. They stay on this device."
- Location while in use: "MQSIO attaches your current coordinates to field records. Location is optional."
- Not used: microphone, background location, contacts, broad file access.

## Official requirements that affect launch
| Platform | Requirement | State |
|---|---|---|
| Google Play | New apps and updates must [target Android 16, API 36](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en) | Android project targets API 36 |
| Google Play | Personal accounts created after 13 Nov 2023 need [12 testers opted in for 14 days](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en) before production | Owner, depends on account type |
| App Store | Uploads must be built with [Xcode 26 or later](https://developer.apple.com/support/upcoming-requirements/) | No native iOS project approved |
| App Store | [Guideline 4.2](https://developer.apple.com/app-store/review/guidelines/) asks for more than a repackaged website | Owner decision needed on an iOS route |
| Place names | The [free service rules](https://www.bigdatacloud.com/support/fair-use-policy-for-free-client-side-reverse-geocoding-api) require the current device location with permission. They do not state commercial terms | Get written confirmation from the provider |

## Owner checklist
- [ ] Written proof of ownership of the MQSIO name, logo and artwork, including the source of the AI-generated files
- [ ] Trademark search in the launch countries
- [ ] Written permission for the bundled NEOM Nature Reserve and Gulf Skyline logos, or approval to remove them
- [ ] Publisher legal name, support and privacy contacts, policy URL, governing law
- [ ] Permanent application IDs for Android, Windows and Apple. The current ones are review placeholders
- [ ] Developer accounts and signing keys, held by the owner
- [ ] Approval of the final web address
- [ ] Physical-device acceptance on Android, iPhone, Windows and macOS
- [ ] Legal approval of the privacy policy and terms
- [ ] Release approval for one exact commit and its checksums (G10)

## Advertising model
There is no advertising code, network, consent form or identifier in this version. Before adding any, the owner must approve a provider and placement, and the privacy policy, store answers and consent flow must change. Ads must never receive photos, project names or locations, cover capture controls, or be needed for core functions. The current content security policy blocks advertising networks, so adding one requires a visible reviewed change.
