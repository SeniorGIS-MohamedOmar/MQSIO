// Application-owned messages only. Never pass captured names, notes or identifiers through this catalog.
const messages: Record<string, string> = {
  "Stamped video is unavailable in this browser. Use stamped photos instead; no unstamped video will be saved.":
    "لا يدعم المتصفح الفيديو المختوم. استخدم الصور المختومة. لن يُحفظ فيديو دون ختم.",
  "Wait for a clear camera image before recording.":
    "انتظر وضوح صورة الكاميرا قبل التسجيل.",
  "No supported stamped-video format. Use stamped photos instead.":
    "لا توجد صيغة فيديو مختوم مدعومة. استخدم الصور المختومة.",
  "Video stamping requires Canvas. Use stamped photos instead.":
    "هذا المتصفح لا يدعم ختم الفيديو. استخدم الصور المختومة.",
  "Canvas video capture is not available. Use stamped photos instead.":
    "تسجيل الفيديو المختوم غير متاح في هذا المتصفح. استخدم الصور المختومة.",
  "Video recording failed.": "فشل تسجيل الفيديو.",
  "Video finalization timed out. No unstamped video was saved. Use stamped photos instead.":
    "انتهت مهلة إنهاء الفيديو. لم يُحفظ فيديو غير مختوم. استخدم الصور المختومة.",
  "No stamped video frames were produced. Use stamped photos instead.":
    "لم تتوفر إطارات مختومة. استخدم الصور المختومة.",
  "Recording stopped when the app left the foreground.":
    "توقف التسجيل لخروج التطبيق من المقدمة.",
  "Recording stopped after an orientation change. Start a new clip in the new orientation.":
    "توقف التسجيل لتغيّر الاتجاه. ابدأ مقطعًا جديدًا بالاتجاه الجديد.",
  "Recording stopped because the camera disconnected.":
    "توقف التسجيل لانقطاع اتصال الكاميرا.",
  "Recording reached the 64 MiB safety limit.":
    "بلغ التسجيل حد الأمان البالغ 64 ميبيبايت.",
  "Stamped-video encoding failed. No unstamped video was saved. Use stamped photos instead.":
    "تعذر ترميز الفيديو المختوم. لم يُحفظ فيديو غير مختوم. استخدم الصور المختومة.",
  "Camera orientation or resolution changed. Start a new stamped clip.":
    "تغيّر اتجاه الكاميرا أو دقتها. ابدأ مقطعًا مختومًا جديدًا.",
  "The camera stopped delivering frames.": "توقفت الكاميرا عن إرسال الإطارات.",
  "Video stamping failed.": "فشل ختم الفيديو.",
  "Recording reached the three-minute safety limit.":
    "بلغ التسجيل حد الأمان البالغ ثلاث دقائق.",
  "Video frames were interrupted.": "انقطع تدفق إطارات الفيديو.",
  "Recording cancelled.": "أُلغي التسجيل.",
  "The browser produced an unrecognized video container. Use stamped photos instead.":
    "صيغة الفيديو غير معروفة. استخدم الصور المختومة.",
  "The stamped clip has no decodable video track.":
    "لا يمكن فك ترميز مسار الفيديو المختوم.",
  "This browser could not decode its stamped video. Use stamped photos instead.":
    "تعذر تشغيل الفيديو المختوم في المتصفح. استخدم الصور المختومة.",
  "Stamped-video validation timed out. Use stamped photos instead.":
    "انتهت مهلة التحقق من الفيديو المختوم. استخدم الصور المختومة.",
  "Video stamp validation is unavailable. Use stamped photos instead.":
    "التحقق من ختم الفيديو غير متاح. استخدم الصور المختومة.",
  "This browser did not produce a reliable video stamp. Use stamped photos instead; no unstamped video was saved.":
    "تعذر التحقق من ختم الفيديو. لم يُحفظ أي فيديو بلا ختم. استخدم الصور المختومة.",
  "Location unavailable": "الموقع غير متاح",
  "Outside UTM coverage · WGS84 retained":
    "خارج نطاق UTM · تم الاحتفاظ بإحداثيات WGS84",
  "Waiting for GPS permission": "بانتظار إذن الوصول إلى الموقع",
  "Waiting for a current GPS fix…": "بانتظار إحداثيات حديثة…",
  "GPS requires a secure HTTPS connection.":
    "يتطلب تحديد الموقع اتصال HTTPS آمنًا.",
  "GPS is unavailable in this browser. You can still use the camera without coordinates.":
    "تحديد الموقع غير متاح في هذا المتصفح. يمكنك استخدام الكاميرا دون إحداثيات.",
  "The last GPS fix is over a minute old. Tap Retry GPS for current coordinates.":
    "مضت أكثر من دقيقة على آخر موقع. أعد المحاولة للحصول على الإحداثيات الحالية.",
  "Location access was denied for this website. Check Safari website permissions below, then tap Retry GPS.":
    "رُفض إذن الموقع. تحقق من أذونات Safari أدناه ثم أعد المحاولة.",
  "GPS timed out. Move to an open area and tap Retry GPS.":
    "انتهت مهلة تحديد الموقع. انتقل إلى مكان مفتوح وأعد المحاولة.",
  "Your device cannot determine a position right now. Check Location Services, move to an open area and tap Retry GPS.":
    "تعذر تحديد الموقع الآن. تحقق من خدمات الموقع وانتقل إلى مكان مفتوح وأعد المحاولة.",
  "Place names are unavailable.": "أسماء الأماكن غير متاحة.",
  "Place names unavailable.": "أسماء الأماكن غير متاحة.",
  "Place lookup timed out. Capture still works.":
    "انتهت مهلة البحث. لا يزال الالتقاط متاحًا.",
  "A more precise GPS fix is needed for place names.":
    "يلزم تحديد الموقع بدقة أكبر لمعرفة أسماء الأماكن.",
  "Offline: uncached place names are unavailable. Capture still works.":
    "دون اتصال. تتوفر الأسماء المحفوظة فقط ويمكنك مواصلة الالتقاط.",
  "Place lookup is rate limited and retries by itself within a minute. Capture still works.":
    "يُعاد البحث تلقائيًا خلال دقيقة. لا يزال الالتقاط متاحًا.",
  "The place-name provider is unavailable or rate limited. Capture still works.":
    "خدمة أسماء الأماكن غير متاحة حاليًا. يمكنك مواصلة الالتقاط.",
  "No place names were returned for this GPS fix.":
    "لا توجد أسماء لهذا الموقع.",
  "Local records could not be opened. Existing data has not been deleted. Allow browser storage and tap Retry Records.":
    "تعذر فتح السجلات المحلية. لم تُحذف بياناتك. اسمح بالتخزين ثم أعد تحميل السجلات.",
  "Local records are temporarily unavailable. Existing data has not been deleted.":
    "السجلات المحلية غير متاحة مؤقتًا. لم تُحذف البيانات.",
  "Project settings could not be saved. Existing saved settings have not been cleared.":
    "تعذر حفظ إعدادات المشروع. الإعدادات السابقة محفوظة.",
  "Camera requires HTTPS and a supported browser.":
    "تتطلب الكاميرا اتصال HTTPS ومتصفحًا مدعومًا.",
  "Camera access was denied. Allow the camera for this site or app in the browser or device settings, then try again.":
    "رُفض الوصول إلى الكاميرا. اسمح بالكاميرا لهذا الموقع أو التطبيق من إعدادات المتصفح أو الجهاز ثم أعد المحاولة.",
  "No suitable camera was found on this device.":
    "لم يُعثر على كاميرا مناسبة في هذا الجهاز.",
  "The camera could not start. Close other apps that use it, then try again.":
    "تعذر تشغيل الكاميرا. أغلق التطبيقات الأخرى التي تستخدمها ثم أعد المحاولة.",
  "The camera stopped. Enable the camera again to continue.":
    "توقفت الكاميرا. فعّل الكاميرا مجددًا للمتابعة.",
  "The camera image is not live. No photo was saved. Wait for a moving image or reopen the camera.":
    "صورة الكاميرا ليست مباشرة. لم تُحفظ أي صورة. انتظر عودة الصورة الحية أو أعد فتح الكاميرا.",
  "Device storage is full. This capture was not saved. Existing records are unchanged. Export your records, free some space and try again.":
    "مساحة التخزين ممتلئة. لم تُحفظ هذه اللقطة ولم تتغير السجلات السابقة. صدّر سجلاتك ووفّر مساحة ثم أعد المحاولة.",
  "Camera ready. Video records without audio.":
    "الكاميرا جاهزة. يُسجّل الفيديو دون صوت.",
  "Wait for the camera image to load.": "انتظر تحميل صورة الكاميرا.",
  "Canvas is unavailable": "الرسم على الصورة غير متاح",
  "Photo encoding failed": "تعذر ترميز الصورة",
  "Start the camera first.": "شغّل الكاميرا أولًا.",
  "Recording stamped video without audio. Keep MQSIO in the foreground.":
    "جارٍ تسجيل فيديو مختوم دون صوت. أبقِ MQSIO في المقدمة.",
  "No records for the selected day.": "لا توجد سجلات في اليوم المحدد.",
  "Wait for a current GPS fix before sharing.":
    "انتظر تحديد الموقع الحالي قبل المشاركة.",
  "Location copied. Paste it into WhatsApp.": "نُسخ الموقع. الصقه في واتساب.",
  "Permission denied": "رُفض الإذن",
  "Requested device not found": "الجهاز المطلوب غير متاح",
};
/** Browsers word camera errors differently; keep one actionable message for each cause. */
export function cameraFailure(error: unknown): unknown {
  switch ((error as { name?: string } | null)?.name) {
    case "NotAllowedError":
    case "SecurityError":
      return new Error(
        "Camera access was denied. Allow the camera for this site or app in the browser or device settings, then try again.",
      );
    case "NotFoundError":
    case "OverconstrainedError":
      return new Error("No suitable camera was found on this device.");
    case "NotReadableError":
    case "AbortError":
      return new Error(
        "The camera could not start. Close other apps that use it, then try again.",
      );
    default:
      return error;
  }
}
const general = "تعذر إتمام العملية. أعد المحاولة.";
/** Whether a stored message can follow a language change. */
export function translatable(message: string) {
  return (
    !/\p{Script=Arabic}/u.test(message) && localized(message, true) !== general
  );
}
export function localized(message: string, ar: boolean): string {
  if (!ar) return message;
  if (Object.hasOwn(messages, message)) return messages[message];
  if (message.endsWith(" The stamped clip was saved."))
    return (
      localized(message.slice(0, -" The stamped clip was saved.".length), ar) +
      " تم حفظ المقطع المختوم."
    );
  if (
    message.startsWith("Asset ID ") &&
    message.endsWith(
      "was already saved by another capture. Choose a new starting Asset ID and retry.",
    )
  )
    return "معرّف الأصل مستخدم في لقطة أخرى. اختر معرّفًا جديدًا وأعد المحاولة.";
  if (/\p{Script=Arabic}/u.test(message)) return message;
  // Browser errors arrive in another language.
  return general;
}
