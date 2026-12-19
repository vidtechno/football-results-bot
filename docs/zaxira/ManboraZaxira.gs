/**
 * Manbora — kunlik zaxira nusxa Google Drive'ga.
 *
 * Har kuni erta saharda (Toshkent vaqti 03:00) saytdan to'liq zaxira olinadi
 * va "Manbora zaxira" papkasiga OLDINGI KUN sanasi bilan saqlanadi:
 *   20-dekabr saharda -> manbora-zaxira-2026-12-19.json.gz
 * Har bir fayl 7 kun saqlanadi, keyin avtomatik o'chiriladi.
 *
 * O'rnatish: script.google.com -> Yangi loyiha -> shu kodni qo'ying ->
 * "setup" funksiyasini bir marta ishga tushiring va ruxsat bering.
 */

const BACKUP_URL = 'https://manbora.uz/api/cron/backup';
const SECRET = 'SHU_YERGA_MAXFIY_KALIT';
const FOLDER_NAME = 'Manbora zaxira';
const KEEP_DAYS = 7;
const TZ = 'Asia/Tashkent';

function setup() {
  getFolder_();
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'zaxiraOlish') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('zaxiraOlish').timeBased().everyDays(1).atHour(3).inTimezone(TZ).create();
  zaxiraOlish(); // birinchi nusxani darhol olish
}

function zaxiraOlish() {
  const folder = getFolder_();
  const yesterday = new Date(Date.now() - 24 * 3600 * 1000);
  const day = Utilities.formatDate(yesterday, TZ, 'yyyy-MM-dd');
  const name = 'manbora-zaxira-' + day + '.json.gz';

  let lastError = '';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = UrlFetchApp.fetch(BACKUP_URL, {
        method: 'post',
        headers: { Authorization: 'Bearer ' + SECRET },
        muteHttpExceptions: true,
      });
      const body = JSON.parse(res.getContentText());
      if (res.getResponseCode() !== 200 || !body.ok) throw new Error(body.error || ('HTTP ' + res.getResponseCode()));

      const file = UrlFetchApp.fetch(body.url, { muteHttpExceptions: true });
      if (file.getResponseCode() !== 200) throw new Error('Yuklab olishda xato: HTTP ' + file.getResponseCode());
      const blob = file.getBlob().setName(name).setContentType('application/gzip');
      if (blob.getBytes().length !== body.bytes) throw new Error('Fayl hajmi mos emas');

      // Shu nomdagi eski fayl bo'lsa (qayta ishga tushirilganda) almashtiramiz
      const same = folder.getFilesByName(name);
      while (same.hasNext()) same.next().setTrashed(true);
      folder.createFile(blob).setDescription(
        'Jadvallar: ' + body.tables + ', qatorlar: ' + body.rows + ', fayllar: ' + body.files + ', olingan: ' + body.createdAt
      );
      tozalash_(folder);
      return;
    } catch (e) {
      lastError = String(e && e.message ? e.message : e);
      Utilities.sleep(20000 * attempt);
    }
  }
  MailApp.sendEmail(
    Session.getEffectiveUser().getEmail(),
    'Manbora: zaxira olinmadi (' + day + ')',
    'Bugungi zaxira nusxa olinmadi. Xato: ' + lastError
  );
}

function tozalash_(folder) {
  const cutoff = Date.now() - KEEP_DAYS * 24 * 3600 * 1000 + 3600 * 1000; // 1 soat zaxira vaqt
  const files = folder.getFiles();
  while (files.hasNext()) {
    const f = files.next();
    if (f.getName().indexOf('manbora-zaxira-') === 0 && f.getDateCreated().getTime() < cutoff) f.setTrashed(true);
  }
}

function getFolder_() {
  const it = DriveApp.getFoldersByName(FOLDER_NAME);
  return it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER_NAME);
}
