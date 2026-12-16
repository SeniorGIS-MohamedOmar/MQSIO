import { languages, type Language, type Signatory } from "./report";

// Display labels only. Never translate user-entered names, custom tasks or IDs.
export const taskKeys = ["inspection", "documentation", "monitoring", "assessment", "survey", "maintenance", "other"] as const;
export type TaskKey = (typeof taskKeys)[number];
const roles = ["prepared", "reviewed", "engineer", "consultant", "manager", "approved"] as const;
type Role = Signatory["role"];
type Labels = readonly [readonly [string,string,string,string,string,string,string], readonly [string,string,string,string,string,string]];
const catalog: Record<Language, Labels> = {
  ar: [["فحص","توثيق","متابعة","تقييم","رفع مساحي","صيانة","أخرى"],["إعداد","مراجعة","المهندس المسؤول","الاستشاري","مدير المشروع","اعتماد"]],
  en: [["Inspection","Documentation","Monitoring","Assessment","Survey","Maintenance","Other"],["Prepared By","Reviewed By","Responsible Engineer","Consultant","Project Manager","Approved By"]],
  fr: [["Inspection","Documentation","Suivi","Évaluation","Relevé topographique","Maintenance","Autre"],["Préparé par","Vérifié par","Ingénieur responsable","Consultant","Chef de projet","Approuvé par"]],
  es: [["Inspección","Documentación","Seguimiento","Evaluación","Levantamiento topográfico","Mantenimiento","Otro"],["Preparado por","Revisado por","Ingeniero responsable","Consultor","Director de proyecto","Aprobado por"]],
  de: [["Inspektion","Dokumentation","Überwachung","Bewertung","Vermessung","Wartung","Sonstiges"],["Erstellt von","Geprüft von","Verantwortlicher Ingenieur","Berater","Projektleiter","Genehmigt von"]],
  it: [["Ispezione","Documentazione","Monitoraggio","Valutazione","Rilievo topografico","Manutenzione","Altro"],["Preparato da","Revisionato da","Ingegnere responsabile","Consulente","Responsabile del progetto","Approvato da"]],
  pt: [["Inspeção","Documentação","Monitoramento","Avaliação","Levantamento topográfico","Manutenção","Outro"],["Preparado por","Revisado por","Engenheiro responsável","Consultor","Gerente de projeto","Aprovado por"]],
  ru: [["Инспекция","Документирование","Мониторинг","Оценка","Геодезическая съёмка","Техническое обслуживание","Другое"],["Подготовил","Проверил","Ответственный инженер","Консультант","Руководитель проекта","Утвердил"]],
  "zh-Hans": [["检查","记录","监测","评估","测量","维护","其他"],["编制人","审核人","责任工程师","顾问","项目经理","批准人"]],
  ja: [["点検","記録","監視","評価","測量","保守","その他"],["作成者","確認者","担当技術者","コンサルタント","プロジェクト責任者","承認者"]],
  tr: [["Denetim","Belgeleme","İzleme","Değerlendirme","Harita ölçümü","Bakım","Diğer"],["Hazırlayan","İnceleyen","Sorumlu mühendis","Danışman","Proje yöneticisi","Onaylayan"]],
  hi: [["निरीक्षण","दस्तावेज़ीकरण","निगरानी","मूल्यांकन","भूमि सर्वेक्षण","रखरखाव","अन्य"],["तैयारकर्ता","समीक्षक","उत्तरदायी अभियंता","परामर्शदाता","परियोजना प्रबंधक","अनुमोदनकर्ता"]],
  ur: [["معائنہ","دستاویز بندی","نگرانی","جائزہ","زمینی سروے","دیکھ بھال","دیگر"],["تیار کنندہ","جائزہ لینے والا","ذمہ دار انجینئر","مشیر","پروجیکٹ مینیجر","منظور کنندہ"]],
  id: [["Inspeksi","Dokumentasi","Pemantauan","Penilaian","Survei topografi","Pemeliharaan","Lainnya"],["Disusun oleh","Ditinjau oleh","Insinyur penanggung jawab","Konsultan","Manajer proyek","Disetujui oleh"]],
  sw: [["Ukaguzi","Uwekaji wa kumbukumbu","Ufuatiliaji","Tathmini","Upimaji wa ardhi","Matengenezo","Nyingine"],["Imeandaliwa na","Imepitiwa na","Mhandisi anayewajibika","Mshauri","Msimamizi wa mradi","Imeidhinishwa na"]],
};
export function safeReportLanguage(value: string): Language {
  return languages.find(l => l === value) ?? "en";
}
export function taskLabel(language: Language, key: TaskKey, custom?: string): string {
  const index = taskKeys.indexOf(key);
  if (index < 0) throw Error("Unknown task key");
  if (key === "other" && custom?.trim()) return custom;
  return catalog[language][0][index];
}
export function roleLabel(language: Language, role: Role): string {
  const index = roles.indexOf(role);
  if (index < 0) throw Error("Unknown signatory role");
  return catalog[language][1][index];
}
