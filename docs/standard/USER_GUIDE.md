# MQSIO STANDARD user guide

[العربية](#دليل-الاستخدام)

## Before going to site
1. Open MQSIO once with an Internet connection. Confirm the language. Wait a few seconds, then switch the connection off and reopen it to check that it starts offline.
2. Allow the camera. Location is optional, but without it records have no coordinates.
3. Fill in Project name, Stage name and Asset ID. The last number in the Asset ID goes up by one after every saved capture.
4. Choose the Field task. Inspection is the default. For "Other", type the task name.
5. For reports, fill in Prepared By and Job Title.

## Capture
- Wait for **GPS FIX** and check the accuracy figure. It is the estimate given by the device, not survey-grade accuracy.
- The app asks once whether to show city and country on photos. If you agree, your coordinates are sent to BigDataCloud to find the names. You can change this later under Location. A name can stay the same for up to 500 m after you cross a city boundary.
- Tap the round button. The project, time, coordinates and accuracy are stamped permanently on the photo or video.
- Video has no sound and stops after three minutes or about 64 MiB. Keep MQSIO in front while recording.
- A location older than one minute is never attached. If the camera stops, MQSIO will not save the frozen image. Enable the camera again.

## Records, reports and backup
- **Records** shows one day at a time. Choose the date at the top.
- **Export day** creates a ZIP with `records.csv` and the original media. The CSV has WGS84 and UTM columns and can be loaded into GIS software as delimited text (EPSG:4326, X = `longitude_wgs84`, Y = `latitude_wgs84`).
- **Export Report** creates Excel or Word with stamped photos. Videos are not included. Company, Consultant and Owner logos are each optional. The app has no built-in logos: choose a PNG or JPEG from your device.
- If one report covers more than one UTM zone, the zones are listed under the title but not on each row. Use the CSV, which has the zone for every record.
- **Export every day.** Records exist only on this device, in this browser or app. Clearing site data, removing the browser profile or losing the device deletes them. Records do not move between the browser and an installed desktop app.

## If something goes wrong
| Message or problem | What to do |
|---|---|
| Camera access was denied | Allow the camera for the site or app in the browser or device settings, then try again |
| GPS timed out or is over a minute old | Move to an open area and tap Retry GPS |
| Device storage is full | The last capture was not saved. Export, free some space and capture again |
| The report tool could not load | Connect to the Internet and reopen MQSIO |
| Local records could not be opened | Allow browser storage and tap Retry Records. Do not clear site data |
| Asset ID already saved | Enter a new starting Asset ID |

---

<div dir="rtl">

## دليل الاستخدام

### قبل الذهاب إلى الموقع
1. افتح MQSIO مرة واحدة مع اتصال بالإنترنت وأكّد اللغة. انتظر ثواني، ثم افصل الاتصال وأعد فتح التطبيق للتأكد من عمله دون إنترنت.
2. اسمح بالكاميرا. الموقع اختياري، لكن السجلات دونه لا تحمل إحداثيات.
3. أدخل اسم المشروع واسم المرحلة ومعرّف الأصل. يزيد آخر رقم في المعرّف واحدًا بعد كل لقطة محفوظة.
4. اختر المهمة الميدانية. الافتراضي «تفتيش». عند اختيار «أخرى» اكتب اسم المهمة.
5. للتقارير، أدخل اسم المُعد والمسمى الوظيفي.

### الالتقاط
- انتظر ظهور «تم تحديد الموقع» وراجع الدقة. هي تقدير الجهاز وليست دقة مساحية.
- اضغط الزر الدائري. يُختم المشروع والوقت والإحداثيات والدقة على الصورة أو الفيديو بشكل دائم.
- الفيديو دون صوت، ويتوقف بعد ثلاث دقائق أو نحو 64 ميبيبايت. أبقِ التطبيق في المقدمة.
- لا يُرفق موقع مضى عليه أكثر من دقيقة. إذا توقفت الكاميرا فلن تُحفظ الصورة المجمّدة. فعّل الكاميرا من جديد.

### السجلات والتقارير والنسخ الاحتياطي
- تعرض «السجلات» يومًا واحدًا. اختر التاريخ من الأعلى.
- «تصدير اليوم» ينشئ ملف ZIP يضم `records.csv` والوسائط الأصلية، ويمكن فتح CSV في برامج نظم المعلومات الجغرافية (EPSG:4326).
- «تصدير التقرير» ينشئ ملف Excel أو Word بالصور المختومة دون الفيديو. شعارات الشركة والاستشاري والمالك اختيارية ومستقلة. لا يضم التطبيق شعارات جاهزة: اختر ملف PNG أو JPEG من جهازك.
- إذا شمل التقرير أكثر من منطقة UTM فاستخدم CSV لمعرفة منطقة كل سجل.
- **صدّر بياناتك يوميًا.** السجلات محفوظة على هذا الجهاز فقط. مسح بيانات الموقع أو فقدان الجهاز يحذفها، ولا تنتقل بين المتصفح وتطبيق سطح المكتب.

### عند حدوث مشكلة
| المشكلة | الحل |
|---|---|
| رُفض الوصول إلى الكاميرا | اسمح بالكاميرا من إعدادات المتصفح أو الجهاز ثم أعد المحاولة |
| انتهت مهلة تحديد الموقع | انتقل إلى مكان مفتوح واضغط إعادة المحاولة |
| مساحة التخزين ممتلئة | لم تُحفظ اللقطة الأخيرة. صدّر سجلاتك ووفّر مساحة ثم التقط من جديد |
| تعذر تحميل أداة التقارير | اتصل بالإنترنت وأعد فتح التطبيق |
| تعذر فتح السجلات | اسمح بالتخزين واضغط إعادة تحميل السجلات. لا تمسح بيانات الموقع |

</div>
