# MQSIO STANDARD 2.0.0 release candidate

31 December 2026. For review, not released.

**Fixed**
- A camera that stops or pauses can no longer save its frozen image as a new photo.
- Clear Arabic and English messages for camera problems, full storage and reports after an update.
- Good videos are no longer refused in Chrome on Android. Videos without the stamp are still refused.
- City and country: one question at the start, then the names stay on every photo, also after repeated Retry GPS. Held-back lookups run again by themselves.
- One language everywhere. Arabic mode shows Arabic only and English mode English only: screens, messages, dates and times, photo and video stamps, city and country names, and reports.
- The live camera picture fills its frame. The frame shows exactly what is saved.
- Report photos fill the whole photo cell in Word and Excel. Nothing is cropped or stretched.
- Photos and reports work on devices whose graphics surface cannot be read back. Video there still fails with a message.
- Captures after midnight appear in Records at once.

**Security**
- All reported dependency vulnerabilities cleared.
- Strict security headers for the hosted app. They take effect with the next approved deployment.
- The app asks the browser to keep records when storage runs low.

**New for review**
- Unsigned Windows and macOS installers, and an Android test app.
- User guide in both languages, and draft privacy policy, terms and store texts.
- Platform compatibility table and a field acceptance form.

**Removed**
- The two built-in third-party report logos. Users add their own logo files. Existing records, and reports already exported, do not change.

**Unchanged**
- MQSIO name, logo, colours, layout, report design, database and settings. Existing records need no migration.

**Known limits**
- Records in a report that spans several UTM zones do not show the zone on each row. The CSV does.
- Report times follow the device's current time zone. If it changed after capture, use the UTC time in the CSV.
- The stamp is part of the photo. Photos already taken keep the language they were stamped in.
- Names stay as typed, as do MQSIO, GIS FIELD TOOLS, GPS, UTM, WGS84 and file formats. CSV column names and fixed values stay in English so GIS imports keep working.
- The date picker, permission requests and OK/Cancel buttons belong to the device and use its language.
- The place-name provider answers in English when it has no Arabic name, so a small town can appear in English in Arabic mode.
- After a language change, city and country need one Internet lookup in the new language.
- Some small grey text is below the recommended contrast.
- Desktop location is not verified on real computers.
