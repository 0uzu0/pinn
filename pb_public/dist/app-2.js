/* js/export.js */




const PINN_EXPORT_TEXTS = {
de: { btn: '\ud83d\udce6 {F} exportieren', short: '\ud83d\udce6 Export', text: 'Alle Daten {Fd} als ZIP-Datei \u2013 mit Dokumenten, Belegen und Bildern. Zum Beispiel f\u00fcr den Umzug auf ein anderes NAS oder als eigene Sicherung.', loadError: 'Der Export konnte nicht geladen werden (pb_public/dataexport.js fehlt?).', F: 'Familie', FW: 'WG', Fd: 'der Familie', FWd: 'der WG' },
en: { btn: '📦 Export {F}', short: '📦 Export', text: 'All data {Fd} as a ZIP file – including documents, receipts and pictures. For example to move to another NAS or as your own backup.', loadError: 'The export could not be loaded (pb_public/dataexport.js missing?).', F: 'family', FW: 'flatshare', Fd: 'of your family', FWd: 'of your flatshare' },
fr: { btn: '📦 Exporter la {F}', short: '📦 Export', text: 'Toutes les données {Fd} dans un fichier ZIP – avec documents, justificatifs et images. Par exemple pour déménager sur un autre NAS ou comme sauvegarde personnelle.', loadError: 'L\'export n\'a pas pu être chargé (pb_public/dataexport.js manquant ?).', F: 'famille', FW: 'colocation', Fd: 'de la famille', FWd: 'de la colocation' },
es: { btn: '📦 Exportar {F}', short: '📦 Exportar', text: 'Todos los datos {Fd} en un archivo ZIP – con documentos, recibos e imágenes. Por ejemplo para mudarse a otro NAS o como copia de seguridad propia.', loadError: 'No se pudo cargar la exportación (¿falta pb_public/dataexport.js?).', F: 'familia', FW: 'piso compartido', Fd: 'de la familia', FWd: 'del piso compartido' },
it: { btn: '📦 Esporta {F}', short: '📦 Esporta', text: 'Tutti i dati {Fd} in un file ZIP, con documenti, ricevute e immagini. Ad esempio per passare a un altro NAS o come backup personale.', loadError: 'Impossibile caricare l’esportazione (manca pb_public/dataexport.js?).', F: 'famiglia', FW: 'casa condivisa', Fd: 'della famiglia', FWd: 'della casa condivisa' },
pt: { btn: '📦 Exportar {F}', short: '📦 Exportar', text: 'Todos os dados {Fd} em um arquivo ZIP – com documentos, comprovantes e imagens. Por exemplo, para mudar para outro NAS ou como backup próprio.', loadError: 'Não foi possível carregar a exportação (falta pb_public/dataexport.js?).', F: 'família', FW: 'casa compartilhada', Fd: 'da família', FWd: 'da casa compartilhada' },
zh: { btn: '📦 导出{F}', short: '📦 导出', text: '将{Fd}的全部数据导出为一个 ZIP 文件——包含文档、凭证和图片。例如用于迁移到另一台 NAS，或作为你自己的备份。', loadError: '无法加载导出功能（缺少 pb_public/dataexport.js？）。', F: '家庭', FW: '合租', Fd: '你的家庭', FWd: '你的合租' },
ja: { btn: '📦 {F}をエクスポート', short: '📦 エクスポート', text: '{Fd}のすべてのデータを1つの ZIP ファイルに。書類、領収書、画像も含みます。別の NAS への引っ越しや、自分用のバックアップなどに。', loadError: 'エクスポートを読み込めませんでした（pb_public/dataexport.js がありませんか？）。', F: '家族', FW: 'ルームシェア', Fd: '家族', FWd: 'ルームシェア' },
ko: { btn: '📦 {F} 내보내기', short: '📦 내보내기', text: '{Fd}의 모든 데이터를 ZIP 파일 하나로 – 문서, 영수증, 사진까지 포함해요. 다른 NAS로 옮기거나 개인 백업용으로 쓸 수 있어요.', loadError: '내보내기를 불러올 수 없어요(pb_public/dataexport.js가 없나요?).', F: '가족', FW: '셰어하우스', Fd: '가족', FWd: '셰어하우스' },

ru: { btn: '📦 Экспортировать {F}', short: '📦 Экспорт', text: 'Все данные {Fd} одним ZIP-файлом – вместе с документами, чеками и изображениями. Например, для переезда на другой NAS или как собственная резервная копия.', loadError: 'Не удалось загрузить экспорт (нет pb_public/dataexport.js?).', F: 'семью', FW: 'квартиру', Fd: 'вашей семьи', FWd: 'вашей квартиры' },

nl: { btn: '📦 {F} exporteren', short: '📦 Export', text: 'Alle gegevens {Fd} als ZIP-bestand – inclusief documenten, bonnetjes en afbeeldingen. Bijvoorbeeld voor de verhuizing naar een andere NAS of als eigen back-up.', loadError: 'De export kon niet worden geladen (ontbreekt pb_public/dataexport.js?).', F: 'gezin', FW: 'woongroep', Fd: 'van je gezin', FWd: 'van je woongroep' },

tr: { btn: '\ud83d\udce6 D\u0131\u015fa aktar: {F}', short: '\ud83d\udce6 D\u0131\u015fa aktar', text: 'ZIP dosyas\u0131 olarak {Fd} t\u00fcm verileri \u2013 belgeler, fi\u015fler ve resimler dahil. \u00d6rne\u011fin ba\u015fka bir NAS\'a ta\u015f\u0131nmak veya kendi yede\u011fin i\u00e7in.', loadError: 'D\u0131\u015fa aktar\u0131m y\u00fcklenemedi (pb_public/dataexport.js eksik mi?).', F: 'aile', FW: 'ortak ev', Fd: 'ailenin', FWd: 'ortak evin' },

pl: { btn: '📦 Eksport: {F}', short: '📦 Eksport', text: 'Wszystkie dane {Fd} jako plik ZIP – razem z dokumentami, paragonami i obrazami. Na przykład do przeniesienia na inny NAS albo jako własna kopia zapasowa.', loadError: 'Nie udało się wczytać eksportu (brakuje pb_public/dataexport.js?).', F: 'rodzina', FW: 'wspólne mieszkanie', Fd: 'rodziny', FWd: 'wspólnego mieszkania' },

uk: { btn: '📦 Експорт: {F}', short: '📦 Експорт', text: 'Усі дані {Fd} як файл ZIP – разом із документами, чеками та зображеннями. Наприклад, щоб перенести на інший NAS або як власну резервну копію.', loadError: 'Не вдалося завантажити експорт (бракує pb_public/dataexport.js?).', F: 'сім’я', FW: 'спільна квартира', Fd: 'сім’ї', FWd: 'спільної квартири' },
cs: { btn: '📦 Export: {F}', short: '📦 Export', text: 'Všechna data {Fd} jako soubor ZIP – včetně dokumentů, účtenek a obrázků. Například pro přechod na jiný NAS nebo jako vlastní záloha.', loadError: 'Export se nepodařilo načíst (chybí pb_public/dataexport.js?).', F: 'rodina', FW: 'společná domácnost', Fd: 'rodiny', FWd: 'společné domácnosti' },

sv: { btn: '\ud83d\udce6 Export: {F}', short: '\ud83d\udce6 Export', text: 'Alla data f\u00f6r {Fd} som en ZIP-fil \u2013 inklusive dokument, kvitton och bilder. Till exempel f\u00f6r att flytta till en annan NAS eller som egen s\u00e4kerhetskopia.', loadError: 'Exporten kunde inte laddas (pb_public/dataexport.js saknas?).', F: 'familj', FW: 'hush\u00e5ll', Fd: 'familjen', FWd: 'hush\u00e5llet' },

da: { btn: '📦 Eksport: {F}', short: '📦 Eksport', text: 'Alle data for {Fd} som en ZIP-fil – inklusive dokumenter, kvitteringer og billeder. For eksempel til flytning til en anden NAS eller som egen sikkerhedskopi.', loadError: 'Eksporten kunne ikke indlæses (mangler pb_public/dataexport.js?).', F: 'familie', FW: 'husstand', Fd: 'familien', FWd: 'husstanden' },

nb: { btn: '📦 Eksporter: {F}', short: '📦 Eksporter', text: 'Alle data for {Fd} som en ZIP-fil – inkludert dokumenter, kvitteringer og bilder. For eksempel for flytting til en annen NAS eller som egen sikkerhetskopi.', loadError: 'Eksporten kunne ikke lastes (mangler pb_public/dataexport.js?).', F: 'familie', FW: 'husstand', Fd: 'familien', FWd: 'husstanden' },

fi: { btn: '\ud83d\udce6 Vie: {F}', short: '\ud83d\udce6 Vie', text: 'Kaikki {Fd} tiedot ZIP-tiedostona \u2013 my\u00f6s asiakirjat, kuitit ja kuvat. Esimerkiksi siirtoa varten toiselle NAS-laitteelle tai omana varmuuskopiona.', loadError: 'Vienti\u00e4 ei voitu ladata (puuttuuko pb_public/dataexport.js?).', F: 'perhe', FW: 'kotitalous', Fd: 'perheesi', FWd: 'kotitaloutesi' },

hu: { btn: '\ud83d\udce6 {F} export\u00e1l\u00e1sa', short: '\ud83d\udce6 Export\u00e1l\u00e1s', text: 'A(z) {Fd} \u00f6sszes adata ZIP-f\u00e1jlk\u00e9nt \u2013 a dokumentumokat, blokkokat \u00e9s k\u00e9peket is bele\u00e9rtve. P\u00e9ld\u00e1ul m\u00e1sik NAS-ra k\u00f6lt\u00f6z\u00e9shez vagy saj\u00e1t biztons\u00e1gi ment\u00e9sk\u00e9nt.', loadError: 'Az exportot nem siker\u00fclt bet\u00f6lteni (hi\u00e1nyzik a pb_public/dataexport.js?).', F: 'csal\u00e1d', FW: 'h\u00e1ztart\u00e1s', Fd: 'csal\u00e1dod', FWd: 'h\u00e1ztart\u00e1sod' },
};
function pinnExportText(key) {
const l = (window.PINN_I18N && window.PINN_I18N.current) || 'en';
const d = PINN_EXPORT_TEXTS[l] || PINN_EXPORT_TEXTS.en;
const wg = typeof householdType !== 'undefined' && householdType === 'shared_flat';
return String(d[key] || PINN_EXPORT_TEXTS.en[key] || key)
.replace(/\{Fd\}/g, wg ? d.FWd : d.Fd).replace(/\{F\}/g, wg ? d.FW : d.F);
}
let pinnExportLoading = null;
function loadPinnExportScript() {
if (window.PinnExport) return Promise.resolve(window.PinnExport);
if (pinnExportLoading) return pinnExportLoading;
pinnExportLoading = new Promise((resolve, reject) => {
const s = document.createElement('script');
s.src = 'dataexport.js?v=' + APP_VERSION;
s.onload = () => (window.PinnExport ? resolve(window.PinnExport) : reject(new Error('PinnExport missing')));
s.onerror = () => { pinnExportLoading = null; s.remove(); reject(new Error('dataexport.js missing')); };
document.head.appendChild(s);
});
return pinnExportLoading;
}
async function openPinnExport(familyId) {
try {
const px = await loadPinnExportScript();
px.open({ apiFetch, family: familyId || '', wg: typeof householdType !== 'undefined' && householdType === 'shared_flat' });
} catch (e) {
alert(pinnExportText('loadError'));
}
}

function exportRefreshSub() {
const sub = document.getElementById('dataExportSub');
if (!sub) return;
const show = (isCurrentUserAdmin() || isCurrentUserMainAdmin()) && !isCurrentUserGuest()
&& !(typeof childLockActive === 'function' && childLockActive());
sub.classList.toggle('hidden', !show);
if (!show) return;
document.getElementById('dataExportText').textContent = pinnExportText('text');
const b = document.getElementById('dataExportBtn');
b.textContent = pinnExportText('btn');
b.onclick = () => openPinnExport('');
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('export');

;
/* js/mainadmin.js */




async function refreshMainAdminSetupBanner(autoOpen) {
const banner = document.getElementById('mainAdminSetupBanner');
if (!banner) return;
let st = null;
try {
const res = await apiFetch('/api/pinn/setup', { cache: 'no-store' });
if (res.ok) st = await res.json();
} catch (e) { st = null; }
if (!st) { banner.classList.add('hidden'); return; } 
const open = !st.finished;
const restart = !open && !!st.restartNeeded;
banner.classList.toggle('hidden', !open && !restart);
document.getElementById('mainAdminSetupBannerText').textContent = pinnSetupText(!open ? 'restart' : location.protocol === 'https:' ? 'openHttps' : 'open');
const b = document.getElementById('mainAdminSetupBannerBtn');
b.disabled = false;
b.textContent = pinnSetupText(open ? 'resume' : 'restartBtn');
b.onclick = open ? () => openPinnSetup() : async () => {
b.disabled = true;
b.textContent = pinnSetupText('restarting');
try {
await postJson('/api/pinn/setup/restart', {});
const start = Date.now();
await new Promise(r => setTimeout(r, 5000));
while (Date.now() - start < 90000) {
try { const h = await fetch('/api/health', { cache: 'no-store' }); if (h.ok) break; } catch (e) {   }
await new Promise(r => setTimeout(r, 1500));
}
location.reload();
} catch (e) {
alert(e.message);
b.disabled = false;
b.textContent = pinnSetupText('restartBtn');
}
};
let later = false;
try { later = sessionStorage.getItem('pinn.setup.later') === '1'; } catch (e) { later = false; }
if (autoOpen && open && !later) openPinnSetup();
}
function showMainAdminScreen() {
const u = currentUser();
document.getElementById('mainAdminName').textContent = u ? tk('mainAdmin.signedInAs', { name: u.username }) : '';
document.getElementById('mainAdminScreen').classList.remove('hidden');
document.getElementById('mainAdminLogoutBtn').onclick = logout;
const setupBtn = document.getElementById('mainAdminSetupBtn');
setupBtn.textContent = pinnSetupText('btn');
setupBtn.onclick = () => openPinnSetup();
refreshMainAdminSetupBanner(true);
document.getElementById('mainAdminDevicesBtn').onclick = () => { const me = currentUser(); if (me) openDevModal(me.id, me.username); };
document.getElementById('mainAdminErrLogBtn').onclick = () => openErrLog();
errLogRefreshSummary();
document.getElementById('mainAdminPasswordBtn').onclick = async () => {
const oldPw = prompt(tk('mainAdmin.promptCurrentPassword'));
if (!oldPw) return;
const newPw = prompt(tk('mainAdmin.promptNewPassword'));
if (!newPw) return;
if (prompt(tk('mainAdmin.promptRepeatPassword')) !== newPw) { alert(tk('login.passwordsMismatch')); return; }
try { await changeOwnPassword(oldPw, newPw); alert(tk('mainAdmin.passwordChanged')); } catch (e) { alert(e.message); }
};
let maLivingType = 'family';
const maLivingTypeRender = () => document.querySelectorAll('.ma-housing-btn').forEach(b => {
const on = b.dataset.maHousing === maLivingType;
b.classList.toggle('active', on);
b.setAttribute('aria-pressed', on ? 'true' : 'false');
});
document.querySelectorAll('.ma-housing-btn').forEach(b => {
b.onclick = () => { maLivingType = b.dataset.maHousing === 'shared_flat' ? 'shared_flat' : 'family'; maLivingTypeRender(); };
});
maLivingTypeRender();
document.getElementById('mainAdminCreateForm').onsubmit = async (ev) => {
ev.preventDefault();
const name = document.getElementById('mainAdminNewFamily').value.trim();
const adminName = document.getElementById('mainAdminNewAdmin').value.trim();
const adminPassword = document.getElementById('mainAdminNewPassword').value;
if (!name || !adminName || !adminPassword) { mainAdminStatus('mainAdminCreateStatus', tk('mainAdmin.fillAllFields'), false); return; }
const btn = document.getElementById('mainAdminCreateBtn');
btn.disabled = true;
try {
await postJson('/api/pinn/families/create', { name, adminName, adminPassword, housing: maLivingType });
['mainAdminNewFamily', 'mainAdminNewAdmin', 'mainAdminNewPassword'].forEach(id => { document.getElementById(id).value = ''; });
try { document.activeElement && document.activeElement.blur(); } catch (e) {   }
mainAdminStatus('mainAdminCreateStatus', maLivingType === 'shared_flat'
? tk('mainAdmin.flatshareCreated', { name, admin: adminName })
: tk('mainAdmin.familyCreated', { name, admin: adminName }), true);
maLivingType = 'family';
maLivingTypeRender();
loadMainAdminFamilies();
} catch (e) {
mainAdminStatus('mainAdminCreateStatus', e.message, false);
} finally {
btn.disabled = false;
}
};
loadMainAdminFamilies();
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('mainadmin');

;
/* js/login.js */


async function changeOwnPassword(oldPassword, newPassword) {
const res = await apiFetch('/api/pinn/password', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ oldPassword, newPassword }),
});
const body = await res.json().catch(() => ({}));
if (!res.ok || !body.token) throw new Error(body.error || body.message || tk('login.passwordChangeFailed'));
pb.authStore.save(body.token, body.record); 
}
function showForcePasswordScreen() {
return new Promise(resolve => {
const screen = document.getElementById('forcePasswordScreen');
const oldWrap = document.getElementById('forcePasswordOldWrap');
const err = document.getElementById('forcePasswordError');
oldWrap.classList.toggle('hidden', !!lastLoginPassword);
screen.classList.remove('hidden');
document.getElementById('forcePasswordForm').onsubmit = async (ev) => {
ev.preventDefault();
const oldPw = lastLoginPassword || document.getElementById('forcePasswordOld').value;
const newPw = document.getElementById('forcePasswordNew').value;
const repeat = document.getElementById('forcePasswordRepeat').value;
err.classList.add('hidden');
if (newPw.length < 8) { err.textContent = tk('login.minLength'); err.classList.remove('hidden'); return; }
if (newPw !== repeat) { err.textContent = tk('login.passwordsMismatch'); err.classList.remove('hidden'); return; }
try {
await changeOwnPassword(oldPw, newPw);
lastLoginPassword = null;
screen.classList.add('hidden');
resolve();
} catch (e) {
err.textContent = e.message;
err.classList.remove('hidden');
if (e.message === tk('srv.currentPasswordWrong') || /aktuelle Passwort/.test(e.message)) {   lastLoginPassword = null; oldWrap.classList.remove('hidden'); }
}
};
});
}

async function ensureAuthenticated() {

const invite = inviteKeyFromUrl();
if (invite && !readDashboardConfig()) {
if (await showInviteScreen(invite)) return;
} else if (invite) inviteClearUrl();


const dash = readDashboardConfig();
if (dash) {

if (ssGet(SS_DASH_ACTIVE) !== '1' && ssGet(SS_DASH_FOREIGN) !== '1') pb.authStore.clear();
if (pb.authStore.isValid) {
try {
await pb.collection(PINN_USERS).authRefresh();
} catch (e) {
if (!(e && e.status === 0)) pb.authStore.clear(); 
}
}
if (pb.authStore.isValid) return;
ssSet(SS_DASH_ACTIVE, null);
ssSet(SS_DASH_FOREIGN, null);
ssSet(SS_DASH_KID, null);
const result = await showDashboardScreen(dash);
if (result === 'ok') return; 
if (result === 'password') {
await showLoginScreen();
const u0 = currentUser();
if (isOtherFamilyThanDashboard(u0)) {

ssSet(SS_DASH_FOREIGN, '1');
} else {
ssSet(SS_DASH_ACTIVE, '1'); 
}
if (u0 && u0.mustChangePassword) await showForcePasswordScreen();
return;
}

}
applySessionOnlyRule();
if (pb.authStore.isValid) {
try {
await pb.collection(PINN_USERS).authRefresh(); 
} catch (e) {
if (e && e.status === 0) {

} else {
pb.authStore.clear();
}
}
}
if (!pb.authStore.isValid) await showLoginScreen();
try { sessionStorage.setItem(SS_SESSION_ALIVE, '1'); } catch (e) {   }
const u = currentUser();
if (u && u.mustChangePassword) await showForcePasswordScreen();
}
async function logout() {

if (isDashboardSession()) { returnToDashboard(); return; }
try { undoCommit(); await flushOutbox(); await finFlushQueue(); } catch (e) {   } 
let hasPending = false;
try { hasPending = !!localStorage.getItem('pinn.pendingSync') || !!localStorage.getItem('pinn.outbox') || !!localStorage.getItem(LS_AREAS_PENDING_KEY); } catch (e) {   }
if (hasPending && !confirm(tk('app.logoutUnsynced'))) return;
clearAppBadgeNow(); 
try { resumeForget(); } catch (e) {   } 

try { await Promise.race([disablePushOnThisDevice(), new Promise(r => setTimeout(r, 3000))]); } catch (e) {   }

remoteLogoutDone = true;
authExpiredHandled = true;
try {
await Promise.race([
apiFetch('/api/pinn/sessions/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: 'current' }) }),
new Promise(r => setTimeout(r, 3000)),
]);
} catch (e) {   }
pb.authStore.clear();
try {
['pinn.cache', 'pinn.pendingSync', 'pinn.outbox', 'pinn.taskCache', 'pinn.icsCache', 'pinn.profileCache', LS_AREAS_KEY, LS_AREAS_PENDING_KEY, LS_SESSION_ONLY].forEach(k => localStorage.removeItem(k));
sessionStorage.removeItem(SS_SESSION_ALIVE);
sessionStorage.removeItem(SS_DASH_FOREIGN);
} catch (e) {   }
try { if (window.caches) { await caches.delete('pinn-data'); await caches.delete('pinn-daten'); } } catch (e) {   }
location.reload();
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('login');

;
/* js/account.js */


let accountProfiles = []; 
let profileManageId = null; 

function renderAccountAvatar() {
const el = document.getElementById('accountAvatar');
if (!el) return;
const u = currentUser();
const m = (typeof currentMember === 'function') ? currentMember() : null;
if (m) {
el.innerHTML = memberAvatarInnerHTML(m);
el.style.background = (m.photo || m.avatar) ? 'color-mix(in srgb, var(--c-pine) 12%, transparent)' : '';
return;
}
el.style.background = '';
el.textContent = u && u.username ? u.username.trim().charAt(0).toUpperCase() : '?';
}
async function renderAccountSettings() {
const u = currentUser();
const guest = isCurrentUserGuest();
document.getElementById('accountName').textContent = u ? u.username : '';
document.getElementById('accountRole').textContent = u ? '(' + roleLabel(u.role) + ')' : '';
document.getElementById('openChangePasswordBtn').classList.toggle('hidden', guest);
document.getElementById('accountGuestHint').classList.toggle('hidden', !guest);
renderAccountAvatar();

const noPush = guest || isDashboardDevice();
document.getElementById('pushSection').classList.toggle('hidden', noPush);


if (!noPush) renderPushSettings();
const safe = (fn) => { try { fn(); } catch (e) { console.error(e); } };
safe(renderDashDeviceSection);
safe(renderDashPinSection);
safe(renderDevicesSection);
if (typeof renderLockCard === 'function') safe(renderLockCard); 
const pinsLoaded = guest ? Promise.resolve(dashPinInfo) : loadDashboardPins().then(info => {
renderDashPinSection();
if (typeof renderLockCard === 'function') safe(renderLockCard); 
return info;
});
const famEl = document.getElementById('accountFamily');
if (famEl && u && u.family) {
pb.collection('families').getOne(u.family).then(f => { famEl.textContent = tk('account.familyName', { name: f.name }); }).catch(() => {   });
}
const adminSection = document.getElementById('profileAdminSection');
adminSection.classList.toggle('hidden', !isCurrentUserAdmin());
const loaded = await loadFamilyProfiles();
renderAccountAvatar();
renderSettingsMemberList();
if (!isCurrentUserAdmin()) return;
const list = document.getElementById('profileList');
if (!loaded) {
list.innerHTML = `<p class="text-xs text-red-500">${escapeHtml(tk('account.profiles.loadFailed'))}</p>`;
return;
}
accountProfiles = familyProfiles;
const pins = await pinsLoaded;
list.innerHTML = accountProfiles.map(x => {
const linkedMember = x.member ? memberById(x.member) : null;
const memberText = x.role === 'guest'
? ' · ' + escapeHtml(tk('account.profiles.dashboardOnly'))
: (linkedMember ? ' · ' + escapeHtml(linkedMember.name) : ` · <span class="text-mustard">${escapeHtml(tk('account.profiles.noMember'))}</span>`);
const pinText = pins.profile && pins.profile[x.id] ? ' · 🔒 PIN' : '';
return `
      <div class="flex items-center gap-2 px-3 py-2 rounded-lg border border-ink/10 bg-white">
        <div class="flex-1 min-w-0">
          <p class="text-sm truncate">${escapeHtml(x.username)}${x.id === u.id ? ` <span class="text-xs text-ink/40">${escapeHtml(tk('account.profiles.you'))}</span>` : ''}${x.mustChangePassword ? ` <span class="text-xs text-mustard">${escapeHtml(tk('account.profiles.passwordPending'))}</span>` : ''}</p>
          <p class="text-xs text-ink/40">${escapeHtml(roleLabel(x.role))}${memberText}${pinText}<span class="pdev-info" data-id="${x.id}"></span></p>
        </div>
        <button type="button" class="profile-manage-btn px-2 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition" data-id="${x.id}">${escapeHtml(tk('account.profiles.manage'))}</button>
      </div>`;
}).join('');
list.querySelectorAll('.profile-manage-btn').forEach(b => b.addEventListener('click', () => openProfileManageModal(b.dataset.id)));
renderProfileDeviceInfo();
renderGuestMenuSettings();
renderDashCountSetting();
renderDashBgSettings();
renderDashDeviceList();
}
 
function openChangePasswordModal() {
['accountOldPassword', 'accountNewPassword', 'accountRepeatPassword'].forEach(id => { document.getElementById(id).value = ''; });
document.getElementById('accountStatus').textContent = '';
document.getElementById('changePasswordModal').classList.remove('hidden');
armModalSnapshot('changePasswordModal');
}
function closeChangePasswordModal() { document.getElementById('changePasswordModal').classList.add('hidden'); }
document.getElementById('openChangePasswordBtn').addEventListener('click', openChangePasswordModal);
document.getElementById('cancelChangePassword').addEventListener('click', () => attemptCloseModal('changePasswordModal', closeChangePasswordModal));
wireModalOutsideClick('changePasswordModal', closeChangePasswordModal);
document.getElementById('accountChangePasswordBtn').addEventListener('click', async () => {
const oldPw = document.getElementById('accountOldPassword').value;
const newPw = document.getElementById('accountNewPassword').value;
const repeat = document.getElementById('accountRepeatPassword').value;
const status = document.getElementById('accountStatus');
if (newPw.length < 8) { status.textContent = tk('account.password.tooShort'); return; }
if (newPw !== repeat) { status.textContent = tk('account.password.mismatch'); return; }
try {
await changeOwnPassword(oldPw, newPw);
status.textContent = tk('account.password.changed');
armModalSnapshot('changePasswordModal'); 
setTimeout(closeChangePasswordModal, 800);
} catch (e) {
status.textContent = e.message;
}
});
document.getElementById('logoutBtn').addEventListener('click', logout);

(window.PINN_PARTS = window.PINN_PARTS || []).push('account');

;
/* js/profiles.js */


 
function openProfileManageModal(id) {
const x = accountProfiles.find(p => p.id === id);
if (!x) return;
profileManageId = id;
document.getElementById('profileManageName').textContent = x.username;
document.getElementById('profileManageRole').value = x.role === 'admin' ? 'admin' : 'member';
document.getElementById('profileManageStatus').textContent = '';
const memberSelect = document.getElementById('profileManageMember');
const selectable = members.filter(m => m.id === x.member || !profileForMember(m.id));
memberSelect.innerHTML = `<option value="">${escapeHtml(tk('account.manage.noMember'))}</option>` +
selectable.map(m => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('');
memberSelect.value = (x.member && memberById(x.member)) ? x.member : '';
const u = currentUser();
const guestProfile = x.role === 'guest';
document.getElementById('profileManageGuestInfo').classList.toggle('hidden', !guestProfile);
document.getElementById('profileManageMemberFields').classList.toggle('hidden', guestProfile);
document.getElementById('profileManagePinBtn').classList.toggle('hidden', guestProfile || !(dashPinInfo.profiles && dashPinInfo.profiles[x.id]));
document.getElementById('profileManageInviteBtn').classList.toggle('hidden', guestProfile || (u && x.id === u.id));
document.getElementById('profileManageDeleteBtn').classList.toggle('hidden', u && x.id === u.id);
document.getElementById('profileManageModal').classList.remove('hidden');
}
function closeProfileManageModal() { document.getElementById('profileManageModal').classList.add('hidden'); profileManageId = null; }
document.getElementById('cancelProfileManage').addEventListener('click', closeProfileManageModal);
document.getElementById('profileManageDevicesBtn').addEventListener('click', () => {
if (!profileManageId) return;
openDevModal(profileManageId, document.getElementById('profileManageName').textContent);
});
wireModalOutsideClick('profileManageModal', closeProfileManageModal);
async function profileManageCall(url, payload, okText) {
const status = document.getElementById('profileManageStatus');
status.textContent = '';
const res = await apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
const body = await res.json().catch(() => ({}));
status.textContent = res.ok ? okText : (body.error || tk('common.error'));
renderAccountSettings();
if (res.ok) areasRefresh().catch(() => {}); 
return res.ok;
}
document.getElementById('profileManageRole').addEventListener('change', (e) => {
if (!profileManageId) return;
profileManageCall('/api/pinn/users/set-role', { id: profileManageId, role: e.target.value }, tk('account.manage.categoryChanged'));
});
document.getElementById('profileManageMember').addEventListener('change', async (e) => {
if (!profileManageId) return;
if (!e.target.value && !confirm(tk('account.manage.unlinkConfirm'))) {
openProfileManageModal(profileManageId);
return;
}
const ok = await profileManageCall('/api/pinn/users/link', { id: profileManageId, member: e.target.value }, tk('account.manage.memberChanged'));
if (ok) { await loadFamilyProfiles(); openProfileManageModal(profileManageId); }
});
document.getElementById('profileManagePinBtn').addEventListener('click', async () => {
if (!profileManageId) return;
const id = profileManageId;
const name = document.getElementById('profileManageName').textContent;
if (!confirm(tk('account.manage.removePinConfirm', { name }))) return;
const ok = await profileManageCall('/api/pinn/dashboard/pin-remove', { id }, tk('account.pin.removed'));
if (ok) {
if (dashPinInfo.profiles) dashPinInfo.profiles[id] = 0;
document.getElementById('profileManagePinBtn').classList.add('hidden');
}
});
document.getElementById('profileManageResetBtn').addEventListener('click', () => {
if (!profileManageId) return;
const name = document.getElementById('profileManageName').textContent;
const pwNew = prompt(tk('account.manage.resetPrompt', { name }));
if (pwNew) profileManageCall('/api/pinn/users/reset-password', { id: profileManageId, password: pwNew }, tk('account.manage.resetDone'));
});
document.getElementById('profileManageDeleteBtn').addEventListener('click', async () => {
if (!profileManageId) return;
const name = document.getElementById('profileManageName').textContent;
const profile = accountProfiles.find(p => p.id === profileManageId);
const linkedMember = profile && profile.member ? memberById(profile.member) : null;
const question = linkedMember
? tk('account.manage.deleteWithMemberConfirm', { name, member: linkedMember.name })
: tk('account.manage.deleteConfirm', { name });
if (!confirm(question)) return;
const ok = await profileManageCall('/api/pinn/users/delete', { id: profileManageId }, tk('account.manage.deleted'));
if (ok) {
if (linkedMember) {
members = members.filter(m => m.id !== linkedMember.id);
activeMemberFilter.delete(linkedMember.id);
saveMembers();
renderMemberChips();
renderCalendar();
}
closeProfileManageModal();
}
});
 
document.getElementById('openAddProfileBtn').addEventListener('click', () => openMemberModal(null));

(window.PINN_PARTS = window.PINN_PARTS || []).push('profiles');

;
/* js/state.js */


const PALETTE = ['#2F4B41', '#B9842E', '#7A5C8E', '#B85C5C', '#3E7CA6', '#5C8A3E'];
const ROOM_ICONS = ['🛏️', '🛁', '🍳', '🛋️', '🚪', '📚', '🧸', '🚗', '🌳', '🧺', '🪜', '🏠', '🚽', '🪟', '🧹', '🔌', '💻', '🎮', '🪴', '🔑'];
const WEEKDAYS = [
{ id: 'mon', get label() { return tk('weekday.mo'); } }, { id: 'tue', get label() { return tk('weekday.di'); } }, { id: 'wed', get label() { return tk('weekday.mi'); } },
{ id: 'thu', get label() { return tk('weekday.do'); } }, { id: 'fri', get label() { return tk('weekday.fr'); } }, { id: 'sat', get label() { return tk('weekday.sa'); } },
{ id: 'sun', get label() { return tk('weekday.so'); } },
];
function cleaningCategoryById(id) { return cleaningCategories.find(c => c.id === id); }
function kitchenToolById(id) { return kitchenTools.find(t => t.id === id); }



const CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Hot dishes', 'Cold dishes', 'Cakes & sweets', 'Snacks', 'Drinks'];



const NO_RECIPE_MEAL_IMAGE = 'data:image/jpeg;base64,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v2+qFgtD0bG0DRsfTcXfydmnpqnrrqnrqn1yyPVER2R1QAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/9k=';
const ALL_MENU_TABS = [
{ id: 'overview', icon: '🏠', key: 'nav.overview', get label() { return tk(this.key); } },
{ id: 'calendar', icon: '📅', key: 'nav.calendar', get label() { return tk(this.key); } },
{ id: 'recipes', icon: '🍽', key: 'nav.recipes', get label() { return tk(this.key); } },
{ id: 'pantry', icon: '🥫', key: 'nav.pantry', get label() { return tk(this.key); } },
{ id: 'lists', icon: '📝', key: 'nav.lists', get label() { return tk(this.key); } },
{ id: 'tasks', icon: '✅', key: 'nav.tasks', get label() { return tk(this.key); } },
{ id: 'family', get icon() { return PINN_I18N.famIcon(); }, key: 'nav.family', get label() { return tk(this.key); } },
{ id: 'finance', icon: '💶', key: 'nav.finance', get label() { return tk(this.key); } },
{ id: 'documents', icon: '🗂️', key: 'nav.documents', get label() { return tk(this.key); } },

];


const FIN_DEFAULT_CATEGORIES = [
{ id: 'groceries', label: 'Groceries', icon: '🛒', color: '#5E8C31' },
{ id: 'drugstore', label: 'Drugstore', icon: '🧴', color: '#8E6BBF' },
{ id: 'diy', label: 'DIY store', icon: '🔨', color: '#D9822B' },
{ id: 'household', label: 'Household & living', icon: '🏠', color: '#3B7EA1' },
{ id: 'clothing', label: 'Clothing', icon: '👕', color: '#C0567A' },
{ id: 'health', label: 'Health', icon: '🩺', color: '#2A9D8F' },
{ id: 'transport', label: 'Car & mobility', icon: '🚗', color: '#5C6B7A' },
{ id: 'dining_out', label: 'Eating out', icon: '🍕', color: '#B5543C' },
{ id: 'leisure', label: 'Leisure', icon: '🎉', color: '#D4A017' },
{ id: 'children', label: 'Children', icon: '🧸', color: '#4FA3D9' },
{ id: 'gifts', label: 'Gifts', icon: '🎁', color: '#9C4DCC' },
{ id: 'subscriptions', label: 'Subscriptions & contracts', icon: '📺', color: '#546E7A' },
{ id: 'insurance', label: 'Insurance', icon: '🛡️', color: '#4A6FA5' },
{ id: 'savings', label: 'Savings', icon: '🐷', color: '#E07AA0' },
{ id: 'income', label: 'Income', icon: '💰', color: '#2F9E5B' },
{ id: 'other', label: 'Other', icon: '📦', color: '#9A9A9A' },
];


const CAT_ICON_UPGRADE = {
fin: { groceries: ['🥦', '🛒'], health: ['💊', '🩺'], transport: ['⛽', '🚗'] },
vt: { leisure: ['🏋️', '🎉'], other: ['📄', '📦'] },
};
function catIconUpgrade(cats, map) {
cats.forEach(c => { const m = map[c.id]; if (m && c.icon === m[0]) c.icon = m[1]; });
return cats;
}

const VT_DEFAULT_CATEGORIES = [
{ id: 'insurance', label: 'Insurance', icon: '🛡️', color: '#4A6FA5', finCat: 'insurance' },
{ id: 'energy', label: 'Electricity & gas', icon: '⚡', color: '#D9822B', finCat: 'household' },
{ id: 'internet', label: 'Internet & phone', icon: '🌐', color: '#3B7EA1', finCat: 'subscriptions' },
{ id: 'mobile', label: 'Mobile phone', icon: '📱', color: '#5C6B7A', finCat: 'subscriptions' },
{ id: 'streaming', label: 'Streaming & subscriptions', icon: '📺', color: '#9C4DCC', finCat: 'subscriptions' },
{ id: 'housing', label: 'Housing', icon: '🏠', color: '#5E8C31', finCat: 'household' },
{ id: 'car', label: 'Car & mobility', icon: '🚗', color: '#546E7A', finCat: 'transport' },
{ id: 'leisure', label: 'Sport & leisure', icon: '🎉', color: '#D4A017', finCat: 'leisure' },
{ id: 'loans', label: 'Loans & financing', icon: '🏦', color: '#B5543C', finCat: 'other' },
{ id: 'press', label: 'Newspapers & magazines', icon: '📰', color: '#8E6BBF', finCat: 'subscriptions' },
{ id: 'taxes', label: 'Taxes & charges', icon: '🏛️', color: '#7A6F5A', finCat: 'other' },
{ id: 'other', label: 'Other', icon: '📦', color: '#9A9A9A', finCat: 'other' },
];

const FIN_INCOME_CATEGORY = 'income';
const FIN_MAIN_DEPOT = 'main'; 

const FIN_CUSTOM_PALETTE = ['#E07A5F', '#3D5A80', '#81B29A', '#F2CC8F', '#6D597A', '#B56576', '#355070', '#EAAC8B'];

const FIN_STORE_CATEGORY = {
sam: 'groceries', hema: 'groceries', yonghui: 'groceries', rtmart: 'groceries', walmart: 'groceries',
costco: 'groceries', suguo: 'groceries', fruits: 'groceries', lawson: 'groceries', familymart: 'groceries',
jd: 'groceries', tmall: 'groceries', meituan: 'groceries', dingdong: 'groceries', pdd: 'groceries',
watsons: 'drugstore', miniso: 'drugstore', ikea: 'household', hardware: 'diy',
rewe: 'groceries', edeka: 'groceries', aldisued: 'groceries', aldinord: 'groceries', lidl: 'groceries',
kaufland: 'groceries', netto: 'groceries', penny: 'groceries', tegut: 'groceries', globus: 'groceries',
norma: 'groceries', metro: 'groceries', bakery: 'groceries', butcher: 'groceries', market: 'groceries',
drinks_market: 'groceries', dm: 'drugstore', rossmann: 'drugstore', mueller: 'drugstore', obi: 'diy',
hornbach: 'diy', bauhaus: 'diy', pharmacy: 'health', custom: 'other',
};

const PANTRY_DEFAULT_CATEGORIES = [
{ id: 'fruit_veg', label: 'Fruit & vegetables', icon: '🥕' },
{ id: 'dairy', label: 'Milk & cheese', icon: '🧀' },
{ id: 'meat_fish', label: 'Meat & fish', icon: '🥩' },
{ id: 'bread', label: 'Bread & baked goods', icon: '🍞' },
{ id: 'pasta_rice', label: 'Pasta, rice & co.', icon: '🍝' },
{ id: 'canned', label: 'Canned food', icon: '🥫' },
{ id: 'baking', label: 'Baking', icon: '🧁' },
{ id: 'spices', label: 'Spices & oils', icon: '🧂' },
{ id: 'breakfast', label: 'Breakfast', icon: '🥣' },
{ id: 'sweets', label: 'Sweets & snacks', icon: '🍫' },
{ id: 'drinks', label: 'Drinks', icon: '🥤' },
{ id: 'frozen', label: 'Frozen', icon: '🧊' },
{ id: 'toiletries', label: 'Drugstore & hygiene', icon: '🧴' },
{ id: 'household', label: 'Household & cleaning', icon: '🧽' },
{ id: 'other', label: 'Other', icon: '📦' },
];
const PANTRY_DEFAULT_LOCATIONS = [
{ id: 'fridge', label: 'Fridge', icon: '❄️' },
{ id: 'freezer', label: 'Freezer', icon: '🧊' },
{ id: 'cupboard', label: 'Pantry cupboard', icon: '🗄️' },
{ id: 'cellar', label: 'Cellar', icon: '🏚️' },
{ id: 'bathroom', label: 'Bathroom', icon: '🛁' },
{ id: 'other', label: 'Other', icon: '📦' },
];
const PANTRY_MHD_DAYS = [1, 2, 3, 5, 7, 14];
function normalizePantrySettings(raw) {
const o = raw && typeof raw === 'object' ? raw : {};
const d = parseInt(o.mhdDays, 10);
return { mhdDays: PANTRY_MHD_DAYS.includes(d) ? d : 3 };
}

const AVATARS = {
pet: [['🐶','avatar.dog'],['🐱','avatar.cat'],['🐰','avatar.rabbit'],['🐹','avatar.hamster'],['🐦','avatar.bird'],['🐠','avatar.fish']],
male: [['👶🏼','avatar.baby'],['👦🏼','avatar.boy'],['👨🏼','avatar.man'],['👴🏼','avatar.grandpa']],
female: [['👶🏼','avatar.baby'],['👧🏼','avatar.girl'],['👩🏼','avatar.woman'],['👵🏼','avatar.grandma']],
};


const EXAMPLE_MEMBERS = { m1: ['Anna', 'Mama'], m2: ['Jonas', 'Papa'], m3: ['Mia', 'Kind'] };
function isExampleMember(m) {
const ex = m && EXAMPLE_MEMBERS[String(m.id || '')];
return !!ex && m.name === ex[0] && (m.role || '') === ex[1] && !m.photo && !m.avatar;
}
function defaultFamilyData() {
return {
members: [], 
mealPlan: [],
recipes: [],
recipeFavorites: [], 
recipeTrash: [], 
recipeRatings: {}, 
recipeNotes: {}, 
recipeCollections: [], 
recipeMeta: {}, 
shoppingItems: [],
shoppingHistory: [],
shoppingLists: [], 
shoppingTransferred: [], 
shoppingPlans: [], 
shoppingListOrder: [], 
shoppingMealTarget: { listId: '', mode: 'mirror' }, 
shoppingIngredientRules: [], 
shoppingCategoryOrder: [], 
shoppingReceiptRules: [], 
shoppingReceipts: [], 
shoppingPrices: [], 
pantryItems: [], 
pantryCategories: [], 
pantryLocations: [], 
pantrySettings: {}, 
pinboard: [], 
familyLists: [], 
listTemplates: [], 
documentCategories: [], 
emergencyPasses: {}, 
schoolProfiles: [], 
schoolHomework: [], 
schoolLetters: [], 
schoolClosures: [], 
pets: [], 
petLog: [], 
loans: [], 
eventPolls: [], 
tasks: [],
lastName: '',
housing: 'family', 
darkMode: false,
themeColors: { paper: '#FFFBFB', pine: '#00374A', mustard: '#A67B01' },
categoryActive: Object.fromEntries(CATEGORIES.map(c => [c, true])),
recipeCategories: [...CATEGORIES], 
appleCalendar: { selectedCalendars: [], calendarColors: {}, taskCalendarName: '', showTaskCalendarAsEvents: false },
weatherLocation: { lat: null, lon: null, label: '' },
rooms: [], 
roomSchedules: [], 
trashBins: [],
smartDevices: [], 
houseMaintenance: [], 
cleaningCategories: [], 
kitchenTools: [
{ id: 'ofen', label: 'Oven', active: true },
{ id: 'mixer', label: 'Mixer', active: true },
{ id: 'kuechenmaschine', label: 'Food processor', active: true },
{ id: 'thermomix', label: 'Thermomix', active: true },
{ id: 'airfryer', label: 'Air fryer', active: true },
{ id: 'grill', label: 'Grill', active: true },
],
guestHiddenViews: [],
dashboardCounts: true, 
finance: defaultFinance(), 
doneTaskCleanupDays: 2, 
defaultViewModeDesktop: 'timeline', 
defaultViewScopeDesktop: 'both', 
defaultViewModeMobile: 'timeline', 
defaultViewScopeMobile: 'both',
};
}

let members = [];


let pinboard = [];
let houseMaintenance = []; 
let emergencyPasses = {}; 
let schoolProfiles = []; 
let schoolHomework = [];
let schoolLetters = [];
let schoolClosures = [];
let pets = []; 
let petLog = [];
let loans = [];
let eventPolls = [];
let events = []; 
let mealPlan = [];
let recipes = [];
let recipeFavorites = []; 
let recipeTrash = []; 
let recipeRatings = {}; 
let recipeNotes = {}; 
let recipeCollections = []; 
let recipeMeta = {}; 
let shoppingPrices = []; 



let shoppingItems = []; 
let shoppingHistory = []; 
let shoppingLists = []; 
let shoppingTransferred = []; 
let shoppingDrag = null; 
let shoppingDragSuppressClick = false;
let shoppingDragRenderPending = false;
let shoppingListOrder = []; 




let shoppingMealTarget = { listId: '', mode: 'mirror' };

let shoppingIngredientRules = []; 
let shoppingCategoryOrder = []; 
let shoppingReceiptRules = []; 
let shoppingReceipts = []; 
let shoppingPlans = []; 
let pantryItems = []; 
let pantryCategories = []; 
let pantryLocations = []; 
let pantrySettings = { mhdDays: 3 }; 
let familyLists = []; 
let listTemplates = []; 
let documentCategories = []; 
let tasks = [];
let lastName = '';
let householdType = 'family'; 
let themeColors = { paper: '#FFFBFB', pine: '#00374A', mustard: '#A67B01' };
let categoryActive = Object.fromEntries(CATEGORIES.map(c => [c, true]));
let recipeCategories = [...CATEGORIES];
let appleCalendar = { selectedCalendars: [], calendarColors: {}, taskCalendarName: '', showTaskCalendarAsEvents: false };

let appleServerStatus = null;

let googleServerStatus = null;
let weatherLocation = { lat: null, lon: null, label: '' };
let rooms = [];
let roomSchedules = [];
let trashBins = [];
let smartDevices = []; 
let cleaningCategories = [];
let kitchenTools = [];
let guestHiddenViews = []; 
let dashboardCounts = true; 
let finance = null; 
let doneTaskCleanupDays = 2;

let taskRecords = [];
let taskRecordsLoaded = false;

const pendingTaskToggles = new Set();

const taskDoneOverrides = new Map();


let defaultViewModeDesktop = 'timeline';
let defaultViewScopeDesktop = 'both';
let defaultViewModeMobile = 'timeline';
let defaultViewScopeMobile = 'both';

(window.PINN_PARTS = window.PINN_PARTS || []).push('state');

;
/* js/uistate.js */


let currentView = 'overview';
let sidebarOpen = false;
let weekOffset = 0;
let monthOffset = 0;
let dayOffset = 0;
let dayViewDisplayMode = 'timeline'; 
let yearOffset = 0;
let calendarMode = 'week';
let activeMemberFilter = new Set();
let pendingMealDay = null;
let pendingMealType = null;

const MEAL_TYPES = [
{ id: 'breakfast', get label() { return tk('meal.type.breakfast'); }, get long() { return tk('meal.type.breakfast'); }, icon: '🌅' },
{ id: 'lunch', get label() { return tk('meal.type.lunch'); }, get long() { return tk('meal.type.lunchLong'); }, icon: '☀️' },
{ id: 'dinner', get label() { return tk('meal.type.dinner'); }, get long() { return tk('meal.type.dinnerLong'); }, icon: '🌙' },
];
function mealTypeInfo(type) { type = PINN_VOCAB.value('mealType', type); return MEAL_TYPES.find(t => t.id === type) || MEAL_TYPES[2]; }
function mealTypeRank(type) { return MEAL_TYPES.indexOf(mealTypeInfo(type)); }
function mealTypeLabel(type, long) { const t = mealTypeInfo(type); return long ? t.long : t.label; }
function mealTypeIcon(type) { return mealTypeInfo(type).icon; }
let selectedMemberColor = PALETTE[0];
let selectedDisplayMode = 'name';
let pendingMemberPhoto = null;
let pendingMemberAvatar = null;
let editingMemberId = null;
let recipeInputMode = 'freetext';
let editingRecipeId = null;
let pendingRecipeImage = null;
let pendingRecipeTools = [];
let pendingRecipeCategories = [];
let editingTaskId = null;
let pendingTaskAssignees = [];
let pendingEventAssignees = [];
function activeCategories() {
return recipeCategories.filter(c => categoryActive[c] !== false);
}
function applyTheme() {
document.documentElement.style.setProperty('--c-paper', themeColors.paper);
document.documentElement.style.setProperty('--c-pine', themeColors.pine);
document.documentElement.style.setProperty('--c-mustard', themeColors.mustard);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('uistate');

;
/* js/recipeimages.js */




const RECIPE_IMAGE_COLLECTION = 'recipe_images';
const RECIPE_IMAGE_MAX_PX = 1600;
const RECIPE_IMAGE_QUALITY = 0.8;





function recipeImageSrc(image, thumb, frame) {
if (!image) return '';
if (thumb && image.startsWith('/api/files/')) {
const f = normRecipeImageFrame(frame);
return image + (f && (f.x !== 50 || f.y !== 50) ? '?thumb=600x600f' : '?thumb=400x400');
}
return image;
}


const RECIPE_FRAME_MAX_ZOOM = 4;
function normRecipeImageFrame(f) {
if (!f || typeof f !== 'object') return null;
const num = (v, d) => { const n = Number(v); return isFinite(n) ? n : d; };
const x = Math.round(Math.min(100, Math.max(0, num(f.x, 50))) * 10) / 10;
const y = Math.round(Math.min(100, Math.max(0, num(f.y, 50))) * 10) / 10;
const z = Math.round(Math.min(RECIPE_FRAME_MAX_ZOOM, Math.max(1, num(f.z, 1))) * 100) / 100;
if (x === 50 && y === 50 && z === 1) return null;
return { x, y, z };
}
function recipeImageFrameCss(frame) {
const f = normRecipeImageFrame(frame);
if (!f) return '';
const k = f.z - 1;
const size = (f.z * 100).toFixed(2);
return `position:absolute;left:${(-k * f.x).toFixed(2)}%;top:${(-k * f.y).toFixed(2)}%;width:${size}%;height:${size}%;max-width:none;max-height:none;object-fit:cover;object-position:${f.x}% ${f.y}%;`;
}

function recipeImgStyleAttr(r) {
const css = recipeImageFrameCss(r && r.imageFrame);
return css ? ` style="${css}"` : '';
}
function applyRecipeImageFrame(img, frame) {
if (img) img.style.cssText = recipeImageFrameCss(frame);
}


function compressImageDataUrl(dataUrl) {
return new Promise((resolve, reject) => {
const img = new Image();
img.onload = () => {
const scale = Math.min(1, RECIPE_IMAGE_MAX_PX / Math.max(img.width, img.height));
const canvas = document.createElement('canvas');
canvas.width = Math.round(img.width * scale);
canvas.height = Math.round(img.height * scale);
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#ffffff'; 
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error(tk('recipe.imageConvertFailed'))), 'image/jpeg', RECIPE_IMAGE_QUALITY);
};
img.onerror = () => reject(new Error(tk('recipe.imageUnreadable')));
img.src = dataUrl;
});
}

async function uploadRecipeImage(dataUrl) {
const blob = await compressImageDataUrl(dataUrl);
const form = new FormData();
form.append('image', blob, 'rezept.jpg');
form.append('family', (currentUser() && currentUser().family) || '');
const rec = await pb.collection(RECIPE_IMAGE_COLLECTION).create(form);
return { path: `/api/files/${RECIPE_IMAGE_COLLECTION}/${rec.id}/${rec.image}`, recordId: rec.id };
}
function deleteRecipeImageRecord(recordId) {
if (!recordId) return;
pb.collection(RECIPE_IMAGE_COLLECTION).delete(recordId).catch(err => console.warn('Could not delete the recipe image:', err));
}



let recipeImageMigrationRunning = false;
async function migrateEmbeddedRecipeImages() {
if (recipeImageMigrationRunning) return;
const pending = recipes.filter(r => typeof r.image === 'string' && r.image.startsWith('data:'));
if (!pending.length) return;
recipeImageMigrationRunning = true;
let moved = 0;
try {
for (const r of pending) {
try {
const { path, recordId } = await uploadRecipeImage(r.image);
r.image = path;
r.imageRecordId = recordId;
moved++;
} catch (err) {
console.warn('Image move stopped (does the collection "' + RECIPE_IMAGE_COLLECTION + '" exist?):', err);
break;
}
}
if (moved) {
await persistState();
console.log(`Image move: ${moved} of ${pending.length} recipe images moved out.`);
renderRecipesForCurrentView();
}
} finally {
recipeImageMigrationRunning = false;
}
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('recipeimages');

;
/* js/merge.js */


 










function pinnJsonEqual(a, b) {
return JSON.stringify(a) === JSON.stringify(b);
}
function pinnIsPlainObject(v) {
return v !== null && typeof v === 'object' && !Array.isArray(v);
}
function pinnIsIdList(v) {
return Array.isArray(v) && v.length > 0 && v.every(x => pinnIsPlainObject(x) && x.id !== undefined && x.id !== null);
}
function pinnMergeValue(base, local, remote) {
if (pinnJsonEqual(local, remote)) return local;
if (pinnJsonEqual(local, base)) return remote;
if (pinnJsonEqual(remote, base)) return local;
const listish = x => x === undefined || (Array.isArray(x) && (x.length === 0 || pinnIsIdList(x)));
if ((pinnIsIdList(local) || pinnIsIdList(remote)) && listish(base) && listish(local) && listish(remote)) {
return pinnMergeIdList(base || [], local || [], remote || []);
}
if (pinnIsPlainObject(local) && pinnIsPlainObject(remote)) {
const b = pinnIsPlainObject(base) ? base : {};
const out = {};
const keys = new Set([...Object.keys(local), ...Object.keys(remote), ...Object.keys(b)]);
keys.forEach(k => {
const inL = k in local, inR = k in remote, inB = k in b;
if (inL && inR) { out[k] = pinnMergeValue(b[k], local[k], remote[k]); return; }
if (inL && !inR) { if (!inB || !pinnJsonEqual(local[k], b[k])) out[k] = local[k]; return; }
if (!inL && inR) { if (!inB || !pinnJsonEqual(remote[k], b[k])) out[k] = remote[k]; return; }
});
return out;
}
return local; 
}
function pinnMergeIdList(base, local, remote) {
const bMap = new Map(base.map(x => [String(x.id), x]));
const lMap = new Map(local.map(x => [String(x.id), x]));
const rMap = new Map(remote.map(x => [String(x.id), x]));
const decide = id => {
const b = bMap.get(id), l = lMap.get(id), r = rMap.get(id);
if (l && r) return pinnMergeValue(b, l, r);
if (l && !r) {
if (!b) return l; 
return pinnJsonEqual(l, b) ? undefined : l; 
}
if (!l && r) {
if (!b) return r; 
return pinnJsonEqual(r, b) ? undefined : r; 
}
return undefined;
};
const out = [];
const seen = new Set();
local.forEach(x => {
const id = String(x.id);
seen.add(id);
const v = decide(id);
if (v !== undefined) out.push(v);
});
remote.forEach((x, i) => {
const id = String(x.id);
if (seen.has(id)) return;
seen.add(id);
const v = decide(id);
if (v === undefined) return;

const prev = i > 0 ? String(remote[i - 1].id) : null;
const pos = prev === null ? 0 : out.findIndex(o => String(o.id) === prev) + 1;
if (prev !== null && pos === 0) out.push(v); else out.splice(pos, 0, v);
});
return out;
}
function mergeFamilyData(base, local, remote) {
return pinnMergeValue(base || {}, local || {}, remote || {});
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('merge');

;
/* js/persist.js */




const LS_PENDING_KEY = 'pinn.pendingSync';
const LS_CACHE_KEY = 'pinn.cache';
let syncRetryTimer = null;
let pendingMemory = null; 
function readPending() {
try {
const raw = localStorage.getItem(LS_PENDING_KEY);
if (raw) return JSON.parse(raw);
} catch (e) {   }
return pendingMemory;
}
function clearPending() {
pendingMemory = null;
try { localStorage.removeItem(LS_PENDING_KEY); } catch (e) {   }
}
function readCache() {
try { const raw = localStorage.getItem(LS_CACHE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}
let familySyncState = 'ok';
function setSyncStatus(state) {
familySyncState = state;
const statusEl = document.getElementById('syncStatus');
const keys = {
ok: 'settings.system.synced',
pending: 'settings.system.syncing',
offline: 'settings.system.syncOffline',
error: 'settings.system.syncError',
};
if (statusEl) {
statusEl.textContent = keys[state] ? tk(keys[state]) : '';
statusEl.classList.toggle('text-red-500', state === 'error' || state === 'offline');
}
refreshOfflineBadge();
}

function applyFamilyData(data) {

if (window.PINN_VOCAB) data = PINN_VOCAB.areaDataToNew(data) || data;
members = (Array.isArray(data.members) ? data.members : []).filter(m => m && !(isExampleMember(m) && !profileForMember(m.id)));
mealPlan = data.mealPlan || [];
recipes = data.recipes || [];


recipes.forEach(r => {
if (!r.categories) r.categories = r.category ? [r.category] : [];
delete r.category;
});
recipeFavorites = Array.isArray(data.recipeFavorites) ? data.recipeFavorites.filter(x => x && typeof x.id === 'string' && x.id) : [];
recipeTrash = Array.isArray(data.recipeTrash) ? data.recipeTrash.filter(x => x && x.id && x.recipe && typeof x.recipe === 'object') : [];
const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
recipeRatings = isObj(data.recipeRatings) ? data.recipeRatings : {};
recipeNotes = isObj(data.recipeNotes) ? data.recipeNotes : {};
recipeCollections = Array.isArray(data.recipeCollections) ? data.recipeCollections.filter(x => x && x.id && Array.isArray(x.ids)) : [];
recipeMeta = isObj(data.recipeMeta) ? data.recipeMeta : {};
tasks = data.tasks || [];
shoppingItems = Array.isArray(data.shoppingItems) ? data.shoppingItems : [];
shoppingHistory = Array.isArray(data.shoppingHistory) ? data.shoppingHistory : [];
shoppingLists = Array.isArray(data.shoppingLists) ? data.shoppingLists.filter(l => l && l.id && l.id !== SHOPPING_MEAL_LIST_ID && l.id !== 'essensplanung') : [];
shoppingTransferred = Array.isArray(data.shoppingTransferred) ? data.shoppingTransferred.filter(x => x && x.id) : [];
shoppingPlans = Array.isArray(data.shoppingPlans) ? data.shoppingPlans.filter(x => x && x.id && Array.isArray(x.listIds)) : [];
shoppingListOrder = Array.isArray(data.shoppingListOrder) ? data.shoppingListOrder.filter(x => typeof x === 'string' && x) : [];
shoppingMealTarget = normalizeShoppingMealTarget(data.shoppingMealTarget);
shoppingIngredientRules = normalizeShoppingIngredientRules(data.shoppingIngredientRules);
shoppingCategoryOrder = Array.isArray(data.shoppingCategoryOrder) ? data.shoppingCategoryOrder.filter(x => typeof x === 'string' && x) : [];
shoppingReceiptRules = Array.isArray(data.shoppingReceiptRules) ? data.shoppingReceiptRules.filter(x => x && typeof x.k === 'string') : [];
shoppingReceipts = Array.isArray(data.shoppingReceipts) ? data.shoppingReceipts.filter(x => x && x.id && Array.isArray(x.items)) : [];
shoppingPrices = Array.isArray(data.shoppingPrices) ? data.shoppingPrices.filter(x => x && x.k && Number(x.p) > 0) : [];
pantryItems = Array.isArray(data.pantryItems) ? data.pantryItems.filter(x => x && x.id && x.name) : [];
pantryCategories = (Array.isArray(data.pantryCategories) && data.pantryCategories.length) ? data.pantryCategories.filter(x => x && x.id) : PANTRY_DEFAULT_CATEGORIES.map(c => ({ ...c }));
pantryLocations = (Array.isArray(data.pantryLocations) && data.pantryLocations.length) ? data.pantryLocations.filter(x => x && x.id) : PANTRY_DEFAULT_LOCATIONS.map(c => ({ ...c }));
pantrySettings = normalizePantrySettings(data.pantrySettings);

pinboard = Array.isArray(data.pinboard) ? data.pinboard.filter(n => n && typeof n.id === 'string' && n.id) : [];
if (typeof paHas === 'function' && paHas('board.normalize')) { const nb = paCall('board.normalize', pinboard); if (Array.isArray(nb)) pinboard = nb; }
familyLists = normalizeFamilyLists(data.familyLists);
listTemplates = normalizeListTemplates(data.listTemplates);
documentCategories = Array.isArray(data.documentCategories) ? data.documentCategories.filter(x => x && x.id && x.label) : [];
emergencyPasses = (data.emergencyPasses && typeof data.emergencyPasses === 'object' && !Array.isArray(data.emergencyPasses)) ? data.emergencyPasses : {};
const skList = (v) => Array.isArray(v) ? v.filter(x => x && typeof x.id === 'string' && x.id) : [];
schoolProfiles = skList(data.schoolProfiles);
schoolHomework = skList(data.schoolHomework);
schoolLetters = skList(data.schoolLetters).filter(x => Array.isArray(x.memberIds));
schoolClosures = skList(data.schoolClosures).filter(x => Array.isArray(x.memberIds));
pets = skList(data.pets).filter(x => typeof x.name === 'string' && x.name);
petLog = skList(data.petLog).filter(x => x.pet && x.day);
loans = skList(data.loans).filter(x => x.thing);
eventPolls = skList(data.eventPolls).filter(x => Array.isArray(x.options));
lastName = (data.lastName && data.lastName !== 'Mustermann') ? data.lastName : '';

householdType = (data.housing === 'shared_flat' || data.wohnform === 'wg') ? 'shared_flat' : 'family';
applyHouseholdType(true);
themeColors = { ...defaultFamilyData().themeColors, ...(data.themeColors || {}) };


categoryActive = { ...Object.fromEntries(CATEGORIES.map(c => [c, true])), ...(data.categoryActive || {}) };
recipeCategories = (data.recipeCategories && data.recipeCategories.length) ? data.recipeCategories : [...CATEGORIES];
appleCalendar = { ...defaultFamilyData().appleCalendar, ...(data.appleCalendar || {}) };

delete appleCalendar.email;
delete appleCalendar.appPassword;
weatherLocation = { ...defaultFamilyData().weatherLocation, ...(data.weatherLocation || {}) };
rooms = data.rooms || [];
roomSchedules = data.roomSchedules || [];
trashBins = data.trashBins || [];
smartDevices = normalizeSmartDevices(data.smartDevices);
houseMaintenance = Array.isArray(data.houseMaintenance) ? data.houseMaintenance.filter(m => m && typeof m.id === 'string' && m.id) : [];


if (window.PINN_VOCAB) PINN_VOCAB.formerGetters({ familyLists, recipes, shoppingLists, trashBins, roomSchedules, houseMaintenance });
cleaningCategories = Array.isArray(data.cleaningCategories) ? data.cleaningCategories.filter(c => c && c.id) : [];

(function () {
const usedIds = new Set(roomSchedules.map(x => x.category));
const oldDefaults = { reinigung: 'Reinigung', aufraeumen: 'Aufr\u00e4umen' };
cleaningCategories = cleaningCategories.filter(c => !(oldDefaults[c.id] === c.label && !usedIds.has(c.id)));
})();
kitchenTools = (data.kitchenTools && data.kitchenTools.length) ? data.kitchenTools : defaultFamilyData().kitchenTools;
doneTaskCleanupDays = [2, 1, 0].includes(data.doneTaskCleanupDays) ? data.doneTaskCleanupDays : 2;
guestHiddenViews = Array.isArray(data.guestHiddenViews)
? data.guestHiddenViews.filter(id => GUEST_SELECTABLE_VIEWS.includes(id))
: [];
dashboardCounts = data.dashboardCounts !== false;
fundsOnFamilyData(data); 

defaultViewModeDesktop = data.defaultViewModeDesktop || 'timeline';
defaultViewScopeDesktop = data.defaultViewScopeDesktop || 'both';
defaultViewModeMobile = data.defaultViewModeMobile || 'timeline';
defaultViewScopeMobile = data.defaultViewScopeMobile || 'both';


captureFamilyDesign(data);
const designUid = (currentUser() && currentUser().id) || '';
if (designUid !== personalDesignLoadedFor) {
personalDesignLoadedFor = designUid;
const cached = designUid ? readDesignCache() : null;
personalDesign = cached ? cached.design : { values: {}, revision: 0 };
if (designUid) loadPersonalDesign(!!(cached && cached.pending));
}
applyPersonalDesign();
loadBirthdays(false);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('persist');

;
/* js/design.js */




const DESIGN_VIEW_MODES = ['timeline', 'list', 'rows', 'split']; 
const DESIGN_VIEW_SCOPES = ['both', 'overview', 'calendar'];
let familyDesign = null;
let personalDesign = { values: {}, revision: 0 };
let personalDesignLoadedFor = null;
let personalDesignSaveTimer = null;

let finDepotsOut = [];
function designCacheKey() {
const u = currentUser();
return u && u.id ? 'pinn.design.' + u.id : '';
}
function readDesignCache() {
const k = designCacheKey();
if (!k) return null;
try {
const c = JSON.parse(localStorage.getItem(k) || 'null');

if (c && c.design && !c.design.values && c.design.werte && typeof c.design.werte === 'object') c.design = { values: c.design.werte, revision: Number(c.design.stand) || 0 };
if (c && c.design && c.design.values && typeof c.design.values === 'object') { c.design.values = designValuesNew(c.design.values); return c; }
} catch (e) {   }
return null;
}


function designValuesNew(values) {
const v = (values && typeof values === 'object' && !Array.isArray(values)) ? values : {};
if (!window.PINN_VOCAB) return v;
return PINN_VOCAB.designGetters(PINN_VOCAB.designToNew(v));
}
function writeDesignCache(pending) {
const k = designCacheKey();
if (!k) return;
try { localStorage.setItem(k, JSON.stringify({ design: personalDesign, pending: !!pending })); } catch (e) {   }
}
function captureFamilyDesign(data) {
familyDesign = {
themeColors: { ...defaultFamilyData().themeColors, ...(data.themeColors || {}) },
darkMode: !!data.darkMode,
defaultViewModeDesktop, defaultViewScopeDesktop, defaultViewModeMobile, defaultViewScopeMobile,
};
}
function applyPersonalDesign() {
const fd = familyDesign || {
themeColors: { ...defaultFamilyData().themeColors }, darkMode: false,
defaultViewModeDesktop: 'timeline', defaultViewScopeDesktop: 'both', defaultViewModeMobile: 'timeline', defaultViewScopeMobile: 'both',
};
const w = (personalDesign && personalDesign.values) || {};
const col = (k, fb) => (typeof w[k] === 'string' && /^#[0-9a-fA-F]{6}$/.test(w[k])) ? w[k] : fb;
const pick = (k, allowed, fb) => allowed.includes(w[k]) ? w[k] : fb;
themeColors = {
paper: col('colorPaper', fd.themeColors.paper),
pine: col('colorPine', fd.themeColors.pine),
mustard: col('colorMustard', fd.themeColors.mustard),
};
defaultViewModeDesktop = pick('defaultViewModeDesktop', DESIGN_VIEW_MODES, fd.defaultViewModeDesktop);
defaultViewScopeDesktop = pick('defaultViewScopeDesktop', DESIGN_VIEW_SCOPES, fd.defaultViewScopeDesktop);
defaultViewModeMobile = pick('defaultViewModeMobile', DESIGN_VIEW_MODES, fd.defaultViewModeMobile);
defaultViewScopeMobile = pick('defaultViewScopeMobile', DESIGN_VIEW_SCOPES, fd.defaultViewScopeMobile);
document.documentElement.classList.toggle('dark', typeof w.darkMode === 'boolean' ? w.darkMode : fd.darkMode);

if (typeof darkAutoLoad === 'function') darkAutoLoad(w);

if (typeof seasonLoad === 'function') seasonLoad(w);
applyOverviewPrefs(w);
if (typeof nbApplyPrefs === 'function') nbApplyPrefs(w); 
if (typeof srApplyPrefs === 'function') srApplyPrefs(w); 

if (typeof paSetAnywhere === 'function') paSetAnywhere(w.addonsAnywhere === true);
finDepotsOut = Array.isArray(w.finDepotsOut) ? w.finDepotsOut.filter(x => typeof x === 'string' && x).map(x => PINN_VOCAB.value('depotId', x)).slice(0, 30) : [];
try { if (currentView === 'finance' && finTab === 'savings' && finance) renderSavings(); } catch (e) {   }
updateThemeColorMeta();
applyTheme();
syncDesignSettingsInputs();
renderOverviewSettings();
refreshOverviewTiles();

let regionChanged = false;
if (typeof w.country === 'string' && window.PINN_REGION) {
regionChanged = PINN_REGION.save({ country: w.country, currency: w.currency, numbers: w.numbers, temperature: w.temperature, length: w.length, mass: w.mass });
}

let reloading = false;
if (typeof w.language === 'string' && window.PINN_I18N && PINN_I18N.find(w.language) && w.language !== PINN_I18N.current) {
reloading = PINN_I18N.switchTo(w.language);
} else if (typeof w.language === 'string' && window.PINN_I18N && PINN_I18N.find(w.language)) {
PINN_I18N.switchTo(w.language, true);
}

if (!reloading && regionChanged && PINN_REGION.reload()) reloading = true;
if (reloading) regionReloading = true;
}
function syncDesignSettingsInputs() {
const dm = document.getElementById('darkModeToggle');
if (!dm) return;
dm.checked = document.documentElement.classList.contains('dark');
if (typeof darkAutoSyncInputs === 'function') darkAutoSyncInputs();
if (typeof seasonSyncInputs === 'function') seasonSyncInputs();
document.getElementById('colorPaper').value = themeColors.paper;
document.getElementById('colorPine').value = themeColors.pine;
document.getElementById('colorMustard').value = themeColors.mustard;
}
function currentDesignValues() {
return {
darkMode: document.documentElement.classList.contains('dark'),

darkAuto: typeof darkAuto === 'string' ? darkAuto : 'off',
darkFrom: typeof darkFrom === 'string' ? darkFrom : '20:00',
darkTo: typeof darkTo === 'string' ? darkTo : '07:00',

seasonFx: typeof seasonFx === 'boolean' ? seasonFx : true,

...(typeof seasonDesignValues === 'function' ? seasonDesignValues() : {}),
colorPaper: themeColors.paper, colorPine: themeColors.pine, colorMustard: themeColors.mustard,
defaultViewModeDesktop, defaultViewScopeDesktop, defaultViewModeMobile, defaultViewScopeMobile,

ovOrder: overviewOrder.slice(), ovHidden: overviewHidden.slice(),
ovBdayDays: overviewBdayDays, ovBdayOnlyUpcoming: overviewBdayOnlyUpcoming, ovBdayHidden: bdayPackHidden(), ovVtHidden: bdayPackHidden(overviewVtHidden),
ovShortcuts: typeof kzEnabled !== 'undefined' ? kzEnabled.slice() : [],
ovShortcutsSet: typeof kzChosen !== 'undefined' ? kzChosen : false,

ovShortcutsRowsPhone: typeof kzRows !== 'undefined' ? kzRows.phone : 'multi',
ovShortcutsRowsTablet: typeof kzRows !== 'undefined' ? kzRows.tablet : 'multi',

finDepotsOut: finDepotsOut.slice(0, 30),

...(typeof nbDesignValues === 'function' ? nbDesignValues() : {}),

...(typeof srDesignValues === 'function' ? srDesignValues() : {}),

addonsAnywhere: typeof paAnywhere !== 'undefined' && paAnywhere,

language: pinnLangCode(),

...regionDesignValues(),
};
}


function regionDesignValues() {
return window.PINN_REGION ? PINN_REGION.values() : {};
}

function regionProfileOutdated(w) {
if (!window.PINN_REGION || !w) return false;
const r = PINN_REGION.values();
return Object.keys(r).some(k => JSON.stringify(w[k]) !== JSON.stringify(r[k]));
}

function languageProfileOutdated(w) {
if (!window.PINN_I18N || !w) return false;
return !(typeof w.language === 'string' && PINN_I18N.find(w.language));
}
let regionReloading = false;

function savePersonalDesign() {
if (!currentUser()) return;
personalDesign = { values: designValuesNew(currentDesignValues()), revision: Date.now() };
writeDesignCache(true);
clearTimeout(personalDesignSaveTimer);
personalDesignSaveTimer = setTimeout(pushPersonalDesign, 600);
}
async function pushPersonalDesign() {
if (!currentUser() || !navigator.onLine) return;
const sent = personalDesign;
try {
const res = await apiFetch('/api/pinn/design', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(sent),
});
if (res.status === 404) return; 
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error) return; 
if (body.applied === false && body.design && body.design.values) {
personalDesign = { values: designValuesNew(body.design.values), revision: Number(body.design.revision) || 0 };
writeDesignCache(false);
applyPersonalDesign();
return;
}
if (personalDesign === sent) writeDesignCache(false);
} catch (e) {   }
}
async function loadPersonalDesign(localPending) {
if (!navigator.onLine) return;
const uid = personalDesignLoadedFor;
try {
const res = await apiFetch('/api/pinn/design', { cache: 'no-store' });
if (!res.ok) return;
const body = await res.json().catch(() => ({}));
const remote = body && body.design;
if (!remote || !remote.values || typeof remote.values !== 'object') return;
if (uid !== personalDesignLoadedFor) return; 
const remoteStand = Number(remote.revision) || 0;
const localStand = Number(personalDesign.revision) || 0;
if (localPending && localStand > remoteStand) { pushPersonalDesign(); return; }
if (remoteStand >= localStand) {
personalDesign = { values: designValuesNew(remote.values), revision: remoteStand };
writeDesignCache(false);
applyPersonalDesign();


if (!regionReloading && (regionProfileOutdated(remote.values) || languageProfileOutdated(remote.values))) savePersonalDesign();
} else {
pushPersonalDesign();
}
} catch (e) {   }
}
window.addEventListener('online', () => {
const c = readDesignCache();
if (c && c.pending) pushPersonalDesign();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('design');

;
/* js/langsettings.js */




function pinnLangCode() {
return (window.PINN_I18N && PINN_I18N.stored()) || 'en';
}
let langPendingCode = '';
let regionPending = null;
function renderLanguageSettings() {
const btn = document.getElementById('langDdBtn');
if (!btn || !window.PINN_LANGUAGES) return;

const langs = window.PINN_I18N && PINN_I18N.available ? PINN_I18N.available() : window.PINN_LANGUAGES;
if (!langPendingCode || !langs.some(l => l.code === langPendingCode)) langPendingCode = (window.PINN_I18N && PINN_I18N.current) || 'en';
const sel = langs.find(l => l.code === langPendingCode) || langs[0];
document.getElementById('langDdFlag').innerHTML = sel.flag;
document.getElementById('langDdName').textContent = sel.name;
const list = document.getElementById('langDdList');
list.innerHTML = langs.map(l => `<button type="button" role="option" class="lang-dd-opt${l.code === sel.code ? ' sel' : ''}" data-lang="${l.code}" aria-selected="${l.code === sel.code}">`
+ `<span class="lang-flag">${l.flag}</span><span>${escapeHtml(l.name)}</span><span class="lang-dd-check">✓</span></button>`).join('');
}
function renderRegionSettings() {
const R = window.PINN_REGION;
const cSel = document.getElementById('regionCountrySelect');
if (!R || !cSel) return;
if (!regionPending) regionPending = R.stored();
const p = regionPending;

const countries = R.COUNTRIES.map(r => ({ code: r[0], name: R.countryName(r[0]) }))
.sort((a, b) => a.name.localeCompare(b.name, (window.PINN_I18N && PINN_I18N.language.locale) || undefined));
cSel.innerHTML = countries.map(c => `<option value="${c.code}">${escapeHtml((R.flag(c.code) + ' ' + c.name).trim())}</option>`).join('');
cSel.value = p.country;

const row = R.country(p.country);
const autoCur = row ? row[2] : R.currency;
const curLabel = c => `${c} · ${R.currencyName(c)}`;
const wSel = document.getElementById('regionCurrencySelect');
wSel.innerHTML = `<option value="auto">${escapeHtml(tk('settings.region.automatic') + ' – ' + curLabel(autoCur))}</option>`
+ R.CURRENCIES.map(c => `<option value="${c}">${escapeHtml(curLabel(c))}</option>`).join('');
wSel.value = p.currency;

const fSel = document.getElementById('regionFormatSelect');
fSel.innerHTML = `<option value="auto">${escapeHtml(tk('settings.region.automaticCountry') + ' – ' + R.numSample(p.country))}</option>`
+ Object.keys(R.FORMATS).map(k => `<option value="${k}">${escapeHtml(R.FORMATS[k].sample)}</option>`).join('');
fSel.value = p.numbers;

const tSel = document.getElementById('regionTempSelect');
if (tSel) {
const autoF = R.FAHRENHEIT && R.FAHRENHEIT.includes(p.country);
const unitLabel = u => tk(u === 'F' ? 'settings.region.fahrenheit' : 'settings.region.celsius');
tSel.innerHTML = `<option value="auto">${escapeHtml(tk('settings.region.automaticCountry') + ' – ' + unitLabel(autoF ? 'F' : 'C'))}</option>`
+ ['C', 'F'].map(u => `<option value="${u}">${escapeHtml(unitLabel(u))}</option>`).join('');
tSel.value = p.temperature || 'auto';
}

const lSel = document.getElementById('regionLenSelect');
if (lSel) {
const autoI = R.IMPERIAL && R.IMPERIAL.includes(p.country);
const lenLabel = u => tk(u === 'imperial' ? 'settings.region.imperial' : 'settings.region.metric');
lSel.innerHTML = `<option value="auto">${escapeHtml(tk('settings.region.automaticCountry') + ' – ' + lenLabel(autoI ? 'imperial' : 'metric'))}</option>`
+ ['metric', 'imperial'].map(u => `<option value="${u}">${escapeHtml(lenLabel(u))}</option>`).join('');
lSel.value = p.length || 'auto';
}

const mSel = document.getElementById('regionMassSelect');
if (mSel) {
const autoM = R.MASS_US && R.MASS_US.includes(p.country) ? 'us' : (R.MASS_UK && R.MASS_UK.includes(p.country) ? 'uk' : 'metric');
const massLabel = u => tk('settings.region.mass.' + u);
mSel.innerHTML = `<option value="auto">${escapeHtml(tk('settings.region.automaticCountry') + ' – ' + massLabel(autoM))}</option>`
+ ['metric', 'us', 'uk'].map(u => `<option value="${u}">${escapeHtml(massLabel(u))}</option>`).join('');
mSel.value = p.mass || 'auto';
}
renderRegionPreview();
}
function renderRegionPreview() {
const R = window.PINN_REGION;
const box = document.getElementById('regionPreview');
if (!R || !box || !regionPending) return;
const pv = R.preview(regionPending);
const n = pv.emergency;
const call = (ic, label, nr) => `<span class="rp-call"><span>${ic}</span>${escapeHtml(tk(label))} <b>${escapeHtml(nr)}</b></span>`;
const calls = [];
if (n.police === n.rescue && n.rescue === n.fire) calls.push(call('🆘', 'emergency.call', n.police));
else {
calls.push(call('🚓', 'emergency.police', n.police));
if (n.rescue === n.fire) calls.push(call('🚑', 'emergency.ambulanceFire', n.rescue));
else { calls.push(call('🚑', 'emergency.ambulance', n.rescue)); calls.push(call('🚒', 'emergency.fire', n.fire)); }
}
if (n.general && ![n.police, n.rescue, n.fire].includes(n.general)) calls.push(call('🆘', 'emergency.general', n.general));
box.innerHTML = `
    <div class="rp-k">${escapeHtml(tk('settings.region.example'))}</div>
    <div class="rp-money">${escapeHtml(pv.money)} · 🌡️ ${escapeHtml(String(R.temp(21, pv.tempUnit)) + (pv.tempUnit === 'F' ? ' °F' : ' °C'))}</div>
    <div class="rp-k mt-3">${escapeHtml(tk('settings.region.emergencyNumbers'))} · ${escapeHtml((R.flag(pv.row[0]) + ' ' + R.countryName(pv.row[0])).trim())}</div>
    <div class="rp-calls">${calls.join('')}</div>
    <p class="rp-note">${escapeHtml(tk('settings.region.appliesTo'))}</p>`;
}
function setLanguageDropdown(open) {
const dd = document.getElementById('langDropdown');
if (!dd) return;
dd.classList.toggle('open', open);
document.getElementById('langDdList').classList.toggle('hidden', !open);
document.getElementById('langDdBtn').setAttribute('aria-expanded', open ? 'true' : 'false');
}
function initLanguageSettings() {
const btn = document.getElementById('langDdBtn');
if (!btn) return;
renderLanguageSettings();
renderRegionSettings();
btn.addEventListener('click', (e) => {
e.stopPropagation();
setLanguageDropdown(document.getElementById('langDdList').classList.contains('hidden'));
});
document.getElementById('langDdList').addEventListener('click', (e) => {
const opt = e.target.closest('[data-lang]');
if (!opt) return;
e.stopPropagation();
langPendingCode = opt.dataset.lang;
document.getElementById('langStatus').textContent = '';
renderLanguageSettings();
setLanguageDropdown(false);
});
document.addEventListener('click', (e) => { if (!e.target.closest('#langDropdown')) setLanguageDropdown(false); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setLanguageDropdown(false); });

document.getElementById('regionCountrySelect').addEventListener('change', (e) => {
if (!regionPending) regionPending = PINN_REGION.stored();
regionPending.country = e.target.value;
document.getElementById('langStatus').textContent = '';
renderRegionSettings();
});
document.getElementById('regionCurrencySelect').addEventListener('change', (e) => {
if (!regionPending) regionPending = PINN_REGION.stored();
regionPending.currency = e.target.value;
document.getElementById('langStatus').textContent = '';
renderRegionPreview();
});
document.getElementById('regionFormatSelect').addEventListener('change', (e) => {
if (!regionPending) regionPending = PINN_REGION.stored();
regionPending.numbers = e.target.value;
document.getElementById('langStatus').textContent = '';
renderRegionPreview();
});
document.getElementById('regionTempSelect').addEventListener('change', (e) => {
if (!regionPending) regionPending = PINN_REGION.stored();
regionPending.temperature = e.target.value;
document.getElementById('langStatus').textContent = '';
renderRegionPreview();
});
document.getElementById('regionLenSelect').addEventListener('change', (e) => {
if (!regionPending) regionPending = PINN_REGION.stored();
regionPending.length = e.target.value;
document.getElementById('langStatus').textContent = '';
renderRegionPreview();
});
document.getElementById('regionMassSelect').addEventListener('change', (e) => {
if (!regionPending) regionPending = PINN_REGION.stored();
regionPending.mass = e.target.value;
document.getElementById('langStatus').textContent = '';
renderRegionPreview();
});
document.getElementById('langSaveBtn').addEventListener('click', async () => {
const status = document.getElementById('langStatus');
const code = langPendingCode;
if (!window.PINN_I18N || !PINN_I18N.find(code)) return;
const langChanged = code !== PINN_I18N.current;
const regionChanged = window.PINN_REGION && regionPending ? PINN_REGION.save(regionPending) : false;
if (!langChanged && !regionChanged) { status.textContent = tk('settings.region.alreadyActive'); return; }
PINN_I18N.switchTo(code, true); 
status.textContent = tk('settings.region.savedReloading');
if (currentUser()) {
personalDesign = { values: designValuesNew(currentDesignValues()), revision: Date.now() };
writeDesignCache(true);
clearTimeout(personalDesignSaveTimer);

try { await Promise.race([pushPersonalDesign(), new Promise(r => setTimeout(r, 3000))]); } catch (e) {   }
}
try { sessionStorage.removeItem('pinn.language.reload'); sessionStorage.removeItem('pinn.region.reload'); } catch (e) {   }
location.reload();
});
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('langsettings');

;
/* js/standardnames.js */



const STD_NAME_KEYS = {
'Fr\u00fchst\u00fcck': 'std.recipeCat.breakfast',
'Mittagessen': 'std.recipeCat.lunch',
'Abendessen': 'std.recipeCat.dinner',
'Warme Speisen': 'std.recipeCat.hotDishes',
'Kalte Speisen': 'std.recipeCat.coldDishes',
'Kuchen & S\u00fc\u00dfes': 'std.recipeCat.cakesSweets',
'Snacks': 'std.recipeCat.snacks',
'Getr\u00e4nke': 'std.recipeCat.drinks',
'Lebensmittel': 'std.finCat.groceries',
'Drogerie': 'std.finCat.drugstore',
'Baumarkt': 'std.finCat.diy',
'Haushalt & Wohnen': 'std.finCat.household',
'Kleidung': 'std.finCat.clothing',
'Gesundheit': 'std.finCat.health',
'Auto & Mobilit\u00e4t': 'std.finCat.transport',
'Essen gehen': 'std.finCat.diningOut',
'Freizeit': 'std.finCat.leisure',
'Kinder': 'std.finCat.children',
'Geschenke': 'std.finCat.gifts',
'Abos & Vertr\u00e4ge': 'std.finCat.subscriptions',
'Versicherungen': 'std.finCat.insurance',
'Sparen': 'std.finCat.savings',
'Einnahmen': 'std.finCat.income',
'Sonstiges': 'std.finCat.other',
'Strom & Gas': 'std.contractCat.energy',
'Internet & Telefon': 'std.contractCat.internet',
'Handy': 'std.contractCat.mobile',
'Streaming & Abos': 'std.contractCat.streaming',
'Wohnen': 'std.contractCat.housing',
'Sport & Freizeit': 'std.contractCat.leisure',
'Kredite & Finanzierung': 'std.contractCat.loans',
'Zeitung & Magazine': 'std.contractCat.press',
'Steuern & Abgaben': 'std.contractCat.taxes',
'Sonstige': 'std.contractCat.other',
'Obst & Gem\u00fcse': 'std.pantryCat.fruitVeg',
'Milch & K\u00e4se': 'std.pantryCat.dairy',
'Fleisch & Fisch': 'std.pantryCat.meatFish',
'Brot & Backwaren': 'std.pantryCat.bread',
'Nudeln, Reis & Co.': 'std.pantryCat.pastaRice',
'Konserven': 'std.pantryCat.canned',
'Backen': 'std.pantryCat.baking',
'Gew\u00fcrze & \u00d6le': 'std.pantryCat.spices',
'S\u00fc\u00dfes & Snacks': 'std.pantryCat.sweets',
'Tiefk\u00fchl': 'std.pantryCat.frozen',
'Drogerie & Hygiene': 'std.pantryCat.toiletries',
'Haushalt & Putzen': 'std.pantryCat.household',
'K\u00fchlschrank': 'std.place.fridge',
'Gefrierschrank': 'std.place.freezer',
'Vorratsschrank': 'std.place.cupboard',
'Keller': 'std.place.cellar',
'Bad': 'std.place.bathroom',
'Kaufbelege & Garantie': 'std.docCat.purchases',
'Ausweise & Urkunden': 'std.docCat.ids',
'Wohnen & Nebenkosten': 'std.docCat.housing',
'Auto & Fahrzeuge': 'std.docCat.vehicles',
'Arbeit & Gehalt': 'std.docCat.work',
'Steuern & Beh\u00f6rden': 'std.docCat.taxes',
'Bank & Finanzen': 'std.docCat.bank',
'Schule & Zeugnisse': 'std.docCat.school',
'Bedienungsanleitungen': 'std.docCat.manuals',
'Haustiere': 'std.docCat.pets',
'Backofen': 'std.tool.oven',
'Mixer': 'std.tool.blender',
'K\u00fcchenmaschine': 'std.tool.foodProcessor',
'Thermomix': 'std.tool.thermomix',
'Hei\u00dfluftfritteuse': 'std.tool.airfryer',
'Grill': 'std.tool.grill',
'Reinigung': 'std.cleanCat.cleaning',
'Aufr\u00e4umen': 'std.cleanCat.tidying',
'Restm\u00fcll': 'std.waste.general',
'Biom\u00fcll': 'std.waste.organic',
'Papierm\u00fcll': 'std.waste.paper',
'Gelber Sack': 'std.waste.recycling',
'Altglas': 'std.waste.glass',
'Haushaltskasse': 'std.misc.householdFund',
'Kasse': 'std.misc.fund',
'Rezepte Familie': 'std.misc.recipePool',
'Unbekannt': 'std.misc.unknown',
'M\u00fcll': 'std.misc.waste',
'Mama': 'std.role.mum',
'Papa': 'std.role.dad',
'Kind': 'std.role.child',
'Oma': 'std.role.grandma',
'Opa': 'std.role.grandpa',
};


const STD_NAME_KEYS_EN = {

'Breakfast': 'std.recipeCat.breakfast',
'Lunch': 'std.recipeCat.lunch',
'Dinner': 'std.recipeCat.dinner',
'Hot dishes': 'std.recipeCat.hotDishes',
'Cold dishes': 'std.recipeCat.coldDishes',
'Cakes & sweets': 'std.recipeCat.cakesSweets',
'Snacks': 'std.recipeCat.snacks',
'Drinks': 'std.recipeCat.drinks',

'Groceries': 'std.finCat.groceries',
'Drugstore': 'std.finCat.drugstore',
'DIY store': 'std.finCat.diy',
'Household & living': 'std.finCat.household',
'Clothing': 'std.finCat.clothing',
'Health': 'std.finCat.health',
'Car & mobility': 'std.finCat.transport',
'Eating out': 'std.finCat.diningOut',
'Leisure': 'std.finCat.leisure',
'Children': 'std.finCat.children',
'Gifts': 'std.finCat.gifts',
'Subscriptions & contracts': 'std.finCat.subscriptions',
'Insurance': 'std.finCat.insurance',
'Savings': 'std.finCat.savings',
'Income': 'std.finCat.income',
'Other': 'std.finCat.other',

'Electricity & gas': 'std.contractCat.energy',
'Internet & phone': 'std.contractCat.internet',
'Mobile phone': 'std.contractCat.mobile',
'Streaming & subscriptions': 'std.contractCat.streaming',
'Housing': 'std.contractCat.housing',
'Sport & leisure': 'std.contractCat.leisure',
'Loans & financing': 'std.contractCat.loans',
'Newspapers & magazines': 'std.contractCat.press',
'Taxes & charges': 'std.contractCat.taxes',

'Fruit & vegetables': 'std.pantryCat.fruitVeg',
'Milk & cheese': 'std.pantryCat.dairy',
'Meat & fish': 'std.pantryCat.meatFish',
'Bread & baked goods': 'std.pantryCat.bread',
'Pasta, rice & co.': 'std.pantryCat.pastaRice',
'Canned food': 'std.pantryCat.canned',
'Baking': 'std.pantryCat.baking',
'Spices & oils': 'std.pantryCat.spices',
'Sweets & snacks': 'std.pantryCat.sweets',
'Frozen': 'std.pantryCat.frozen',
'Drugstore & hygiene': 'std.pantryCat.toiletries',
'Household & cleaning': 'std.pantryCat.household',
'Fridge': 'std.place.fridge',
'Freezer': 'std.place.freezer',
'Pantry cupboard': 'std.place.cupboard',
'Cellar': 'std.place.cellar',
'Bathroom': 'std.place.bathroom',

'Oven': 'std.tool.oven',
'Blender': 'std.tool.blender',
'Food processor': 'std.tool.foodProcessor',
'Thermomix': 'std.tool.thermomix',
'Air fryer': 'std.tool.airfryer',
'Grill': 'std.tool.grill',
'General waste': 'std.waste.general',
'Organic waste': 'std.waste.organic',
'Paper waste': 'std.waste.paper',
'Recycling bag': 'std.waste.recycling',
'Waste glass': 'std.waste.glass',
'Cleaning': 'std.cleanCat.cleaning',
'Household fund': 'std.misc.householdFund',
'Fund': 'std.misc.fund',
'Family': 'app.family',
'Unknown': 'std.misc.unknown',
'Waste': 'std.misc.waste',
};
STD_NAME_KEYS['Familie'] = 'app.family';

const STD_UNIT_KEYS = {
'st\u00fcck': 'std.unit.piece',
'dose': 'std.unit.can',
'dosen': 'std.unit.can',
'packung': 'std.unit.pack',
'packungen': 'std.unit.pack',
'flasche': 'std.unit.bottle',
'flaschen': 'std.unit.bottle',
'kiste': 'std.unit.crate',
'kisten': 'std.unit.crate',
'rolle': 'std.unit.roll',
'rollen': 'std.unit.roll',
'tube': 'std.unit.tube',
'tuben': 'std.unit.tube',
'glas': 'std.unit.jar',
'gl\u00e4ser': 'std.unit.jar',
't\u00fcte': 'std.unit.bag',
't\u00fcten': 'std.unit.bag',
'tafel': 'std.unit.slab',
'tafeln': 'std.unit.slab',
'schachtel': 'std.unit.box',
'schachteln': 'std.unit.box',
'beutel': 'std.unit.pouch',
'becher': 'std.unit.tub',
'spray': 'std.unit.spray',
'sprays': 'std.unit.spray',
'spr\u00fchflasche': 'std.unit.sprayBottle',
'spr\u00fchflaschen': 'std.unit.sprayBottle',
'paket': 'std.unit.package',
'pakete': 'std.unit.package',
'karton': 'std.unit.carton',
'kartons': 'std.unit.carton',
'sack': 'std.unit.sack',
's\u00e4cke': 'std.unit.sack',
'netz': 'std.unit.net',
'netze': 'std.unit.net',
'bund': 'std.unit.bunch',
'kopf': 'std.unit.head',
'k\u00f6pfe': 'std.unit.head',
'zehe': 'std.unit.clove',
'zehen': 'std.unit.clove',
'scheibe': 'std.unit.slice',
'scheiben': 'std.unit.slice',
'stange': 'std.unit.stick',
'stangen': 'std.unit.stick',
'kanister': 'std.unit.canister',
'eimer': 'std.unit.bucket',
'riegel': 'std.unit.bar',
'kapsel': 'std.unit.capsule',
'kapseln': 'std.unit.capsule',
'tablette': 'std.unit.tablet',
'tabletten': 'std.unit.tablet',
'portion': 'std.unit.portion',
'portionen': 'std.unit.portion',
'p\u00e4ckchen': 'std.unit.sachet',
};
function stdLangIsGerman() { return !window.PINN_I18N || PINN_I18N.current === 'de'; }

function stdKeyText(key, vals) { return window.PINN_I18N && PINN_I18N.has && PINN_I18N.has(key) ? tk(key, vals) : ''; }


function stdNameKey(name, onlyEn) {
if (Object.prototype.hasOwnProperty.call(STD_NAME_KEYS_EN, name)) return STD_NAME_KEYS_EN[name];
if (onlyEn) return '';
return Object.prototype.hasOwnProperty.call(STD_NAME_KEYS, name) ? STD_NAME_KEYS[name] : '';
}
function stdNameOnly(name, onlyEn) {
const key = stdNameKey(name, onlyEn);
return key ? (stdKeyText(key) || null) : null;
}


function stdTaskTitle(t, onlyEn) {
const w = PINN_TEXTKERN.taskTitle.parseWaste(t);
if (w && !(onlyEn && w.former)) {
const out = stdKeyText('std.task.takeOut', { waste: stdNameOnly(w.label) || w.label, room: w.room ? (stdNameOnly(w.room, onlyEn) || w.room) : (stdKeyText('std.misc.unknown') || '') });
return out ? w.icon + ' ' + out : null;
}
const m = /^([^:]{2,40}): (.+)$/.exec(t);
if (m) {
const key = stdNameKey(m[1], onlyEn);
const cat = key ? stdKeyText(key) : '';
if (cat && /^std\.cleanCat\./.test(key)) return cat + ': ' + (stdNameOnly(m[2], onlyEn) || m[2]);
}
return null;
}


function i18nT(s) {
if (typeof s !== 'string' || !s) return s;
const onlyEn = stdLangIsGerman();
const core = s.trim();
if (!core) return s;
const out = stdNameOnly(core, onlyEn) || stdTaskTitle(core, onlyEn);
if (!out) return s;
return s.slice(0, s.indexOf(core)) + out + s.slice(s.indexOf(core) + core.length);
}

function stdUnit(unit, n) {
if (stdLangIsGerman()) return '';
const key = STD_UNIT_KEYS[String(unit || '').trim().toLowerCase()];
return key ? stdKeyText(key, { n: Number(n) }) : '';
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('standardnames');

;
/* js/overview.js */




const OVERVIEW_TILES = [
{ id: 'quick', icon: '✍️', get label() { return tk('quick.title'); }, get hint() { return tk('overview.tileHint.quick'); }, big: false }, 
{ id: 'weather', icon: '🌤️', get label() { return tk('overview.tile.weather'); }, get hint() { return tk('overview.tileHint.weather'); }, big: false },
{ id: 'birthdays', icon: '🎂', get label() { return tk('overview.tile.birthdays'); }, get hint() { return tk('overview.tileHint.birthdays'); }, big: false },
{ id: 'family', get icon() { return PINN_I18N.famIcon(); }, get label() { return tk('overview.tile.members'); }, get hint() { return tk('overview.tileHint.members'); }, big: false },
{ id: 'shortcuts', icon: '⚡', get label() { return tk('overview.tile.shortcuts'); }, get hint() { return tk('overview.tileHint.shortcuts'); }, big: false },
{ id: 'contracts', icon: '📄', get label() { return tk('overview.tile.contracts'); }, get hint() { return tk('overview.tileHint.contracts'); }, big: false },
{ id: 'calendar', icon: '📅', get label() { return tk('overview.tile.calendar'); }, get hint() { return tk('overview.tileHint.calendar'); }, big: true },
{ id: 'meals', icon: '🍽️', get label() { return tk('overview.tile.meals'); }, get hint() { return tk('overview.tileHint.meals'); }, big: true },
{ id: 'tasks', icon: '✅', get label() { return tk('overview.tile.tasks'); }, get hint() { return tk('overview.tileHint.tasks'); }, big: true },

];
const OVERVIEW_DEFAULT_ORDER = OVERVIEW_TILES.map(t => t.id);
const OVERVIEW_SECTION_IDS = {
calendar: 'calendarSection', meals: 'recipeSection', tasks: 'taskSection',
weather: 'weatherTileSection', birthdays: 'birthdayTileSection', contracts: 'contractTileSection',
family: 'familyTileSection', shortcuts: 'shortcutsTileSection', quick: 'quickTileSection',
};
const OVERVIEW_BDAY_DAY_OPTIONS = [7, 14, 30, 60];
let overviewOrder = OVERVIEW_DEFAULT_ORDER.slice();
let overviewHidden = [];
let overviewBdayDays = 14;
let overviewBdayOnlyUpcoming = true;

var overviewBdayHidden = new Set();

var overviewVtHidden = new Set();
let lastOverviewTileKey = '';
let overviewGridColumns = '';
let overviewCalendarSide = ''; 

function overviewSideColumn(mainGrid) {
let el = document.getElementById('ovSideCol');
if (!el) {
el = document.createElement('div');
el.id = 'ovSideCol';
el.className = 'hidden min-h-0 min-w-0 flex flex-col overflow-y-auto';
mainGrid.appendChild(el);
}
return el;
}



function overviewUndock() {
const mainGrid = document.getElementById('mainGrid');
const sideCol = document.getElementById('ovSideCol');
if (!mainGrid || !sideCol) return;
Array.from(sideCol.children).forEach(sec => {
sec.classList.remove('ov-side-tile', 'ov-side-big');
mainGrid.appendChild(sec);
});
sideCol.classList.add('hidden');
sideCol.style.gridColumn = '';
sideCol.style.gridRow = '';
}
function overviewTile(id) { return OVERVIEW_TILES.find(t => t.id === id); }
function overviewSection(id) { return document.getElementById(OVERVIEW_SECTION_IDS[id]); }
function applyOverviewPrefs(w) {
const known = OVERVIEW_DEFAULT_ORDER;


const keep = id => known.includes(id) || /^[a-z][a-z0-9]{1,23}(\.[a-z][a-z0-9]{0,20})?$/.test(String(id));
const order = Array.isArray(w.ovOrder) ? w.ovOrder.filter((id, i, a) => keep(id) && a.indexOf(id) === i) : [];

known.forEach(id => {
if (!order.includes(id)) order.splice(Math.min(known.indexOf(id), order.length), 0, id);
});
overviewOrder = order;
overviewHidden = Array.isArray(w.ovHidden) ? w.ovHidden.filter((id, i, a) => keep(id) && a.indexOf(id) === i) : [];
if (overviewHidden.length >= known.length) overviewHidden = [];
overviewBdayDays = OVERVIEW_BDAY_DAY_OPTIONS.includes(w.ovBdayDays) ? w.ovBdayDays : 14;
overviewBdayOnlyUpcoming = typeof w.ovBdayOnlyUpcoming === 'boolean' ? w.ovBdayOnlyUpcoming : true;
overviewBdayHidden = bdayUnpackHidden(w.ovBdayHidden);
overviewVtHidden = bdayUnpackHidden(w.ovVtHidden);

try { kzApplyPrefs(w.ovShortcuts, w.ovShortcutsSet === true); kzApplyLayout({ phone: w.ovShortcutsRowsPhone, tablet: w.ovShortcutsRowsTablet }); } catch (e) {   }
}

const OVERVIEW_LOCK_KEYS = {
calendar: 'calendar', meals: 'recipes', tasks: 'tasks', birthdays: 'family', contracts: ['finance', 'finance:contracts'],
family: ['family', 'family:location'],
};

function overviewTileAvailable(id) {
if (typeof paIsAddonTile === 'function' && paIsAddonTile(id)) return typeof paTileAvailable === 'function' && paTileAvailable(id); 
if (!overviewTile(id)) return false; 
if (typeof mlsHidden === 'function' && mlsHidden(OVERVIEW_LOCK_KEYS[id])) return false;
if (id === 'calendar') return !isCalendarHiddenForGuest();
if (id === 'quick') { try { return quickTileAvailable(); } catch (e) { return false; } }
if (id === 'birthdays') {
if (isCurrentUserGuest()) return false;
if (overviewBdayOnlyUpcoming) return visibleUpcomingBirthdays(overviewBdayDays).length > 0;
}
if (id === 'contracts') {

try { return !isCurrentUserGuest() && isViewAllowed('finance') && !!finance && vtTileList().length > 0; } catch (e) { return false; }
}
if (id === 'family') return !isCurrentUserGuest() && members.length > 0;

if (id === 'shortcuts') { try { return kzTileAvailable(); } catch (e) { return false; } }
return true;
}
function visibleOverviewTiles() {
let v = overviewOrder.filter(id => !overviewHidden.includes(id) && overviewTileAvailable(id));

if (!isMobile()) v = v.filter(id => id !== 'weather');
if (!v.length) v = ['calendar', 'meals', 'tasks'].filter(overviewTileAvailable);
return v;
}

function applyOverviewLayout() {
const mainGrid = document.getElementById('mainGrid');
const calendarModeToggle = document.getElementById('calendarModeToggle');
const visible = visibleOverviewTiles();
lastOverviewCalendarHidden = isCalendarHiddenForGuest();
lastOverviewTileKey = visible.join(',');
OVERVIEW_DEFAULT_ORDER.forEach(id => {
const sec = overviewSection(id);
if (!sec) return;
sec.classList.toggle('hidden', !visible.includes(id));
sec.style.order = '';
sec.style.flex = '';
sec.style.height = '';
sec.style.gridColumn = '';
sec.style.gridRow = '';
sec.classList.remove('shrink-0', 'border-t', 'border-l', 'border-r', 'ov-side-tile', 'ov-side-big');

if (sec.parentNode !== mainGrid) mainGrid.appendChild(sec);
});
const sideCol = overviewSideColumn(mainGrid);
sideCol.classList.add('hidden');
sideCol.style.gridColumn = '';
sideCol.style.gridRow = '';
mainGrid.classList.remove('grid-cols-1', 'lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.style.gridTemplateRows = '';
mainGrid.style.gridTemplateColumns = '';
overviewGridColumns = '';
overviewCalendarSide = '';
const hasCalendar = visible.includes('calendar');

calendarModeToggle.classList.add('hidden');
calendarModeToggle.classList.remove('flex');
const isBig = id => !!(overviewTile(id) && overviewTile(id).big);
const rowSize = id => isBig(id) ? 'minmax(0, 1fr)' : 'auto';
if (isMobile() || isPortraitOrientation()) {

mainGrid.classList.remove('grid');
mainGrid.classList.add('flex', 'flex-col', 'overflow-y-auto');
visible.forEach((id, i) => {
const sec = overviewSection(id);
sec.style.order = String(i + 1);
sec.style.flex = '0 0 auto';
sec.classList.add('shrink-0');
if (id === 'calendar') sec.style.height = '65vh'; 
if (i > 0) sec.classList.add('border-t');
});
} else {
mainGrid.classList.remove('flex', 'flex-col', 'overflow-y-auto');
mainGrid.classList.add('grid');
const others = visible.filter(id => id !== 'calendar');
if (hasCalendar && others.some(isBig)) {

const calLeft = visible.filter(isBig)[0] === 'calendar';
overviewCalendarSide = calLeft ? 'links' : 'rechts';
overviewGridColumns = calLeft ? '1.3fr minmax(0, 1fr)' : 'minmax(0, 1fr) 1.3fr';
mainGrid.style.gridTemplateColumns = overviewGridColumns;


mainGrid.style.gridTemplateRows = 'minmax(0, 1fr)';
const cal = overviewSection('calendar');
cal.style.gridColumn = calLeft ? '1' : '2';
cal.style.gridRow = '1';
cal.classList.add(calLeft ? 'border-r' : 'border-l');
sideCol.classList.remove('hidden');
sideCol.style.gridColumn = calLeft ? '2' : '1';
sideCol.style.gridRow = '1';
sideCol.scrollTop = 0;
others.forEach((id, i) => {
const sec = overviewSection(id);
sideCol.appendChild(sec);
sec.classList.add('ov-side-tile', 'shrink-0');
if (isBig(id)) sec.classList.add('ov-side-big');
if (i > 0) sec.classList.add('border-t');
});
} else {

overviewGridColumns = 'minmax(0, 1fr)';
mainGrid.style.gridTemplateColumns = overviewGridColumns;
mainGrid.style.gridTemplateRows = visible.map(rowSize).join(' ');
visible.forEach((id, i) => {
const sec = overviewSection(id);
sec.style.gridColumn = '1';
sec.style.gridRow = String(i + 1);
if (i > 0) sec.classList.add('border-t');
});
}
}
if (hasCalendar) calendarMode = calViewMemory('overview').mode;
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === calendarMode));


try { applyOverviewCalendarHeight(); } catch (e) {   }
try { renderHeaderWeather(); } catch (e) {   }


if (typeof paRenderTiles === 'function') { try { paRenderTiles(); } catch (e) {   } }
}


function refreshOverviewTiles() {
try {
renderQuickTile();
renderWeatherTile();
renderBirthdayTile();
renderFamilyTile();
renderContractTile();
renderShortcutsTile();
if (typeof paRenderTiles === 'function') paRenderTiles();
if (currentView !== 'overview' || !familyRecordId || recipeDetailOpenedFromOverview) return;
if (visibleOverviewTiles().join(',') === lastOverviewTileKey) return;
const prevMode = calendarMode;
applyOverviewLayout();
applyMealCardLayout();
if (calendarMode !== prevMode) renderCalendar();
} catch (e) {   }
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('overview');

;
/* js/familytile.js */




var OFS_POLL_MS = 60 * 1000;
var OFS_POLL_QUIET_MS = 5 * 60 * 1000;
var ofsPollTimer = null;
var ofsTicking = false;
var ofsNoServer = false;
var ofsOpenId = '';
var ofsPressTimer = null;
var ofsPressFired = false;
function ofsTileVisible() {
const s = document.getElementById('familyTileSection');
return currentView === 'overview' && !!s && !s.classList.contains('hidden');
}

function ofsEnsureStatus() {
if (famLocationAllowed()) paCall('location.cached');
}
function ofsBirthday(m) {
const p = m ? famPass(m.id) : null;
const mm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String((p && p.birth) || ''));
if (!mm) return null;
const today = new Date(); today.setHours(0, 0, 0, 0);
let next = birthdayInYear(today.getFullYear(), Number(mm[2]), Number(mm[3]));
if (next < today) next = birthdayInYear(today.getFullYear() + 1, Number(mm[2]), Number(mm[3]));
const diff = Math.round((next - today) / 86400000);
const age = next.getFullYear() - Number(mm[1]);
return { diff, today: diff === 0, age: age > 0 && age < 130 ? age : null };
}

function ofsKidProgress(m) {
if (kidPageAddonTakes(m.id)) return null; 
if (!kidPageAvailable(m)) return null;
try {
const cfg = normalizeKidConfig(m.kid);
const now = new Date();
const list = kidTasksForPeriod(cfg, kidCurrentPeriod(cfg, now));
if (!list.length) return { total: 0, done: 0 };
const today = isoDate(now);
return { total: list.length, done: list.filter(t => kidIsDone(m, t.id, today)).length };
} catch (e) { return null; }
}

function ofsStars(m) {
try {
if (!kidStarsOn(m) || !kidsAddonOn()) return null;
const today = isoDate(new Date());
const todayValue = kidStarLog(m).filter(e => e.d === today && !kidStarIs(e, 'k', 'starKind', 'exchange') && !kidStarIs(e, 's', 'starState', 'declined')).reduce((s, e) => s + (Number(e.n) || 0), 0);
return { balance: kidStarBalance(m), today: todayValue, pending: kidStarPending(m).length };
} catch (e) { return null; }
}

function ofsIso(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function ofsSchool(m) {
if (!paHas('school.homeworkOf')) return null;
try {
const today = isoDate(new Date());
const soon = addDaysToDateStr(today, 2);
const hw = (paCall('school.homeworkOf', m.id) || []).filter(h => !h.done).sort((a, b) => String(a.due || '9999').localeCompare(String(b.due || '9999')));
const letters = (paCall('school.lettersOf', m.id) || []).filter(l => !l.done).sort((a, b) => String(a.deadline || '9999').localeCompare(String(b.deadline || '9999')));
const urgentLetters = letters.filter(l => ofsIso(l.deadline) && l.deadline <= soon);
const lateHw = hw.filter(h => ofsIso(h.due) && h.due <= addDaysToDateStr(today, 1));
if (!hw.length && !letters.length) return null;
return { hw, letters, urgentLetters, lateHw };
} catch (e) { return null; }
}
function ofsState(m) {
const st = { g: null, live: false, place: null, low: false, sos: null, hw: null, soon: null, bday: ofsBirthday(m), kid: ofsKidProgress(m), stars: ofsStars(m), school: ofsSchool(m) };
try { st.sos = sosActiveFor(m.id); } catch (e) { st.sos = null; }

if (famLocationAllowed()) {
const loc = paCall('location.memberState', m);
if (loc && typeof loc === 'object') ['g', 'live', 'place', 'low', 'hw', 'soon'].forEach(k => { if (loc[k] !== undefined) st[k] = loc[k]; });
}
return st;
}
function ofsSubLine(st) {
if (st.sos) return { cls: 'sos', t: '🆘 SOS' };
if (st.soon) return { cls: 'soon', t: '🏠 ' + tk('famTile.almostThere') };
if (st.hw) return { cls: '', t: '🚶 ' + (st.hw.distText ? (tk('famTile.left') + ' ') + st.hw.distText : tk('famTile.wayHome')) };
if (st.bday && st.bday.today) return { cls: 'bday', t: tk('famTile.birthday') };
if (st.live) return { cls: 'live', t: st.place ? st.place.name : tk('loc.statusOnTheWay') };
if (st.bday && st.bday.diff === 1) return { cls: '', t: tk('famTile.tomorrow') };
if (st.bday && st.bday.diff <= 7) return { cls: '', t: '🎁 ' + tk('pet.days2', { days: st.bday.diff }) };
if (st.kid && st.kid.total) return { cls: '', t: st.kid.done + '/' + st.kid.total + ' ✓' };
return null;
}
function renderFamilyTile() {
const body = document.getElementById('familyTileBody');
if (!body) return;
if (!members.length) { body.innerHTML = ''; return; }
ofsEnsureStatus();
const rows = members.map(m => ({ m, st: ofsState(m) }));
const anySub = rows.some(r => ofsSubLine(r.st));
body.innerHTML = `<div class="ov-fam-row">${rows.map(({ m, st }) => {
    const kid = kidPageAvailable(m) && !kidPageAddonTakes(m.id);   // a baby (add-on "Baby") has no tasks: no star
    const sub = ofsSubLine(st);
    const cls = ['ov-fam-item', kid ? 'is-kid' : '', st.sos ? 'is-sos' : '', st.bday && st.bday.today ? 'is-bday' : '', st.soon ? 'is-soon' : (st.hw ? 'is-hw' : '')].filter(Boolean).join(' ');
    let badge = '', badgeCls = '';
    if (st.bday && st.bday.today) badge = '🎂';
    else if (st.soon) badge = '🏠';
    else if (st.hw) badge = '🚶';
    else if (st.low) badge = '🪫';
    else if (st.stars) { badge = '⭐' + st.stars.balance; badgeCls = ' stars'; }
    else if (kid) badge = st.kid && st.kid.total && st.kid.done >= st.kid.total ? '✅' : '⭐';
    let school = '';
    if (st.school && st.school.urgentLetters.length) school = `<span class="ov-fam-school urgent" title="${escapeHtml(tk('famTile.letterWithDeadline'))}">✉️</span>`;
    else if (st.school && st.school.hw.length) school = `<span class="ov-fam-school${st.school.lateHw.length ? ' urgent' : ''}" title="${escapeHtml(tk('famTile.openHomework'))}">📚${st.school.hw.length}</span>`;
    else if (st.school && st.school.letters.length) school = `<span class="ov-fam-school" title="${escapeHtml(tk('famTile.openLetters'))}">✉️</span>`;
    const ring = kid && st.kid && st.kid.total ? `<span class="ov-fam-ring" style="--p:${Math.round(st.kid.done / st.kid.total * 100)}"></span>` : '';
    const title = st.sos ? tk('famTile.openSos') : (kid ? tk('famTile.openKidsPage') : tk('famTile.quickActions'));
    return `<button type="button" class="${cls}" data-mid="${escapeHtml(m.id)}" title="${title}" aria-label="${escapeHtml(memberLabel(m))}">
      <span class="ov-fam-ava-wrap">${ring}<span class="ov-fam-ava" style="border-color:${memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span>${st.live ? ('<span class="ov-fam-live" title="' + escapeHtml(tk('family.liveLocation')) + '"></span>') : ''}${st.place && st.place.emoji ? `<span class="ov-fam-place">${escapeHtml(st.place.emoji)}</span>` : ''}${badge ? `<span class="ov-fam-badge${badgeCls}">${badge}</span>` : ''}${school}</span>
      <span class="ov-fam-name">${escapeHtml(memberLabel(m))}</span>${anySub ? `<span class="ov-fam-sub${sub && sub.cls ? ' ' + sub.cls : ''}">${sub ? escapeHtml(sub.t) : ''}</span>` : ''}
    </button>`;
  }).join('')}${paCall('pets.tileHtml', anySub) || ''}</div>`;
paCall('pets.tileWire', body);
body.querySelectorAll('.ov-fam-item:not(.is-pet)').forEach(b => {
const id = b.dataset.mid;
const startPress = () => {
clearTimeout(ofsPressTimer);
ofsPressFired = false;
ofsPressTimer = setTimeout(() => {
ofsPressFired = true;
try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {   }
ofsOpen(id);
}, 550);
};
const cancelPress = () => clearTimeout(ofsPressTimer);
b.addEventListener('pointerdown', startPress);
b.addEventListener('pointerup', cancelPress);
b.addEventListener('pointerleave', cancelPress);
b.addEventListener('pointercancel', cancelPress);
b.addEventListener('contextmenu', (e) => e.preventDefault());
b.addEventListener('click', () => {
if (ofsPressFired) { ofsPressFired = false; return; }
const m = memberById(id);
if (!m) return;
const a = sosActiveFor(id);
if (a) { sosOpen(a.id); return; }
if (kidPageAvailable(m) || kidPageAddonTakes(id)) { openKidPage(id); return; }
ofsOpen(id);
});
});
ofsEnsurePolling();
}
 
function ofsEnsurePolling() {
if (ofsPollTimer || ofsTicking) return;
if (!ofsTileVisible() && !ofsOpenId) return;
const fresh = famLocationAllowed() && paCall('location.fresh') === true;
ofsSchedule(famLocationAllowed() && !ofsNoServer && !fresh ? 400 : OFS_POLL_MS);
}
function ofsSchedule(ms) {
clearTimeout(ofsPollTimer);
ofsPollTimer = setTimeout(ofsTick, ms);
}
async function ofsTick() {
ofsPollTimer = null;
if (!ofsTileVisible() && !ofsOpenId) return; 
ofsTicking = true;
try {
if (document.visibilityState === 'visible' && famLocationAllowed() && !ofsNoServer && currentView !== 'family') {
const r = await paCall('location.refresh');
if (r && r.noServer) ofsNoServer = true;
}
} catch (e) {   }
ofsTicking = false;
if (ofsOpenId && famLocationAllowed()) { try { await paCall('location.sheetTick'); } catch (e) {   } }
if (ofsTileVisible()) renderFamilyTile(); 
ofsRefreshSheet();
if (!ofsTileVisible() && !ofsOpenId) return;
const quiet = window.pinnIdle && window.pinnIdle();
ofsSchedule(quiet || !famLocationAllowed() || ofsNoServer ? OFS_POLL_QUIET_MS : OFS_POLL_MS);
}
document.addEventListener('visibilitychange', () => {
if (document.visibilityState !== 'visible') return;
try { if (ofsTileVisible() || ofsOpenId) { clearTimeout(ofsPollTimer); ofsPollTimer = null; ofsSchedule(500); } } catch (e) {   }
try { bdayCheck(); } catch (e) {   }
});
window.addEventListener('pinn-wach', () => {
try { if (ofsTileVisible()) { clearTimeout(ofsPollTimer); ofsPollTimer = null; ofsSchedule(300); } } catch (e) {   }
});
 
function ofsTodayItems(m) {
const today = isoDate(new Date());
let evs = [];
try {
evs = (Array.isArray(events) ? events : []).filter(ev => ev && ev.date === today && !ev.pinnHoliday
&& getAssignedMembersForEvent(ev).some(x => x.id === m.id));
} catch (e) { evs = []; }
const seen = new Set();
evs = evs.filter(ev => { const k = (ev.time || '') + '|' + ev.title; if (seen.has(k)) return false; seen.add(k); return true; })
.sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')));
let tasks = [];
try {
tasks = deriveTasks().filter(t => {
const done = taskDoneOverrides.has(t.id) ? taskDoneOverrides.get(t.id) : t.done;
if (done || !t.dueDate || t.dueDate > today) return false;
if (!childLockTaskVisible({ description: t.description })) return false;
return assigneesForTask(t).some(x => x.id === m.id);
});
} catch (e) { tasks = []; }
return { evs, tasks };
}
function ofsCanAdd() { return !childLockActive(); }
function ofsSheetHtml(m) {
const st = ofsState(m);
const p = famPass(m.id) || {};
const pet = famIsPet(m);
const color = famColor(m);
const isMe = m.id === famMyMemberId();
const kid = kidPageAvailable(m);
const age = famAge(p.birth);
const sub = [m.role && memberLabel(m) !== m.role ? m.role : '', age != null ? tk('family.ageYears', { n: age }) : '', pet && p.species ? p.species : ''].filter(Boolean).join(' · ');
const phone = String(p.phone || '').trim();
const out = [];
out.push(`<div class="ofs-head">
    <span class="fam-ava big" style="--fam:${famAttr(color)}">${famAvatarInner(m)}${st.live ? '<span class="fam-ping"></span>' : ''}</span>
    <div class="min-w-0">
      <div class="font-head text-xl truncate">${escapeHtml(memberLabel(m))}</div>
      ${sub ? `<div class="text-xs text-ink/50 mt-0.5">${escapeHtml(sub)}</div>` : ''}
    </div>
  </div>`);

if (st.bday && st.bday.today) {
const canNote = !isMe && isViewAllowed('board') && ofsCanAdd() && typeof paHas === 'function' && paHas('board.compose');
out.push(`<div class="ofs-bday">
      <span class="ofs-bday-ic">🎂</span>
      <div class="min-w-0 flex-1">
        <div class="text-sm font-semibold">${isMe ? tk('famTile.happyBirthday') : tk('famTile.birthdayToday')}</div>
        ${st.bday.age ? `<div class="text-xs text-ink/60">${isMe ? tk('famTile.youTurnToday', { n: st.bday.age }) : tk('famTile.turns', { n: st.bday.age })}</div>` : ''}
      </div>
      ${isMe ? '<button type="button" class="fz-mini-btn" data-ofs="replay">🎉</button>' : (canNote ? '<button type="button" class="fz-mini-btn primary" data-ofs="congratulate">' + escapeHtml(tk('famTile.congratulate')) + '</button>' : '')}
    </div>`);
} else if (st.bday && st.bday.diff <= 14) {
out.push(`<div class="text-xs text-ink/55 -mt-1">🎁 ${st.bday.diff === 1 ? tk('famTile.birthdayTomorrow') : tk('famTile.birthdayInDays', { n: st.bday.diff })}${st.bday.age ? ' · ' + tk('famTile.turns', { n: st.bday.age }) : ''}</div>`);
}

if (st.sos) {
out.push(`<button type="button" class="fz-note-box urgent w-full text-left" data-ofs="sos"><span>🆘</span><span class="text-sm font-medium">${tk('famTile.sosActiveTap')}</span></button>`);
}

if (famLocationAllowed()) out.push(paCall('location.sheetHtml', m, st, isMe, 'status') || '');

if (kid && st.stars) {
out.push(`<div class="fam-card flex items-center gap-3">
      <span class="ofs-stars">⭐ ${st.stars.balance}</span>
      <div class="min-w-0 flex-1">
        <div class="text-sm font-medium">${tk('famTile.starsCollected', { n: st.stars.balance })}</div>
        <div class="text-[11px] text-ink/50">${escapeHtml(tk('famTile.today') + st.stars.today)}${st.stars.pending ? ' · ' + escapeHtml(tk('famTile.wishesWaiting', { n: st.stars.pending })) : ''}</div>
      </div>
      ${st.stars.pending ? ('<button type="button" class="fz-mini-btn primary" data-ofs="kid">' + tk('common.view') + '</button>') : ''}
    </div>`);
}

if (st.school) {
const today = isoDate(new Date());
const rows = [];
st.school.letters.slice(0, 3).forEach(l => {
const late = ofsIso(l.deadline) && l.deadline <= addDaysToDateStr(today, 2);
rows.push(`<button type="button" class="ofs-row" data-ofs="letter" data-id="${famAttr(l.id)}"><span class="ofs-chk">✉️</span><span class="min-w-0 flex-1 truncate text-sm">${escapeHtml(l.title || tk('school.parentLetter'))}</span>${ofsIso(l.deadline) ? `<span class="ofs-due${late ? ' late' : ''}">${escapeHtml(ofsDueLabel(l.deadline))}</span>` : ''}</button>`);
});
st.school.hw.slice(0, 4).forEach(h => {
const late = ofsIso(h.due) && h.due <= addDaysToDateStr(today, 1);
rows.push(`<div class="ofs-row">${paCall('school.canTick') ? `<button type="button" class="ofs-chk" data-ofs="hwtoggle" data-id="${famAttr(h.id)}" aria-label="${escapeHtml(tk('school.done2'))}"></button>` : '<span class="ofs-chk">📚</span>'}<button type="button" class="min-w-0 flex-1 truncate text-sm text-left" data-ofs="school">${escapeHtml([h.subject, h.text].filter(Boolean).join(': ') || tk('famTile.homework'))}</button>${ofsIso(h.due) ? `<span class="ofs-due${late ? ' late' : ''}">${escapeHtml(ofsDueLabel(h.due))}</span>` : ''}</div>`);
});
const more = Math.max(0, st.school.letters.length - 3) + Math.max(0, st.school.hw.length - 4);
out.push(`<div class="fam-card">
      <div class="flex items-center justify-between gap-2 mb-1"><div class="fz-h" style="margin-bottom:0">${tk('famTile.schoolDaycare')}</div><button type="button" class="fz-mini-btn" data-ofs="school">${tk('shop.open')}</button></div>
      ${rows.join('')}
      ${more ? `<p class="text-[11px] text-ink/45 mt-1">${tk('famTile.moreN', { n: more })}</p>` : ''}
    </div>`);
}

if (kid && st.kid && st.kid.total) {
out.push(`<div class="fam-card">
      <div class="flex items-center justify-between gap-2 text-sm"><span>⭐ ${tk('famTile.kidTasks')}</span><span class="text-xs text-ink/55">${tk('famTile.doneOf', { done: st.kid.done, total: st.kid.total })}</span></div>
      <div class="ofs-bar"><i style="width:${Math.round(st.kid.done / st.kid.total * 100)}%"></i></div>
    </div>`);
}

const today = ofsTodayItems(m);
if (!pet) {
const rows = [];
today.evs.slice(0, 4).forEach(ev => rows.push(`<button type="button" class="ofs-row" data-ofs="calendar"><span class="ofs-time">${escapeHtml(ev.time || tk('cal.allDay'))}</span><span class="min-w-0 flex-1 truncate text-sm">${escapeHtml(ev.title)}</span></button>`));
today.tasks.slice(0, 4).forEach(t => rows.push(`<button type="button" class="ofs-row" data-ofs="openTask" data-id="${famAttr(t.id)}"><span class="ofs-time">☐</span><span class="min-w-0 flex-1 truncate text-sm">${escapeHtml(i18nT(t.title))}</span></button>`));
const more = Math.max(0, today.evs.length - 4) + Math.max(0, today.tasks.length - 4);
out.push(`<div class="fam-card">
      <div class="fz-h">${tk('famTile.today2')}</div>
      ${rows.length ? rows.join('') : '<p class="text-sm text-ink/45">' + tk('famTile.nothingToday') + '</p>'}
      ${more ? `<p class="text-[11px] text-ink/45 mt-1">${tk('famTile.moreN', { n: more })}</p>` : ''}
    </div>`);
}

const acts = [];
const act = (key, ic, label, extra) => acts.push(`<button type="button" class="fz-act-btn" data-ofs="${key}"${extra || ''}><span class="fz-ti">${ic}</span><span>${label}</span></button>`);
if (kid) act('kid', '⭐', tk('famTile.kidsPage'));
if (phone && !isMe) {
acts.push(`<a class="fz-act-btn" href="${famAttr(famTel(phone))}"><span class="fz-ti">📞</span><span>${tk('family.callBtn')}</span></a>`);
acts.push(`<a class="fz-act-btn" href="${famAttr('sms:' + phone.replace(/[^\d+]/g, ''))}"><span class="fz-ti">💬</span><span>${tk('famTile.message')}</span></a>`);
}

if (famLocationAllowed()) (paCall('location.sheetActs', m, st, isMe) || []).forEach(a => { if (Array.isArray(a) && a[0]) act(a[0], a[1], a[2]); });
if (!pet && ofsCanAdd() && isViewAllowed('tasks')) act('task', '✅', tk('search.type.task'));
if (!pet && ofsCanAdd() && isViewAllowed('board') && typeof paHas === 'function' && paHas('board.compose')) {
act('note', '📝', tk('search.note.note'));
if (!isMe) act('thanks', '💛', tk('famTile.thanks'));
}
if (isViewAllowed('family')) {
act('profile', '👤', tk('famTile.profile'));
act('pass', '🩺', tk('family.emergencyCard2'));
}
if (acts.length) out.push(`<div class="ofs-acts">${acts.join('')}</div>`);

if (isMe && famLocationAllowed()) out.push(paCall('location.sheetHtml', m, st, isMe, 'mine') || '');
if (kid) out.push('<p class="text-[11px] text-ink/40 text-center">' + tk('famTile.tapHoldTip') + '</p>');
return `<div class="ofs" data-ofs-root="${famAttr(m.id)}">${out.join('')}</div>`;
}
function ofsOpen(memberId) {
const m = memberById(memberId);
if (!m) return;
ofsOpenId = memberId;
ofsEnsureStatus();
famOpenModal(ofsSheetHtml(m), ofsWire);
ofsEnsurePolling();
if (famLocationAllowed()) Promise.resolve(paCall('location.sheetOpened')).then(() => ofsRefreshSheet()).catch(() => {});
}
function ofsRefreshSheet() {
if (!ofsOpenId) return;
const modal = document.getElementById('famModal');
const root = document.querySelector('#famModalBody [data-ofs-root]');
if (!modal || modal.classList.contains('hidden') || !root || root.dataset.ofsRoot !== ofsOpenId) { ofsOpenId = ''; return; }
const m = memberById(ofsOpenId);
if (!m) { famCloseModal(); ofsOpenId = ''; return; }
const body = document.getElementById('famModalBody');
const ae = document.activeElement;
if (ae && body.contains(ae) && ae.matches('input')) return; 
body.innerHTML = ofsSheetHtml(m);
ofsWire(body);
try { armModalSnapshot('famModal'); } catch (e) {   }
}
function ofsClose() {
ofsOpenId = '';
famCloseModal();
}
function ofsWire(body) {
const root = body.querySelector('[data-ofs-root]');
if (!root) return;
const id = root.dataset.ofsRoot;
root.querySelectorAll('[data-ofs-share]').forEach(cb => cb.addEventListener('change', async () => {
await paCall('location.sheetShare', cb);
ofsRefreshSheet();
renderFamilyTile();
}));
root.addEventListener('click', async (e) => {
const b = e.target.closest('[data-ofs]');
if (!b) return;
const m = memberById(id);
if (!m) return;
const k = b.dataset.ofs;
const st = ofsState(m);
if (k === 'kid') { ofsClose(); openKidPage(id); }
else if (k === 'sos') { ofsClose(); if (st.sos) sosOpen(st.sos.id); }
else if (k === 'profile') { ofsClose(); famOpenMember(id); }
else if (k === 'pass') { ofsClose(); famOpenPass(id); }
else if (k === 'calendar') { ofsClose(); setView('calendar'); }
else if (k === 'openTask') {
ofsClose();
setView('tasks');
const tid = b.dataset.id;
if (tid && taskRecords.some(t => t.id === tid)) openTaskFromLink(tid);
}
else if (k === 'task') {
ofsClose();
openTaskModal();
pendingTaskAssignees = [id];
renderTaskAssigneeOptions();
armModalSnapshot('taskModal');
}
else if (k === 'note' || k === 'thanks' || k === 'congratulate') {
ofsClose();
const preset = k === 'congratulate' ? tk('famTile.happyBirthday') + ' 🎂🎉' : '';

if (paCall('board.compose', k === 'thanks' ? 'kudos' : 'note', preset, [id], k === 'congratulate' ? { color: 'pink' } : null)) armModalSnapshot('pinboardEditModal');
}
else if (k === 'replay') { ofsClose(); bdayShow(m, ofsBirthday(m)); }
else if (k === 'school') { ofsClose(); paCall('school.open', id); }
else if (k === 'letter') { ofsClose(); paCall('school.open', id, b.dataset.id); }
else if (k === 'hwtoggle') { paCall('school.toggleHomework', b.dataset.id); setTimeout(() => { ofsRefreshSheet(); renderFamilyTile(); }, 60); }

else if (famLocationAllowed()) await paCall('location.sheetAction', k, b, m, st);
});
}
function ofsDueLabel(iso) {
const today = isoDate(new Date());
if (iso < today) return tk('school.overdue');
if (iso === today) return tk('contract.today');
if (iso === addDaysToDateStr(today, 1)) return tk('contract.tomorrow');
const d = new Date(iso + 'T12:00:00');
return isNaN(d) ? iso : d.toLocaleDateString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'numeric' });
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('familytile');

;
/* js/birthdayparty.js */




var LS_BDAY_SHOWN = 'pinn.birthdayShown';
var bdayChecking = false;
function bdayLocalSeen(mid, day) {
try { const o = JSON.parse(localStorage.getItem(LS_BDAY_SHOWN) || '{}'); return !!o && o[mid] === day; } catch (e) { return false; }
}
function bdaySetLocal(mid, day) {
let o = {};
try { o = JSON.parse(localStorage.getItem(LS_BDAY_SHOWN) || '{}') || {}; } catch (e) { o = {}; }
Object.keys(o).forEach(k => { if (o[k] !== day) delete o[k]; });
o[mid] = day;
try { localStorage.setItem(LS_BDAY_SHOWN, JSON.stringify(o)); } catch (e) {   }
}
async function bdayCheck(memberId) {
if (!familyRecordId) return;
if (!memberId && isCurrentUserGuest()) return;
const m = memberId ? memberById(memberId) : currentMember();
if (!m || famIsPet(m)) return;
const b = ofsBirthday(m);
if (!b || !b.today) return;
const day = isoDate(new Date());
if (bdayChecking || bdayLocalSeen(m.id, day) || document.getElementById('bdayOverlay')) return;
bdayChecking = true;
let seen = false;
try {
const res = await apiFetch('/api/pinn/birthday', { cache: 'no-store' });
if (res.ok) {
const body = await res.json().catch(() => null);
if (body && body.today === day && Array.isArray(body.seen)) seen = body.seen.includes(m.id);
}
} catch (e) {   }
bdayChecking = false;
bdaySetLocal(m.id, day);
if (seen) return;
bdayShow(m, b);
try { await postJson('/api/pinn/birthday/seen', { member: m.id }); } catch (e) {   }
}
function bdayShow(m, b) {
if (!m || document.getElementById('bdayOverlay')) return;
const ov = document.createElement('div');
ov.id = 'bdayOverlay';
ov.setAttribute('role', 'dialog');
ov.innerHTML = `<div class="bday-card">
      <div class="bday-cake">🎂</div>
      <div class="bday-hb"><span>${tk('famTile.happyBirthday')}</span></div>
      <div class="bday-name">${escapeHtml(m.name || memberLabel(m))}</div>
      <div class="bday-sub"><span>${b && b.age ? tk('famTile.youTurnToday', { n: b.age }) : tk('bday.haveLovelyDay')}</span> 🎉</div>
      <button type="button" class="bday-btn"><span>${tk('bday.thanks')}</span> 🥳</button>
    </div>`;
document.body.appendChild(ov);
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const timers = [];
if (!reduce) {
const colors = [0, 40, 120, 200, 260, 310];
const h = window.innerHeight;
for (let i = 0; i < 9; i++) {
const el = document.createElement('span');
el.className = 'bday-balloon';
el.textContent = '🎈';
el.style.left = (5 + Math.random() * 85) + '%';
el.style.filter = `hue-rotate(${colors[i % colors.length]}deg)`;
ov.appendChild(el);
if (el.animate) {
el.animate([
{ transform: 'translate(0, 0) rotate(-6deg)' },
{ transform: `translate(${(Math.random() - 0.5) * 80}px, ${-(h * 0.55)}px) rotate(6deg)` },
{ transform: `translate(${(Math.random() - 0.5) * 120}px, ${-(h + 200)}px) rotate(-4deg)` },
], { duration: 5200 + Math.random() * 2600, delay: Math.random() * 1400, easing: 'ease-in', fill: 'both' });
}
}
try { kidConfettiRain(); } catch (e) {   }
timers.push(setTimeout(() => { try { kidConfettiRain(); } catch (e) {   } }, 1900));
timers.push(setTimeout(() => { try { kidConfettiRain(); } catch (e) {   } }, 3800));
}
const close = () => {
timers.forEach(clearTimeout);
try { kidPlaySound('win'); } catch (e) {   }
if (!reduce) { try { kidConfettiBurst(window.innerWidth / 2, window.innerHeight / 2, 40); } catch (e) {   } }
ov.style.transition = 'opacity .35s';
ov.style.opacity = '0';
setTimeout(() => ov.remove(), 380);
};
ov.querySelector('.bday-btn').addEventListener('click', close);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('birthdayparty');

;
/* js/weathertile.js */


 

var LS_WEATHER_DAILY = 'pinn.weatherForecast';
var weatherDaily = null; 
var weatherNoLocation = false;
function readWeatherDailyCache() {
if (weatherDaily) return;
try {
let c = JSON.parse(localStorage.getItem(LS_WEATHER_DAILY) || 'null');

if (c && Array.isArray(c.days) && c.days.some(d => d && (d.auf !== undefined || d.sonne !== undefined || d.gefMax !== undefined)) && typeof wxDataNew === 'function') c = Object.assign({}, c, { days: wxDataNew(c.days) });
if (c && Array.isArray(c.days)) weatherDaily = c;
} catch (e) {   }
}
function weatherDayLabel(dateStr, index) {
const today = isoDate(new Date());
const tomorrow = new Date(); tomorrow.setDate(tomorrow.getDate() + 1);
if (dateStr === today) return tk('common.today');
if (dateStr === isoDate(tomorrow)) return tk('overview.tomorrow');
const [y, m, d] = String(dateStr).split('-').map(Number);
const dt = new Date(y, (m || 1) - 1, d || 1);
return isNaN(dt) ? '' : dt.toLocaleDateString(sysLocale(), { weekday: index > 1 ? 'long' : 'short' });
}
function renderWeatherTile() {
try { renderWeatherTileNow(); } catch (e) {   }
try { renderHeaderWeather(); } catch (e) {   }
}
function renderWeatherTileNow() {
const body = document.getElementById('weatherTileBody');
const place = document.getElementById('weatherTilePlace');
if (!body || !place) return;
readWeatherDailyCache();
const today = isoDate(new Date());
const days = weatherDaily && Array.isArray(weatherDaily.days) ? weatherDaily.days.filter(d => d && d.date >= today).slice(0, isMobile() ? 3 : 7) : []; 
if (!days.length) {
place.textContent = '';
body.innerHTML = `<p class="text-sm text-ink/40 italic">${weatherNoLocation
      ? escapeHtml(tk('overview.weather.noHome'))
      : escapeHtml(tk('overview.weather.loading'))}</p>${wxTileTripsHtml()}`;
return;
}
const now = weatherData && weatherData.temp != null ? tk('overview.weather.now', { t: tDeg(weatherData.temp) }) : '';
place.textContent = [weatherDaily.label, now].filter(Boolean).join(' · ');
const old = Date.now() - (Number(weatherDaily.ts) || 0) > 6 * 60 * 60 * 1000;
body.innerHTML = `<div class="ov-weather-days" style="grid-template-columns:repeat(${days.length}, minmax(0, 1fr))">${days.map((d, i) => `
      <div class="ov-weather-day${d.date === today ? ' is-today' : ''}">
        <div class="ov-weather-label">${escapeHtml(weatherDayLabel(d.date, days.length > 3 ? 0 : i))}</div>
        <div class="ov-weather-icon">${weatherIconForCode(d.code)}</div>
        <div class="ov-weather-temp">${d.max != null ? tDeg(d.max) : '–'}<span class="ov-weather-min">${d.min != null ? tDeg(d.min) : ''}</span></div>
        <div class="ov-weather-rain">${d.rain != null ? wxIcon('drop') + ' ' + d.rain + ' %' : ''}</div>
      </div>`).join('')}</div>${homeSunLine() ? `<p class="ov-weather-sun">${homeSunLine()}</p>` : ''}${wxTileTripsHtml()}${old ? `<p class="ov-weather-stale">${escapeHtml(tk('overview.weather.asOf', { time: new Date(weatherDaily.ts).toLocaleString(sysLocale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }) }))}</p>` : ''}`;
}


function renderHeaderWeather() {
const el = document.getElementById('headerWeather');
if (!el) return;
readWeatherDailyCache();
const today = isoDate(new Date());
const days = weatherDaily && Array.isArray(weatherDaily.days) ? weatherDaily.days.filter(d => d && d.date >= today).slice(0, 3) : [];
let tileOff = false;
try { tileOff = overviewHidden.includes('weather'); } catch (e) { tileOff = false; }
const off = isMobile() || tileOff || !days.length;
el.classList.toggle('hidden', off);
if (off) { el.innerHTML = ''; tickClock(); return; }

const now = weatherData && weatherData.temp != null ? `
    <span class="hw-day is-now">
      <span class="hw-label">${escapeHtml(tk('overview.weather.nowLabel'))}</span>
      <span class="hw-main"><span class="hw-icon">${weatherIconForCode(weatherData.code)}</span><span class="hw-temp">${tDeg(weatherData.temp)}</span></span>
      <span class="hw-rain">${weatherData.uv != null ? 'UV ' + weatherData.uv : ''}</span>
    </span>` : '';
el.innerHTML = now + days.map(d => `
    <span class="hw-day${d.date === today ? ' is-today' : ''}">
      <span class="hw-label">${escapeHtml(weatherDayLabel(d.date, 0))}</span>
      <span class="hw-main"><span class="hw-icon">${weatherIconForCode(d.code)}</span><span class="hw-temp">${d.max != null ? tDeg(d.max) : ''}<span class="hw-min">${d.min != null ? tDeg(d.min) : ''}</span></span></span>
      <span class="hw-rain">${d.rain != null ? wxIcon('drop') + ' ' + d.rain + ' %' : ''}</span>
    </span>`).join('');
tickClock();
}
document.getElementById('headerWeather').addEventListener('click', () => {
try { wxOpen('home'); } catch (e) {   }
});
let headerWeatherResizeTimer = null;
window.addEventListener('resize', () => {
clearTimeout(headerWeatherResizeTimer);
headerWeatherResizeTimer = setTimeout(() => { try { renderHeaderWeather(); } catch (e) {   } }, 200);
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('weathertile');

;
/* js/birthdays.js */


 
const BDAY_CACHE_PREFIX = 'pinn.birthdays.'; 
const BIRTHDAY_RELOAD_MS = 6 * 60 * 60 * 1000;
let birthdayData = emptyBirthdayData(false);
let birthdayLoadedFor = null;
let birthdayLastFetch = 0;
let birthdayTileExpanded = false;

function birthdayCacheKey() {
const u = currentUser();
return u && u.family && u.id ? BDAY_CACHE_PREFIX + u.family + '.' + u.id : '';
}

const BIRTHDAY_RELOAD_EMPTY_MS = 10 * 60 * 1000;




function birthdayModel(o) {
Object.defineProperty(o, 'list', { enumerable: true, configurable: true, get: () => (o.configured ? mergedBirthdays(o.book) : []) });
return PINN_API_KEYS.formerGetters(o, 0, { loaded: 'geladen' });
}
function emptyBirthdayData(loaded, guest) {
return birthdayModel({ loaded: !!loaded, configured: !guest, revision: '', book: [], error: '', sources: { apple: false, google: false, book: false }, count: { apple: 0, google: 0, book: 0 } });
}

function memberBirthdays() {
const out = [];
try {
(members || []).forEach(m => {
if (!m || !m.id || (typeof famIsPet === 'function' && famIsPet(m))) return;
const p = famPass(m.id);
const mm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String((p && p.birth) || ''));
const n = String(memberLabelRaw(m) || '');
if (mm && n) out.push({ n, m: Number(mm[2]), d: Number(mm[3]), y: Number(mm[1]), q: 'm', member: m.id });
});
} catch (e) {   }
return out;
}

function mergedBirthdays(book) {
const own = memberBirthdays();
const ids = new Set(own.map(b => b.member));
const key = (b) => String(b.n).toLowerCase() + '|' + b.m + '|' + b.d;
const seen = new Set(own.map(key));
return own.concat((book || []).filter(b => {
if ((b.member && ids.has(b.member)) || seen.has(key(b))) return false;
seen.add(key(b)); 
return true;
}));
}

function normalizeBirthdayData(raw) {
const body = PINN_API_KEYS.toNew(raw || {});
const book = (Array.isArray(body.list) ? body.list : [])
.filter(b => b && b.q === 'c' && typeof b.n === 'string' && b.m >= 1 && b.m <= 12 && b.d >= 1 && b.d <= 31)
.map(b => ({ n: b.n, m: Number(b.m), d: Number(b.d), y: b.y ? Number(b.y) : null, q: 'c', c: String(b.c || ''), ...(b.member ? { member: String(b.member) } : {}) }));
const on = !!(body.sources && body.sources.book);
return birthdayModel({
loaded: true,
configured: true,
revision: String(body.revision || ''),
book,
error: String(body.error || ''),
sources: { apple: false, google: false, book: on },
count: { apple: 0, google: 0, book: book.length },
});
}



const BDAY_IDB_NAME = 'pinn-birthdays';
try { if (window.indexedDB) indexedDB.deleteDatabase('pinn-geburtstage'); } catch (e) {   }
const BDAY_IDB_STORE = 'cache';
function bdayIdbDo(mode, fn) {
return new Promise((resolve, reject) => {
if (!window.indexedDB) { reject(new Error('IndexedDB not available')); return; }
const req = indexedDB.open(BDAY_IDB_NAME, 1);
req.onupgradeneeded = () => { try { req.result.createObjectStore(BDAY_IDB_STORE); } catch (e) {   } };
req.onerror = () => reject(req.error);
req.onsuccess = () => {
const db = req.result;
try {
const tx = db.transaction(BDAY_IDB_STORE, mode);
let result;
const r = fn(tx.objectStore(BDAY_IDB_STORE));
if (r) r.onsuccess = () => { result = r.result; };
tx.oncomplete = () => { db.close(); resolve(result); };
tx.onerror = () => { db.close(); reject(tx.error); };
} catch (e) { db.close(); reject(e); }
};
});
}
function bdayCacheRead(key) { return bdayIdbDo('readonly', s => s.get(key)).catch(() => null); }
function writeBirthdayCache() {
const k = birthdayCacheKey();
if (!k) return;
const d = birthdayData;
const stored = { revision: d.revision, list: d.book, error: d.error, sources: d.sources };
bdayIdbDo('readwrite', s => s.put(stored, k)).catch(() => {   });
}
function isLeapYear(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
function birthdayInYear(y, m, d) {
if (m === 2 && d === 29 && !isLeapYear(y)) return new Date(y, 1, 28);
return new Date(y, m - 1, d);
}

function upcomingBirthdays(days) {
if (!birthdayData || !birthdayData.configured || !Array.isArray(birthdayData.list)) return [];
const today = new Date(); today.setHours(0, 0, 0, 0);
const out = [];
birthdayData.list.forEach(b => {
let next = birthdayInYear(today.getFullYear(), b.m, b.d);
if (next < today) next = birthdayInYear(today.getFullYear() + 1, b.m, b.d);
const diff = Math.round((next - today) / 86400000);
if (diff <= days) out.push({ ...b, next, diff, age: b.y ? next.getFullYear() - b.y : null });
});
return out.sort((a, b) => (a.diff - b.diff) || a.n.localeCompare(b.n, 'de'));
}

function bdayKey(b) {
const str = `${b.n}|${b.m}|${b.d}`;
let h = 5381;
for (let i = 0; i < str.length; i++) h = (((h << 5) + h) + str.charCodeAt(i)) >>> 0;
return h.toString(36);
}

function bdayPackHidden(set = overviewBdayHidden) {
const out = [];
let cur = '';
[...(set || [])].forEach(k => {
if (cur && cur.length + k.length + 1 > 290) { out.push(cur); cur = ''; }
cur += (cur ? ',' : '') + k;
});
if (cur) out.push(cur);
return out.slice(0, 30);
}
function bdayUnpackHidden(v) {
const set = new Set();
(Array.isArray(v) ? v : []).forEach(x => String(x).split(',').forEach(k => {
k = k.trim();
if (/^[0-9a-z]{1,8}$/.test(k)) set.add(k);
}));
return set;
}

function canHideBirthdays() { return !!(birthdayData && birthdayData.sources && birthdayData.sources.book); }
function isBirthdayHidden(b) { return canHideBirthdays() && !!overviewBdayHidden && overviewBdayHidden.has(bdayKey(b)); }
function visibleUpcomingBirthdays(days) { return upcomingBirthdays(days).filter(b => !isBirthdayHidden(b)); }
function hideBirthday(key) {
if (!key || !canHideBirthdays()) return;
const wrap = document.querySelector(`#birthdayTileBody .ov-bday-swipe[data-bday-key="${key}"]`);
const finish = () => {
if (!overviewBdayHidden) overviewBdayHidden = new Set();
overviewBdayHidden.add(key);
saveOverviewPrefs();
};
if (!wrap) { finish(); return; }
wrap.classList.add('is-gone');
setTimeout(finish, 230);
}
function birthdayWhenText(diff) {
if (diff === 0) return tk('common.today') + ' 🎉';
if (diff === 1) return tk('overview.tomorrow');
return tk('lists.when.inDays', { n: diff });
}
function renderBirthdayTile() {
const body = document.getElementById('birthdayTileBody');
const range = document.getElementById('birthdayTileRange');
if (!body || !range) return;
range.textContent = tk('overview.bday.nextDays', { n: overviewBdayDays });
const list = visibleUpcomingBirthdays(overviewBdayDays);
if (!list.length && !birthdayData.loaded) {
body.innerHTML = '<p class="text-sm text-ink/40 italic">' + escapeHtml(tk('overview.bday.loading')) + '</p>';
return;
}
if (!list.length) {
body.innerHTML = `<p class="text-sm text-ink/40 italic">${birthdayData.error && !birthdayData.book.length
      ? escapeHtml(tk('overview.bday.loadFailed'))
      : escapeHtml(tk('overview.bday.none', { n: overviewBdayDays }))}</p>`;
return;
}
const limit = birthdayTileExpanded ? list.length : 4;
const rows = list.slice(0, limit).map(b => {
const month = b.next.toLocaleDateString(sysLocale(), { month: 'short' }).replace('.', '');
const weekday = b.next.toLocaleDateString(sysLocale(), { weekday: 'long' });
const sub = [weekday, b.age ? tk('famTile.turns', { n: b.age }) : ''].filter(Boolean).join(' · ');
const key = bdayKey(b);
const hide = canHideBirthdays();
return `
      <div${hide ? ' class="ov-bday-swipe"' : ''} data-bday-key="${key}">
        ${hide ? `<button type="button" class="ov-bday-action" data-bday-hide="${key}">${escapeHtml(tk('overview.hide'))}</button>` : ''}
        <div class="ov-bday-row${b.diff === 0 ? ' is-today' : ''}">
          <div class="ov-bday-date"><b>${b.next.getDate()}</b><span>${escapeHtml(month)}</span></div>
          <div class="ov-bday-text">
            <div class="ov-bday-name">${escapeHtml(b.n)}</div>
            <div class="ov-bday-sub">${escapeHtml(sub)}</div>
          </div>
          <div class="ov-bday-when">${birthdayWhenText(b.diff)}</div>
          ${hide ? `<button type="button" class="ov-bday-x" data-bday-hide="${key}" aria-label="${escapeHtml(tk('overview.bday.hideAria'))}" title="${escapeHtml(tk('overview.hide'))}">×</button>` : ''}
        </div>
      </div>`;
}).join('');
const more = list.length > 4
? `<button type="button" class="ov-bday-more" data-bday-more="1">${escapeHtml(birthdayTileExpanded ? tk('maint.showLess') : tk('famTile.moreN', { n: list.length - limit }))}</button>`
: '';
body.innerHTML = `<div class="ov-bday-list">${rows}${more}</div>`;
}
document.getElementById('birthdayTileBody').addEventListener('click', (e) => {
const hide = e.target.closest('[data-bday-hide]');
if (hide) { hideBirthday(hide.dataset.bdayHide); return; }
if (!e.target.closest('[data-bday-more]')) return;
birthdayTileExpanded = !birthdayTileExpanded;
renderBirthdayTile();
});


function attachOverviewSwipe(box, hideFn) {
if (!box) return;
const OPEN = 104;
let row = null, wrap = null, sx = 0, sy = 0, base = 0, dx = 0, dir = null;
const closeAll = (except) => box.querySelectorAll('.ov-bday-swipe.is-open').forEach(w => {
if (w === except) return;
w.classList.remove('is-open');
const r = w.querySelector('.ov-bday-row');
if (r) r.style.transform = '';
});
box.addEventListener('touchstart', (e) => {
const r = e.target.closest('.ov-bday-row');
if (!r || !r.parentElement.classList.contains('ov-bday-swipe') || e.touches.length !== 1 || e.target.closest('[data-bday-hide],[data-vt-hide]')) { row = null; return; }
row = r; wrap = r.parentElement;
sx = e.touches[0].clientX; sy = e.touches[0].clientY; dx = 0; dir = null;
base = wrap.classList.contains('is-open') ? -OPEN : 0;
closeAll(wrap);
}, { passive: true });
box.addEventListener('touchmove', (e) => {
if (!row) return;
const mx = e.touches[0].clientX - sx, my = e.touches[0].clientY - sy;
if (!dir) {
if (Math.abs(mx) < 8 && Math.abs(my) < 8) return;
dir = Math.abs(mx) > Math.abs(my) ? 'h' : 'v';
}
if (dir !== 'h') return;
dx = mx;
wrap.classList.add('is-moving');
row.style.transition = 'none';
row.style.transform = `translateX(${Math.min(0, base + mx)}px)`;
}, { passive: true });
const end = () => {
if (!row) return;
const r = row, w = wrap;
row = null;
r.style.transition = '';
if (dir !== 'h') return;

setTimeout(() => w.classList.remove('is-moving'), 220);
const x = Math.min(0, base + dx);
if (x < -w.offsetWidth * 0.55) {
r.style.transform = `translateX(-${w.offsetWidth}px)`;
hideFn(w.dataset.bdayKey);
} else if (x < -OPEN / 2) {
w.classList.add('is-open');
r.style.transform = `translateX(-${OPEN}px)`;
} else {
w.classList.remove('is-open');
r.style.transform = '';
}
};
box.addEventListener('touchend', end);
box.addEventListener('touchcancel', end);
document.addEventListener('touchstart', (e) => { if (!box.contains(e.target)) closeAll(null); }, { passive: true });
}
attachOverviewSwipe(document.getElementById('birthdayTileBody'), hideBirthday);

async function loadBirthdays(force) {
const u = currentUser();
const key = birthdayCacheKey();
if (!u || !key || isCurrentUserGuest()) {
birthdayLoadedFor = null;
birthdayData = emptyBirthdayData(true, !!u && isCurrentUserGuest());
refreshOverviewTiles();
return;
}
if (birthdayLoadedFor !== key) {
birthdayLoadedFor = key;
birthdayLastFetch = 0;
birthdayTileExpanded = false;
const cached = await bdayCacheRead(key);
if (birthdayLoadedFor !== key) return; 
birthdayData = cached ? normalizeBirthdayData(cached) : emptyBirthdayData(false);
refreshOverviewTiles();
}
if (!navigator.onLine) return;
const wait = birthdayData.loaded && !birthdayData.sources.book ? BIRTHDAY_RELOAD_EMPTY_MS : BIRTHDAY_RELOAD_MS;
if (!force && Date.now() - birthdayLastFetch < wait) return;
birthdayLastFetch = Date.now();
try {
const res = await apiFetch('/api/pinn/birthdays', { cache: 'no-store' });
if (!res.ok) {
if (!birthdayData.loaded) { birthdayData.loaded = true; refreshOverviewTiles(); }
return; 
}
const body = await res.json().catch(() => null);
if (!body || birthdayLoadedFor !== key) return;
birthdayData = normalizeBirthdayData(body);
writeBirthdayCache();
refreshOverviewTiles();
} catch (e) {   }
}
document.addEventListener('visibilitychange', () => {
if (document.visibilityState !== 'visible') return;
loadBirthdays(false);
refreshOverviewTiles(); 
});
window.addEventListener('online', () => loadBirthdays(false));

(window.PINN_PARTS = window.PINN_PARTS || []).push('birthdays');

;
/* js/overviewsettings.js */


 
function renderOverviewSettings() {
const list = document.getElementById('overviewTileSettingsList');
if (!list) return;

const ids = overviewOrder.filter(id => !!overviewTile(id));
const shownCount = ids.filter(id => !overviewHidden.includes(id)).length;
list.innerHTML = ids.map((id, i) => {
const t = overviewTile(id);
const on = !overviewHidden.includes(id);
const lastOn = on && shownCount <= 1;
return `
      <div class="ov-set-row${on ? '' : ' is-off'}">
        <span class="ov-set-icon">${t.icon}</span>
        <div class="ov-set-text">
          <div class="ov-set-label">${escapeHtml(t.label)}</div>
          <div class="ov-set-hint">${escapeHtml(t.hint)}</div>
          ${id === 'shortcuts' ? `<button type="button" class="ov-set-kz" data-ov-kz="1">${escapeHtml(tk('shortcut.chooseApps'))} ›</button>` : ''}
        </div>
        <button type="button" class="ov-set-move" data-ov-move="-1" data-ov-id="${id}" aria-label="${escapeHtml(tk('settings.overview.moveUp', { name: t.label }))}" ${i === 0 ? 'disabled' : ''}>▲</button>
        <button type="button" class="ov-set-move" data-ov-move="1" data-ov-id="${id}" aria-label="${escapeHtml(tk('settings.overview.moveDown', { name: t.label }))}" ${i === ids.length - 1 ? 'disabled' : ''}>▼</button>
        <label class="ov-set-switch" title="${escapeHtml(lastOn ? tk('settings.overview.keepOne') : (on ? tk('settings.overview.hide') : tk('settings.overview.show')))}">
          <input type="checkbox" data-ov-toggle="${id}" aria-label="${escapeHtml(tk('settings.overview.showTile', { name: t.label }))}" ${on ? 'checked' : ''} ${lastOn ? 'disabled' : ''} />
          <span class="ov-track"></span>
          <span class="ov-knob"></span>
        </label>
      </div>`;
}).join('');
const resetVt = document.getElementById('resetHiddenContractsBtn');
if (resetVt) {
const n = overviewVtHidden ? overviewVtHidden.size : 0;
resetVt.disabled = !n;
resetVt.classList.toggle('opacity-40', !n);
resetVt.textContent = n ? tk('settings.overview.showHiddenContracts', { n }) : tk('settings.overview.noContractsHidden');
}
kzRenderSettings();
}
function saveOverviewPrefs() {
renderOverviewSettings();
savePersonalDesign();
refreshOverviewTiles();
}
document.getElementById('overviewTileSettingsList').addEventListener('click', (e) => {
if (e.target.closest('[data-ov-kz]')) { kzOpenSettings(); return; }
const btn = e.target.closest('[data-ov-move]');
if (!btn || btn.disabled) return;
const id = btn.dataset.ovId;
const i = overviewOrder.indexOf(id);

let j = i + Number(btn.dataset.ovMove);
while (j >= 0 && j < overviewOrder.length && !overviewTile(overviewOrder[j])) j += Number(btn.dataset.ovMove);
if (i < 0 || j < 0 || j >= overviewOrder.length) return;
const order = overviewOrder.slice();
[order[i], order[j]] = [order[j], order[i]];
overviewOrder = order;
saveOverviewPrefs();

const again = document.querySelector(`#overviewTileSettingsList [data-ov-id="${id}"][data-ov-move="${btn.dataset.ovMove}"]`);
if (again && !again.disabled) again.focus();
});
document.getElementById('overviewTileSettingsList').addEventListener('change', (e) => {
const box = e.target.closest('[data-ov-toggle]');
if (!box) return;
const id = box.dataset.ovToggle;
if (box.checked) {
overviewHidden = overviewHidden.filter(x => x !== id);
} else {
if (overviewOrder.filter(x => !overviewHidden.includes(x) && overviewTile(x)).length <= 1) { box.checked = true; return; }
overviewHidden = [...overviewHidden.filter(x => x !== id), id];
}
saveOverviewPrefs();
});
document.getElementById('resetHiddenContractsBtn').addEventListener('click', () => {
overviewVtHidden = new Set();
saveOverviewPrefs();
});
document.getElementById('resetOverviewBtn').addEventListener('click', () => {
overviewOrder = OVERVIEW_DEFAULT_ORDER.slice();
overviewHidden = [];
overviewBdayDays = 14;
overviewBdayOnlyUpcoming = true;
saveOverviewPrefs();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('overviewsettings');

;
/* js/familysync.js */



function collectFamilyState() {
const payload = {
members, mealPlan, recipes, recipeFavorites, recipeTrash, recipeRatings, recipeNotes, recipeCollections, recipeMeta, shoppingItems, shoppingHistory, shoppingLists, shoppingTransferred, shoppingPlans, shoppingListOrder, shoppingMealTarget, shoppingIngredientRules, shoppingCategoryOrder, shoppingReceiptRules, shoppingReceipts, shoppingPrices, pantryItems, pantryCategories, pantryLocations, pantrySettings, pinboard, familyLists, listTemplates, documentCategories, emergencyPasses, schoolProfiles, schoolHomework, schoolLetters, schoolClosures, pets, petLog, loans, eventPolls, tasks, lastName, housing: householdType === 'shared_flat' ? 'shared_flat' : 'family', themeColors, categoryActive, recipeCategories, appleCalendar, weatherLocation, rooms, roomSchedules, trashBins, smartDevices, houseMaintenance, cleaningCategories, kitchenTools, guestHiddenViews, dashboardCounts, doneTaskCleanupDays,
defaultViewModeDesktop, defaultViewScopeDesktop, defaultViewModeMobile, defaultViewScopeMobile,
darkMode: document.documentElement.classList.contains('dark'),
};

if (familyDesign) {
payload.themeColors = familyDesign.themeColors;
payload.darkMode = familyDesign.darkMode;
payload.defaultViewModeDesktop = familyDesign.defaultViewModeDesktop;
payload.defaultViewScopeDesktop = familyDesign.defaultViewScopeDesktop;
payload.defaultViewModeMobile = familyDesign.defaultViewModeMobile;
payload.defaultViewScopeMobile = familyDesign.defaultViewScopeMobile;
}
return payload;
}

function composeFamilyState() {
return { ...defaultFamilyData(), ...areaOverlay() };
}


function rerenderAfterRemoteChange() {
try {
applyRoleRestrictions(); 
renderLastName();
renderMemberChips();
try { rebuildEvents(); } catch (e) {   } 
renderCalendar();
renderTasks();
if (kidPageMemberId) renderKidPage();
const detail = document.getElementById('recipeDetailView');
if (!detail || detail.classList.contains('hidden')) renderRecipesForCurrentView();
if (currentView === 'lists') renderShoppingList();
if (currentView === 'pantry') renderPantry();
if (currentView === 'household') renderHousehold();
if (currentView === 'finance') renderFinance();
if (currentView === 'documents') renderDocuments();
if (currentView === 'family') renderFamily();
if (typeof paSync === 'function') paSync(); 
refreshOverviewTiles();
} catch (e) { console.warn('Redraw after sync failed', e); }
try { if (typeof ntActFetch === 'function') ntActFetch(false); } catch (e) {   }
}




function adoptOldFamilyCache(familyId) {
const p = readPending();
const c = readCache();
if (p && p.local && c && c.familie === familyId && c.recordId && p.recordId === c.recordId) {
try { areaAdoptFamilyPending(p); } catch (e) { console.warn('Former changes could not be applied', e); }
}
if (p) clearPending();
try { localStorage.removeItem(LS_CACHE_KEY); } catch (e) {   }
}
async function loadFamilyData() {
fundsStashRescue(); 
const myFamily = (currentUser() && currentUser().family) || '';
const loadedBefore = areaLoadedAt;
await areasLoad(true); 
if (!areasActive()) {

throw new Error(areaServer === false ? 'Server without family areas' : 'Family data not reachable');
}
familyRecordId = myFamily;
adoptOldFamilyCache(myFamily);
applyFamilyData(composeFamilyState());
if (areaLoadedAt === loadedBefore) {

setSyncStatus('offline');
scheduleSyncRetry();
} else {
setSyncStatus(areasHavePending() ? 'pending' : 'ok');
}
if (areasHavePending()) setTimeout(() => areasFlush(), 0);
setTimeout(() => { shrinkOversizedMemberPhotos().catch(err => console.warn('Shrinking the profile pictures failed', err)); }, 0);
}
async function persistState() {
if (!familyRecordId) return;
fundsCapture(); 
areasCapture(collectFamilyState()); 

try { paCall('shops.sync', false); } catch (e) {   }

await areasSettle();
}
function scheduleSyncRetry() {
clearTimeout(syncRetryTimer);
syncRetryTimer = setTimeout(() => pullRemoteChanges(), 20 * 1000);
}

async function pullRemoteChanges() {
if (!familyRecordId) return;
fundsLoad(false); 
await areasPull();
if (!areasHavePending()) setSyncStatus(areaLoadFailed ? 'offline' : 'ok');
}
window.addEventListener('online', () => { pullRemoteChanges(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { pullRemoteChanges(); if (typeof loadTaskRecords === 'function') loadTaskRecords(); } });
async function saveMembers() { await persistState(); }
async function saveMealPlan() { await persistState(); }
async function saveRecipes() { await persistState(); }
async function saveTasks() { await persistState(); }

(window.PINN_PARTS = window.PINN_PARTS || []).push('familysync');

;
/* js/areas.js */


const LS_AREAS_KEY = 'pinn.areas'; 
const LS_AREAS_PENDING_KEY = 'pinn.areas.pending'; 
let areaState = {}; 
let areaServer = null; 
let areaStateFamily = ''; 
let areaPendingMemory = null;
let areaSeq = 0;
let areaFlushing = false;
let areaFlushAgain = false;
let areaRetryTimer = null;
let areaFlushTimer = null;
let areaFlushDone = null; 
let areaLoading = null;
let areaLoadedAt = 0;
let areaLoadFailed = false; 
let areaSentJson = {}; 
function areaFamily() { return (currentUser() && currentUser().family) || ''; }


const AREA_FORMER_NAMES = {
rezepte: 'recipes', essensplan: 'meal_plan', einkauf: 'shopping', vorrat: 'pantry', pinnwand: 'pinboard',
listen: 'lists', schule: 'school', haustiere: 'pets', ausleihe: 'loans', abstimmung: 'polls', zuhause: 'home',
mitglieder: 'members', notfall: 'emergency', einstellungen: 'settings', aufgaben: 'tasks', haushalt: 'household',
kalender: 'calendar',
};

function areaDataMigrate(name, data) {
if (name !== 'settings' || !data || typeof data !== 'object' || !Object.prototype.hasOwnProperty.call(data, 'wohnform')) return data;
const out = { ...data };
if (!Object.prototype.hasOwnProperty.call(out, 'housing')) out.housing = out.wohnform === 'wg' ? 'shared_flat' : 'family';
delete out.wohnform;
return out;
}

function areaRenameMap(map, fn) {
if (!map || typeof map !== 'object') return null;
let moved = false;
const out = {};
Object.keys(map).forEach(n => {
const newName = Object.prototype.hasOwnProperty.call(AREA_FORMER_NAMES, n) ? AREA_FORMER_NAMES[n] : n;
const entry = fn(newName, map[n]);
if (newName !== n || entry !== map[n]) moved = true;
if (newName !== n && Object.prototype.hasOwnProperty.call(map, newName)) return; 
out[newName] = entry;
});
return moved ? out : null;
}
function areaStorageMigrate() {
try {
const raw = localStorage.getItem(LS_AREAS_KEY);
const c = raw ? JSON.parse(raw) : null;
const areas = c && areaRenameMap(c.areas, (n, a) => {
if (n !== 'settings' || !a || typeof a !== 'object') return a;
const keys = Array.isArray(a.keys) ? a.keys.map(k => (k === 'wohnform' ? 'housing' : k)) : a.keys;
const base = areaDataMigrate(n, a.base);
return (base === a.base && JSON.stringify(keys) === JSON.stringify(a.keys)) ? a : { ...a, keys, base };
});
if (areas) localStorage.setItem(LS_AREAS_KEY, JSON.stringify({ ...c, areas }));
} catch (e) {   }
try {
const raw = localStorage.getItem(LS_AREAS_PENDING_KEY);
const all = raw ? JSON.parse(raw) : null;
const items = areaRenameMap(all, (n, p) => {
if (n !== 'settings' || !p || typeof p !== 'object') return p;
const local = areaDataMigrate(n, p.local);
const base = areaDataMigrate(n, p.base);
return (local === p.local && base === p.base) ? p : { ...p, local, base };
});
if (items) localStorage.setItem(LS_AREAS_PENDING_KEY, JSON.stringify(items));
} catch (e) {   }
if (areaPendingMemory) {
const m = areaRenameMap(areaPendingMemory, (n, p) => (n === 'settings' && p && typeof p === 'object' ? { ...p, local: areaDataMigrate(n, p.local), base: areaDataMigrate(n, p.base) } : p));
if (m) areaPendingMemory = m;
}
}
areaStorageMigrate();
function areaPick(src, keys) {
const out = {};
if (!src || typeof src !== 'object') return out;
keys.forEach(k => { if (Object.prototype.hasOwnProperty.call(src, k) && src[k] !== undefined) out[k] = src[k]; });
return out;
}
function areasActive() {
return areaServer === true && areaStateFamily === areaFamily() && Object.keys(areaState).length > 0;
}
 


function areaVocabNew(d) {
return (d && typeof d === 'object' && window.PINN_VOCAB) ? PINN_VOCAB.areaDataToNew(d) : d;
}
function areaCacheWrite() {
try { localStorage.setItem(LS_AREAS_KEY, JSON.stringify({ family: areaStateFamily, areas: areaState })); } catch (e) {   }
}
function areaCacheRestore() {
const fam = areaFamily();
if (!Object.keys(areaState).length) areaStorageMigrate();
if (areaStateFamily === fam && Object.keys(areaState).length) return;
areaState = {};
areaStateFamily = fam;
areaSentJson = {};
try {
const raw = localStorage.getItem(LS_AREAS_KEY);
const c = raw ? JSON.parse(raw) : null;
if (c && c.family === fam && c.areas && typeof c.areas === 'object') {
areaState = c.areas;
Object.keys(areaState).forEach(n => { const a = areaState[n]; if (a && a.base) a.base = areaVocabNew(a.base); });
if (Object.keys(areaState).length) areaServer = true;
}
} catch (e) {   }
}
function areaPendingRead() {
let all = null;
try {
const raw = localStorage.getItem(LS_AREAS_PENDING_KEY);
if (raw) all = JSON.parse(raw);
} catch (e) {   }
if (!all) all = areaPendingMemory || {};
const fam = areaFamily();
const out = {};
Object.keys(all).forEach(n => {
const p = all[n];
if (!p || p.family !== fam) return;
if (p.base) p.base = areaVocabNew(p.base);
if (p.local) p.local = areaVocabNew(p.local);
out[n] = p;
});
return out;
}
function areaPendingWrite(items) {
areaPendingMemory = items;
try {
if (Object.keys(items).length) localStorage.setItem(LS_AREAS_PENDING_KEY, JSON.stringify(items));
else localStorage.removeItem(LS_AREAS_PENDING_KEY);
} catch (e) {   }
}
function areasHavePending() { return Object.keys(areaPendingRead()).length > 0; }
 

function areaCurrent(name) {
const p = areaPendingRead()[name];
if (p && p.local) return p.local;
return (areaState[name] && areaState[name].base) || {};
}



function areaOverlay() {
const out = {};
if (!areasActive()) return out;
Object.keys(areaState).forEach(n => {
const picked = areaPick(areaCurrent(n), areaState[n].keys || []);
let copy = picked;
try { copy = JSON.parse(JSON.stringify(picked)); } catch (e) {   }
Object.assign(out, copy);
});
return out;
}
 



function areaAdoptFamilyPending(p) {
if (!p || !p.local || !areasActive()) return;
const items = areaPendingRead();
Object.keys(areaState).forEach(n => {
const ks = areaState[n].keys || [];
const local = areaPick(p.local, ks);
const base = areaPick(p.base || {}, ks);
if (!Object.keys(local).length || JSON.stringify(local) === JSON.stringify(base) || items[n]) return;
const remote = areaState[n].base || {};
items[n] = { family: areaFamily(), seq: ++areaSeq, base: remote, baseUpdated: areaState[n].updated || '', local: mergeFamilyData(base, local, remote) };
});
areaPendingWrite(items);
}

async function areasLoad(force) {
const fam = areaFamily();
if (!fam) return false;
areaCacheRestore();
if (areaServer === false && !force) return false;
if (areaLoading) return areaLoading;
if (!force && areaLoadedAt && Date.now() - areaLoadedAt < 20 * 1000) return false;
areaLoading = (async () => {
let res, body;
try {
const stand = {};
Object.keys(areaState).forEach(n => { if (areaState[n].updated) stand[n] = areaState[n].updated; });
res = await apiFetch('/api/pinn/areas', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
body: JSON.stringify({ revision: stand }),
});
body = await res.json().catch(() => ({}));
} catch (e) { areaLoadFailed = true; return false; } 
if (res.status === 404 && !Array.isArray(body.areas)) {

if (!areasActive()) areaServer = false;
areaLoadFailed = true;
return false;
}
if (!res.ok || !Array.isArray(body.areas)) { areaLoadFailed = true; return false; }
areaLoadFailed = false;
areaLoadedAt = Date.now();
areaServer = true;
areaStateFamily = fam;
let changed = false;
const items = areaPendingRead();
const seen = {};
body.areas.forEach(b => {
if (!b || !b.name) return;
seen[b.name] = true;
const prev = areaState[b.name];
const keys = Array.isArray(b.keys) ? b.keys : ((prev && prev.keys) || []);
if (b.data && typeof b.data === 'object') {
b.data = areaVocabNew(b.data);
areaState[b.name] = { keys, base: b.data, updated: b.updated || '' };
const p = items[b.name];
if (p && p.baseUpdated !== b.updated) {

items[b.name] = { ...p, seq: ++areaSeq, base: b.data, baseUpdated: b.updated || '', local: mergeFamilyData(p.base || {}, p.local, b.data) };
}
delete areaSentJson[b.name];
changed = true;
} else if (prev) {
areaState[b.name] = { ...prev, keys, updated: b.updated || prev.updated };
}
});
Object.keys(areaState).forEach(n => { if (!seen[n]) { delete areaState[n]; delete items[n]; changed = true; } });
areaPendingWrite(items);
areaCacheWrite();
if (areasHavePending()) setTimeout(() => areasFlush(), 0);
return changed;
})();
try { return await areaLoading; } finally { areaLoading = null; }
}

async function areasPull() {
if (!familyRecordId || !areaFamily()) return;
if (areasHavePending()) { areasFlush(); return; }
const changed = await areasLoad(false);
if (changed && areasActive()) areaApplyToApp();
}

async function areasRefresh() {
if (!familyRecordId || !areaFamily() || areaServer !== true) return;
if (areasHavePending()) { areasFlush(); return; }
const changed = await areasLoad(true);
if (changed && areasActive()) areaApplyToApp();
}
function areaApplyToApp() {
try {
applyFamilyData(composeFamilyState());
rerenderAfterRemoteChange();
} catch (e) { console.warn('Areas: showing failed', e); }
}
 

function areasCapture(full) {
if (!areasActive() || !full) return;
const items = areaPendingRead();
let queued = false;
Object.keys(areaState).forEach(n => {
const keys = areaState[n].keys || [];
const local = areaPick(full, keys);
let json;
try { json = JSON.stringify(local); } catch (e) { return; }
if (areaSentJson[n] === undefined) {
try { areaSentJson[n] = JSON.stringify(areaPick(areaCurrent(n), keys)); } catch (e) { areaSentJson[n] = ''; }
}
if (json === areaSentJson[n]) return;
const gone = undoOnCapture('area', n, areaSentJson[n], json); 
areaSentJson[n] = json;
const p = items[n];
const st = areaState[n];
items[n] = { family: areaFamily(), seq: ++areaSeq, base: p ? p.base : (st.base || {}), baseUpdated: p ? p.baseUpdated : (st.updated || ''), local };
if (gone.length || (p && p.deleted)) items[n].deleted = [...new Set([...((p && p.deleted) || []), ...gone])];
queued = true;
});
if (!queued) return;
areaPendingWrite(items);
clearTimeout(areaFlushTimer);
areaFlushTimer = setTimeout(() => areasFlush(), 300);
}
function areaRetryLater() {
clearTimeout(areaRetryTimer);
areaRetryTimer = setTimeout(() => areasFlush(), 20 * 1000);
}
async function areasFlush() {
if (areaServer !== true) return;
if (areaFlushing) { areaFlushAgain = true; return; }
areaFlushing = true;
let flushFinished;
areaFlushDone = new Promise(r => { flushFinished = r; });
let mergedSomething = false;
try {
for (let guard = 0; guard < 20; guard++) {
const items = areaPendingRead();
const names = Object.keys(items);
if (!names.length) break;
const name = names[0];
const sent = items[name];
if (!areaState[name] || !sent || !sent.local) { delete items[name]; areaPendingWrite(items); continue; }
if (familySyncState === 'ok') setSyncStatus('pending');
let res, body;
try {
res = await apiFetch('/api/pinn/areas/save', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ area: name, expectedUpdated: sent.baseUpdated || '', data: sent.local, ...(sent.deleted ? { deleted: sent.deleted } : {}) }),
});
body = await res.json().catch(() => ({}));
} catch (e) {
setSyncStatus('offline');
areaRetryLater();
return;
}
const now = areaPendingRead();
const cur = now[name];
if (res.ok && body.success) {
areaState[name] = { ...areaState[name], base: sent.local, updated: body.updated || areaState[name].updated };
if (cur && cur.seq === sent.seq) delete now[name];
else if (cur) {
cur.base = sent.local; cur.baseUpdated = areaState[name].updated;
if (cur.deleted && sent.deleted) cur.deleted = cur.deleted.filter(x => !sent.deleted.includes(x)); 
}
areaPendingWrite(now);
areaCacheWrite();
continue;
}
if (res.status === 409 && body.conflict) {

const remote = areaVocabNew(body.data || {});
const latest = cur || sent;
const merged = mergeFamilyData(latest.base || {}, latest.local, remote);
areaState[name] = { ...areaState[name], base: remote, updated: body.updated || '' };
now[name] = { family: areaFamily(), seq: ++areaSeq, base: remote, baseUpdated: body.updated || '', local: merged, ...(latest.deleted ? { deleted: latest.deleted } : {}) };
try { areaSentJson[name] = JSON.stringify(merged); } catch (e) { delete areaSentJson[name]; }
areaPendingWrite(now);
areaCacheWrite();
mergedSomething = true;
continue;
}
if (body.gone) {

delete now[name];
areaPendingWrite(now);
areasLoad(true);
continue;
}
console.error('Saving the area failed', name, res.status, body);
setSyncStatus('error');
areaRetryLater();
return;
}
if (!areasHavePending() && familySyncState !== 'ok') { areaLoadFailed = false; setSyncStatus('ok'); }
} finally {
areaFlushing = false;
flushFinished();
if (mergedSomething) areaApplyToApp();
if (areaFlushAgain) { areaFlushAgain = false; areasFlush(); }
}
}


async function areasSettle() {
if (areaServer !== true) return;
clearTimeout(areaFlushTimer);
for (let guard = 0; guard < 6; guard++) {
try {
if (areaFlushing) { await areaFlushDone; continue; }
if (!areasHavePending()) return;
await areasFlush();
if (areaFlushing) continue; 
if (areasHavePending()) return; 
} catch (e) { return; }
}
}
window.addEventListener('online', () => { areasFlush(); });

(window.PINN_PARTS = window.PINN_PARTS || []).push('areas');

;
/* js/undo.js */


const UNDO_MS = 7000;
const UNDO_CATCH_MS = 1500; 


const UNDO_ADDON_AREAS = ['pinboard', 'school', 'pets', 'loans', 'polls', 'home'];
const UNDO_CORE_FUND_KEYS = ['recurring', 'contracts', 'savingsGoals', 'depots', 'etfTrades', 'pocketMoney', 'pocketLedger', 'budget', 'categories', 'settlements'];
let undoStep = null; 
function undoBegin(name) {
undoCommit();
undoStep = { name: String(name || ''), auto: false, until: Date.now() + UNDO_MS, catchUntil: Date.now() + UNDO_CATCH_MS, back: [], later: [], shown: false, timer: 0 };
undoArm(undoStep);
return true;
}
function undoArm(step) {
clearTimeout(step.timer);
step.timer = setTimeout(() => { if (undoStep === step) undoCommit(); }, Math.max(0, step.until - Date.now()) + 50);
}

function undoOpen() { return undoStep && Date.now() < undoStep.catchUntil ? undoStep : null; }

function undoHold(back) {
const s = undoOpen();
if (!s) return 0;
s.back.push(back);
if (!s.auto) undoShow(s);
return s.until;
}
function undoLater(fn) {
const s = undoOpen();
if (!s) { fn(); return; }
s.later.push(fn);
}
 

function undoRemoved(before, after) {
const out = [];
const idOf = x => (x && typeof x === 'object' && !Array.isArray(x) && x.id !== undefined && x.id !== null && x.id !== '' ? String(x.id) : '');
const walk = (a, b, key, depth) => {
if (depth > 7 || a === b) return;
if (Array.isArray(a)) {
const now = new Map((Array.isArray(b) ? b : []).map(x => [idOf(x), x]));
a.forEach(x => {
const id = idOf(x);
if (!id) return;
if (now.has(id)) walk(x, now.get(id), key, depth + 1);
else out.push({ id, key });
});
} else if (a && b && typeof a === 'object' && typeof b === 'object') {
Object.keys(a).forEach(k => { if (a[k] && typeof a[k] === 'object') walk(a[k], b[k], key || k, depth + 1); });
}
};
walk(before || {}, after || {}, '', 0);
return out;
}

function undoOnCapture(kind, id, beforeJson, afterJson) {
const s = undoOpen();
if (!s || !beforeJson) return [];
let before, after;
try { before = JSON.parse(beforeJson); after = JSON.parse(afterJson); } catch (e) { return []; }
let gone = undoRemoved(before, after);
if (s.auto) {
gone = gone.filter(x => (kind === 'area' ? UNDO_ADDON_AREAS.includes(id) : !UNDO_CORE_FUND_KEYS.includes(x.key)));
if (!gone.length) return [];
}
s.back.push(() => undoRevert(kind, id, before, after));
undoShow(s);
return gone.map(x => x.id).slice(0, 500);
}
function undoRevert(kind, id, before, after) {
if (kind === 'area') {
const st = areaState[id];
if (!st) return;
const all = collectFamilyState();
const keys = st.keys || [];
const merged = mergeFamilyData(after, before, areaPick(all, keys));
applyFamilyData(JSON.parse(JSON.stringify({ ...composeFamilyState(), ...all, ...merged })));
return;
}
if (finance && id === activeFundId) finance = normalizeFinance(mergeFamilyData(after, before, JSON.parse(JSON.stringify(finance))));
}
 
function undoBar() {
let el = document.getElementById('undoBar');
if (el) return el;
el = document.createElement('div');
el.id = 'undoBar';
el.className = 'undo-bar';
el.setAttribute('role', 'status');
const text = document.createElement('span');
text.className = 'undo-text';
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'undo-btn';
btn.addEventListener('click', undoRun);
const line = document.createElement('i');
line.className = 'undo-line';
el.append(text, btn, line);
document.body.appendChild(el);
return el;
}
function undoShow(s) {
if (s.shown) return;
s.shown = true;
s.until = Date.now() + UNDO_MS;
undoArm(s);
const el = undoBar();
const name = s.name.replace(/\s+/g, ' ').trim();
el.querySelector('.undo-text').textContent = s.text ? s.text : tk('undo.deletedNamed', { name: name.length > 40 ? name.slice(0, 39) + '…' : name || tk('trash.unnamed') });
el.querySelector('.undo-btn').textContent = tk('undo.button');
el.classList.remove('is-on');
void el.offsetWidth; 
el.classList.add('is-on');
}

function undoOffer(text, back) {
undoCommit();
undoStep = { name: '', text, auto: false, until: 0, catchUntil: 0, back: [back], later: [], shown: false, timer: 0 };
undoShow(undoStep);
}
function undoHide() {
const el = document.getElementById('undoBar');
if (el) el.classList.remove('is-on');
}
function undoRun() {
const s = undoStep;
if (!s) return;
undoStep = null;
clearTimeout(s.timer);
undoHide();
s.back.reverse().forEach(fn => { try { fn(); } catch (e) { console.warn('Undo failed', e); } });
persistState();
try { rebuildTaskRecords(); rebuildEvents(); rebuildExpenses(); } catch (e) {   }
rerenderAfterRemoteChange();
try { if (currentView === 'settings') renderSettings(); } catch (e) {   }
}

function undoCommit() {
const s = undoStep;
if (!s) return;
undoStep = null;
clearTimeout(s.timer);
undoHide();
s.later.forEach(fn => { try { fn(); } catch (e) { console.warn('Deleting failed', e); } });
try { undoReleaseHolds(); } catch (e) {   }
}
function undoReleaseHolds() {
if (outboxRead().some(o => o.holdUntil)) outboxReplaceOwn(outboxRead().map(o => { const c = { ...o }; delete c.holdUntil; return c; }));
if (finQueueRead().some(o => o.holdUntil)) finQueueWrite(finQueueRead().map(o => { const c = { ...o }; delete c.holdUntil; return c; }));
(Array.isArray(docOutbox) ? docOutbox : []).forEach(o => { delete o.holdUntil; });
flushOutbox();
finFlushQueue();
docFlush();
}
window.addEventListener('pagehide', undoCommit);

const undoAsk = window.confirm.bind(window);
window.confirm = function (text) {
const yes = undoAsk(text);
if (yes) {
undoCommit();
undoStep = { name: '', auto: true, until: Date.now() + UNDO_CATCH_MS, catchUntil: Date.now() + UNDO_CATCH_MS, back: [], later: [], shown: false, timer: 0 };
undoArm(undoStep);
}
return yes;
};

(window.PINN_PARTS = window.PINN_PARTS || []).push('undo');

;
/* js/calendarsources.js */




function unfoldICS(text) {
if (!text) return '';

return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
}
function unescapeICSText(s) {
return (s || '').replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
}
const ICS_EVENT_COLOR = '#3E7CA6'; 


function hexToRgba(hex, alpha) {
const clean = hex.replace('#', '');
const r = parseInt(clean.substring(0, 2), 16);
const g = parseInt(clean.substring(2, 4), 16);
const b = parseInt(clean.substring(4, 6), 16);
return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}


const PINN_CAL_PREFIX = 'pinn:';
const PINN_CAL_COLORS = ['#2F4B41', '#3E7CA6', '#7A5C8E', '#B85C5C', '#B9842E', '#5C8A3E', '#2A9D8F', '#C0567A', '#D9822B', '#546E7A'];
let pinnCals = [];
function isPinnCalName(n) { return typeof n === 'string' && /^pinn:[a-z0-9]{15}$/.test(n); }
function pinnCalByName(n) { return isPinnCalName(n) ? (pinnCals.find(c => PINN_CAL_PREFIX + c.id === n) || null) : null; }
function readPinnCalsFromIcs(text) {
const list = [];
String(text || '').split(/\r?\n/).forEach(line => {
if (line.indexOf('X-PINN-KALENDER:') !== 0) return;
try { const c = JSON.parse(line.slice(16)); if (c && c.id) list.push(c); } catch (e) {   }
});
return list;
}
function setPinnCals(list) {

const next = (Array.isArray(list) ? list : []).map(c => (window.PINN_API_KEYS ? PINN_API_KEYS.toNew(c) : c));
const changed = JSON.stringify(next) !== JSON.stringify(pinnCals);
pinnCals = next;
if (changed) { try { renderPinnCalSettings(); } catch (e) {   } }
}


function pinnCalForSelected(c) { return !!(c && !c.shared && Array.isArray(c.members) && c.members.length); }
function pinnCalMark(c) { return c.shared ? '' : pinnCalForSelected(c) ? '👥' : '🔒'; }

function pinnCalViewOnly(name) { const c = pinnCalByName(name); return !!(c && c.viewOnly); }

function calendarLabel(name) {
const c = pinnCalByName(name);
if (c) return c.name + (pinnCalMark(c) ? ' ' + pinnCalMark(c) : '') + (c.source === 'apple' ? ' · iCloud' : c.source === 'google' ? ' · Google' : '');
return isPinnCalName(name) ? tk('cal.ownCalendar') : (name || '');
}
function calendarCount() { return appleCalendar.selectedCalendars.length + pinnCals.length; }

function isMinorCalEvent(ev) { return !!(ev && (ev.pinnHoliday === 'schoolHoliday' || ev.pinnHoliday === 'school' || ev.pinnHoliday === 'schule')); }

function calTopRank(ev) { return isMinorCalEvent(ev) || (ev && ev.pinnHoliday === 'trip') ? 1 : 0; }
function minorSortWeight(a, b) { return calTopRank(b) - calTopRank(a); }

function calEventStartMin(ev) {
if (!ev || ev.fullDayFiller || !ev.time) return -1;
const m = String(ev.time).match(/(\d{1,2})\D?(\d{2})/);
return m ? (+m[1]) * 60 + (+m[2]) : -1;
}
function calEventEndMin(ev) {
if (!ev || !ev.endTime) return 24 * 60;
const m = String(ev.endTime).match(/(\d{1,2})\D?(\d{2})/);
return m ? (+m[1]) * 60 + (+m[2]) : 24 * 60;
}



function calListCompare(a, b) {
const w = minorSortWeight(a, b);
if (w) return w;
const sa = calEventStartMin(a), sb = calEventStartMin(b);
if (sa !== sb) return sa - sb;
const ea = calEventEndMin(a), eb = calEventEndMin(b);
if (ea !== eb) return ea - eb;
return String(a.title || '').localeCompare(String(b.title || ''));
}


function colorForCalendarEvent(ev) {
if (ev && (ev.pinnHoliday === 'school' || ev.pinnHoliday === 'schule')) return ev.pinnColor || '#8E5BB5'; 
if (ev && ev.pinnHoliday === 'trip') return ev.pinnColor || '#D9822B'; 
if (ev && ev.pinnHoliday === 'addon') return ev.pinnColor || ICS_EVENT_COLOR; 
if (ev && ev.pinnHoliday) return ev.pinnHoliday === 'schoolHoliday' ? '#2E9C7A' : '#C0392B'; 
const pc = ev && pinnCalByName(ev.pinnCalName); 
if (pc) return pc.color || ICS_EVENT_COLOR;
if (ev && ev.pinnCalName && appleCalendar.calendarColors[ev.pinnCalName]) {
return appleCalendar.calendarColors[ev.pinnCalName];
}
return ICS_EVENT_COLOR;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendarsources');

;
/* js/icsparser.js */


function parseICSDateField(line) {
const idx = line.indexOf(':');
if (idx === -1) return null;
const params = line.slice(0, idx);
const value = line.slice(idx + 1).trim();
const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
if (!m) return null;
const [, y, mo, d, hh, mi, ss, isUtc] = m;
if (hh === undefined || /VALUE=DATE(?!-TIME)/.test(params)) {
return { date: `${y}-${mo}-${d}`, time: null };
}
if (isUtc) {

const dt = new Date(Date.UTC(+y, +mo - 1, +d, +hh, +mi, +(ss || 0)));
const pad = n => String(n).padStart(2, '0');
return { date: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`, time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}` };
}



return { date: `${y}-${mo}-${d}`, time: `${hh}:${mi}` };
}
function parseICSDuration(str) {

const m = (str || '').match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/);
if (!m) return 60;
const days = parseInt(m[1] || '0', 10), hours = parseInt(m[2] || '0', 10), mins = parseInt(m[3] || '0', 10);
return days * 1440 + hours * 60 + mins;
}
function toMinutes(hhmm) { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; }
function pad2(n) { return String(n).padStart(2, '0'); }
function parseRRule(str) {
const rule = {};
str.split(';').forEach(kv => { const [k, v] = kv.split('='); if (k) rule[k] = v; });
return rule;
}






function expandRecurrence(base) {
const rule = parseRRule(base.rrule);
const freq = rule.FREQ;
if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq)) return [base];
const interval = parseInt(rule.INTERVAL || '1', 10) || 1;
const count = rule.COUNT ? parseInt(rule.COUNT, 10) : null;
let untilDate = null;
if (rule.UNTIL) { const u = parseICSDateField('X:' + rule.UNTIL); if (u) untilDate = u.date; }
const windowStart = new Date(); windowStart.setFullYear(windowStart.getFullYear() - 1);
const windowEnd = new Date(); windowEnd.setFullYear(windowEnd.getFullYear() + 2);
const [y, mo, d] = base.startDate.split('-').map(Number);
let cur = new Date(y, mo - 1, d);
const results = [];
let n = 0;
while (cur <= windowEnd && n < 500 && (!count || n < count)) {
const curISO = `${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`;
if (untilDate && curISO > untilDate) break;
const isExcluded = base.exdates && base.exdates.has(curISO);
if (cur >= windowStart && !isExcluded) results.push({ ...base, startDate: curISO });
n++;
if (freq === 'DAILY') cur.setDate(cur.getDate() + interval);
else if (freq === 'WEEKLY') cur.setDate(cur.getDate() + 7 * interval);
else if (freq === 'MONTHLY') cur.setMonth(cur.getMonth() + interval);
else if (freq === 'YEARLY') cur.setFullYear(cur.getFullYear() + interval);
}
return results;
}
function daysBetweenDateStrs(d1, d2) {
const a = new Date(d1 + 'T00:00:00');
const b = new Date(d2 + 'T00:00:00');
return Math.round((b - a) / 86400000);
}
function addDaysToDateStr(dateStr, n) {
const d = new Date(dateStr + 'T00:00:00');
d.setDate(d.getDate() + n);
return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}


function expandMultiDaySpan(occ, spanDays, lastDayEndTime) {
if (spanDays <= 0) return [occ];
const results = [];
for (let i = 0; i <= spanDays; i++) {
const date = addDaysToDateStr(occ.startDate, i);
let time, endTime, fullDayFiller = false;
if (i === 0) {


if (occ.time) { time = occ.time; endTime = '23:59'; }
else { time = '06:00'; endTime = '22:00'; fullDayFiller = true; } 
} else if (i === spanDays) {
if (lastDayEndTime) { time = '00:00'; endTime = lastDayEndTime; }
else { time = '06:00'; endTime = '22:00'; fullDayFiller = true; } 
} else {





time = '06:00';
endTime = '22:00';
fullDayFiller = true;
}
results.push({ ...occ, startDate: date, time, endTime, fullDayFiller });
}
return results;
}
function parseICS(icsText) {
const lines = unfoldICS(icsText).split('\n');
const bases = [];
let cur = null;
let inAlarm = false; 
for (const rawLine of lines) {
const line = rawLine.trim();
if (line === 'BEGIN:VEVENT') { cur = {}; inAlarm = false; continue; }
if (line === 'BEGIN:VALARM') { inAlarm = true; continue; }
if (line === 'END:VALARM') { inAlarm = false; continue; }
if (line === 'END:VEVENT') {
if (cur && cur.dt) {
const startMin = cur.dt.time ? toMinutes(cur.dt.time) : null;
const startDateStr = cur.dt.date;
const isAllDay = !cur.dt.time;
let endDateStr = cur.dtend ? cur.dtend.date : startDateStr;



if (isAllDay && cur.dtend && !cur.dtend.time && endDateStr !== startDateStr) {
endDateStr = addDaysToDateStr(endDateStr, -1);
}

const spanDays = Math.max(0, Math.min(daysBetweenDateStrs(startDateStr, endDateStr), 13));
const lastDayEndTime = (cur.dtend && cur.dtend.time) ? cur.dtend.time : null;
let endTime = null;
if (spanDays === 0) {
if (cur.dtend && cur.dtend.time) endTime = cur.dtend.time;
else if (cur.durationMin != null && startMin != null) {
const endMin = Math.min(startMin + cur.durationMin, 1439);
endTime = `${pad2(Math.floor(endMin / 60))}:${pad2(endMin % 60)}`;
}
}
const base = {
uid: cur.uid || (startDateStr + '-' + (cur.summary || '')),
startDate: startDateStr,
time: cur.dt.time,
endTime,
title: cur.summary || tk('common.untitled'),
rrule: cur.rrule || null,
exdates: cur.exdates || null,
location: cur.location || '',
description: cur.description || '',
pinnHref: cur.pinnHref || '',
pinnCalName: cur.pinnCalName || '',
};
const recurrences = base.rrule ? expandRecurrence(base) : [base];
recurrences.forEach(occ => {
expandMultiDaySpan(occ, spanDays, lastDayEndTime).forEach(o => {
bases.push({
id: 'ics-' + o.uid + '-' + o.startDate,
date: o.startDate,
time: o.time || '',
endTime: o.endTime || null,
title: o.title,
memberId: null,
location: o.location || '',
description: o.description || '',
fullDayFiller: o.fullDayFiller || false,
pinnHref: o.pinnHref || '',
pinnCalName: o.pinnCalName || '',
isRecurring: !!o.rrule,
});
});
});
}
cur = null;
continue;
}
if (!cur) continue;
if (inAlarm) continue; 
if (line.startsWith('SUMMARY')) cur.summary = unescapeICSText(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('UID')) cur.uid = line.slice(line.indexOf(':') + 1);
else if (line.startsWith('DTSTART')) cur.dt = parseICSDateField(line);
else if (line.startsWith('DTEND')) cur.dtend = parseICSDateField(line);
else if (line.startsWith('DURATION')) cur.durationMin = parseICSDuration(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('RRULE')) cur.rrule = line.slice(line.indexOf(':') + 1);
else if (line.startsWith('EXDATE')) {
const idx = line.indexOf(':');
if (idx !== -1) {
const paramsPart = line.slice(0, idx);
const valuesPart = line.slice(idx + 1);
if (!cur.exdates) cur.exdates = new Set();
valuesPart.split(',').forEach(v => {
const parsed = parseICSDateField(paramsPart + ':' + v.trim());
if (parsed) cur.exdates.add(parsed.date);
});
}
}
else if (line.startsWith('LOCATION')) cur.location = unescapeICSText(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('DESCRIPTION')) cur.description = unescapeICSText(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('X-PINN-HREF')) cur.pinnHref = line.slice(line.indexOf(':') + 1).trim();
else if (line.startsWith('X-PINN-CALNAME')) cur.pinnCalName = line.slice(line.indexOf(':') + 1).trim();
}


return bases;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('icsparser');

;
/* js/timelayout.js */


const CAL_STACK_STEP = 14; 
const CAL_STACK_SPAN = 56; 
let calLayoutSeq = 0; 
 
function computeEventLayout(dayEvents) {
const timed = dayEvents.filter(e => e.time).map(e => ({
...e, startMin: toMinutes(e.time), endMin: e.endTime ? toMinutes(e.endTime) : Math.min(toMinutes(e.time) + 60, 1439),
})).sort((a, b) => (a.startMin - b.startMin) || ((b.endMin - b.startMin) - (a.endMin - a.startMin)));
const clusters = [];
let current = [], currentEnd = -1;
timed.forEach(ev => {
ev._key = 'c' + (++calLayoutSeq);
if (current.length === 0 || ev.startMin < currentEnd) {
current.push(ev);
currentEnd = Math.max(currentEnd, ev.endMin);
} else {
clusters.push(current);
current = [ev];
currentEnd = ev.endMin;
}
});
if (current.length) clusters.push(current);
clusters.forEach(cluster => {
const placed = [];
cluster.forEach(ev => {
const under = placed.filter(p => p.startMin < ev.endMin && ev.startMin < p.endMin);
ev._lvl = under.length ? Math.max(...under.map(p => p._lvl)) + 1 : 0;
ev._under = under.map(p => p._key);
placed.push(ev);
});
const depth = placed.reduce((n, ev) => Math.max(n, ev._lvl + 1), 1);

cluster.forEach(ev => { ev._lvlCount = depth; ev._col = ev._lvl; ev._colCount = depth; });
});
return timed;
}

function calStackBox(ev) {
const n = ev._lvlCount || 1;
const step = n > 1 ? Math.min(CAL_STACK_STEP, CAL_STACK_SPAN / (n - 1)) : 0;
const left = (ev._lvl || 0) * step;
return { left, width: 100 - left };
}

function calStackCss(ev, gapPx, tint, line) {
const box = calStackBox(ev);
let css = `left:${box.left}%;width:calc(${box.width}% - ${gapPx}px);z-index:${1 + (ev._lvl || 0)};`;
if (ev._lvl) css += `--cal-tint:${tint};--cal-line:${line};`;
return css;
}
function calStackAttrs(ev) {
return `data-cal-key="${ev._key}" data-cal-lvl="${ev._lvl || 0}" data-cal-under="${(ev._under || []).join(' ')}"`;
}

function calStackApply(block, ev, gapPx, tint, line) {
block.style.cssText += ';' + calStackCss(ev, gapPx, tint, line);
block.dataset.calKey = ev._key;
block.dataset.calLvl = String(ev._lvl || 0);
block.dataset.calUnder = (ev._under || []).join(' ');
if (ev._lvl) block.classList.add('cal-stack');
}



function calStackTexts(root) {
if (!root || !root.offsetHeight) return;
const blocks = Array.from(root.querySelectorAll('[data-cal-key]'));
if (!blocks.some(b => b.dataset.calUnder)) return;
const byKey = new Map(blocks.map(b => [b.dataset.calKey, b]));
const textBottom = (b) => {
let max = 0;
b.querySelectorAll('.cal-ev-txt').forEach(t => { max = Math.max(max, t.offsetTop + t.offsetHeight); });
return max;
};
blocks
.filter(b => b.dataset.calUnder)
.sort((a, b) => Number(a.dataset.calLvl) - Number(b.dataset.calLvl))
.forEach(b => {
if (b.offsetParent === null) return;
let need = 0;
b.dataset.calUnder.split(' ').forEach(k => {
const a = byKey.get(k);
if (!a || a.offsetParent !== b.offsetParent) return;
need = Math.max(need, a.offsetTop + textBottom(a) - b.offsetTop);
});
if (need <= 1) return;
const cs = getComputedStyle(b);
const pad = parseFloat(cs.paddingTop) || 0;
const radius = parseFloat(cs.borderTopLeftRadius) || 6;
const cut = Math.ceil(need + 1);
b.style.paddingTop = (cut + pad) + 'px';
b.style.clipPath = `inset(${cut}px 0 0 0 round ${radius}px)`;
b.style.setProperty('--cal-push', cut + 'px');
b.classList.add('cal-pushed');

const want = textBottom(b) + (parseFloat(cs.paddingBottom) || 0) + 1;
if (b.offsetHeight < want) b.style.height = want + 'px';
});
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('timelayout');

;
/* js/eventdetails.js */




let expandedEventEl = null;
function attachLongPress(el, getEvent) {
let timer = null;
let startX = 0, startY = 0, moved = false;
let fired = false;
let ended = false; 
const HOLD_MS = 480;
const TOLERANCE = 12;
el.addEventListener('pointerdown', (e) => {
moved = false;
fired = false;
ended = false;
startX = e.clientX; startY = e.clientY;
clearTimeout(timer);
ctArm(getEvent, el, e, () => { ended = true; fired = false; moved = true; clearTimeout(timer); });
timer = setTimeout(() => {
if (!moved) {
fired = true;
showEventDetail(getEvent(), el);
ctHold(getEvent(), el, e);
}
}, HOLD_MS);
});
el.addEventListener('pointermove', (e) => {
if (ended) return;
if (Math.abs(e.clientX - startX) > TOLERANCE || Math.abs(e.clientY - startY) > TOLERANCE) {
if (ctTryDrag(getEvent(), el, e, fired)) { ended = true; fired = false; }
moved = true;
clearTimeout(timer);
}
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(type => {
el.addEventListener(type, () => {
clearTimeout(timer);



if (fired) { armCloseOnNextInteraction(); fired = false; }
});
});

el.addEventListener('contextmenu', (e) => e.preventDefault());
}
function outsidePopoverPointerDown(e) {


if (e.target.closest('#eventDetailPopover')) return;
document.removeEventListener('pointerdown', outsidePopoverPointerDown, true);
closeEventDetail();
}
function armCloseOnNextInteraction() {
document.removeEventListener('pointerdown', outsidePopoverPointerDown, true);
setTimeout(() => {
document.addEventListener('pointerdown', outsidePopoverPointerDown, { capture: true });
}, 80);
}
let eventDetailHideTimer = null;
let currentDetailEvent = null;
function showEventDetail(ev, anchorEl) {
currentDetailEvent = ev;


clearTimeout(eventDetailHideTimer);
if (expandedEventEl && expandedEventEl !== anchorEl) expandedEventEl.classList.remove('event-expanded');
expandedEventEl = anchorEl;
anchorEl.classList.add('event-expanded');
document.getElementById('eventDetailTitle').textContent = ev.title;
const dateObj = new Date(ev.date + 'T00:00:00');
const dateStr = dateObj.toLocaleDateString(sysLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeStr = ev.fullDayFiller || !ev.time ? tk('cal.allDay')
: (ev.endTime ? tk('cal.timeRange', { from: ev.time, to: ev.endTime }) : tk('cal.timeAt', { time: ev.time }));
document.getElementById('eventDetailWhen').textContent = `${dateStr} · ${timeStr}`;
const locEl = document.getElementById('eventDetailLocation');
if (ev.location) { locEl.textContent = '📍 ' + ev.location; locEl.classList.remove('hidden'); }
else locEl.classList.add('hidden');
const calNameEl = document.getElementById('eventDetailCalName');
const viewOnly = pinnCalViewOnly(ev.pinnCalName); 
if (ev.pinnCalName && (calendarCount() > 1 || viewOnly)) {
calNameEl.textContent = '🗓 ' + calendarLabel(ev.pinnCalName) + (viewOnly ? ' · ' + tk('calForm.viewOnly') : '');
calNameEl.classList.remove('hidden');
} else {
calNameEl.classList.add('hidden');
}
const descEl = document.getElementById('eventDetailDescription');
if (ev.description) { descEl.textContent = localizeNotes(ev.description); descEl.classList.remove('hidden'); }
else descEl.classList.add('hidden');


const calDate = new Date(ev.date + 'T' + (ev.time || '00:00') + ':00');
const coreDataSeconds = Math.floor(calDate.getTime() / 1000) - 978307200;
document.getElementById('eventDetailCalendarLink').href = 'calshow:' + coreDataSeconds;
const deleteBtn = document.getElementById('eventDetailDeleteBtn');
const deleteStatus = document.getElementById('eventDetailDeleteStatus');
deleteStatus.textContent = '';
deleteBtn.disabled = false;
deleteBtn.textContent = tk('event.delete');
deleteBtn.classList.toggle('hidden', !ev.pinnHref || viewOnly);

const isHoliday = !!ev.pinnHoliday;
if (isHoliday) {
calNameEl.textContent = ev.pinnBadge ? String(ev.pinnBadge) : ev.pinnHoliday === 'schoolHoliday' ? tk('event.badge.schoolHolidays') : ev.pinnHoliday === 'schule' ? tk('event.badge.school') : ev.pinnHoliday === 'trip' ? tk('event.badge.trip') : tk('event.badge.holiday');
calNameEl.classList.remove('hidden');
}
renderEventDetailLinks(ev);
const linkedApple = !!(pinnCalByName(ev.pinnCalName) && pinnCalByName(ev.pinnCalName).source === 'apple');
document.getElementById('eventDetailCalendarLink').classList.toggle('hidden', isHoliday || (isPinnCalName(ev.pinnCalName) && !linkedApple)); 
const editBtn = document.getElementById('eventDetailEditBtn');

let evChatBtn = document.getElementById('eventDetailChatBtn');
if (!evChatBtn && editBtn.parentElement) {
evChatBtn = document.createElement('button'); evChatBtn.id = 'eventDetailChatBtn'; evChatBtn.type = 'button';
evChatBtn.className = 'text-xs text-pine hover:underline font-medium mr-3';
editBtn.parentElement.insertBefore(evChatBtn, editBtn);
}
if (evChatBtn) {
evChatBtn.textContent = '💬 ' + tk('chat.discuss');
evChatBtn.classList.toggle('hidden', isHoliday || !(typeof paCanShare === 'function' && paCanShare()));
evChatBtn.onclick = () => paShare({ k: 'event', id: ev.date + '|' + (ev.title || ''), ti: (ev.title || '') + ' · ' + dateStr }, closeEventDetail);
}
editBtn.classList.toggle('hidden', isHoliday || viewOnly);
const noButtons = isHoliday || (viewOnly && (!evChatBtn || evChatBtn.classList.contains('hidden')));
if (editBtn.parentElement) editBtn.parentElement.classList.toggle('hidden', noButtons);
const popover = document.getElementById('eventDetailPopover');
popover.classList.remove('hidden');
popover.scrollTop = 0;
const rect = anchorEl.getBoundingClientRect();
const popW = 288;
let left = rect.left + rect.width / 2 - popW / 2;
left = Math.max(8, Math.min(left, window.innerWidth - popW - 8));
let top = rect.bottom + 10;

const height = popover.offsetHeight;
if (top + height > window.innerHeight - 8) top = rect.top - 10 - height; 
top = Math.max(8, Math.min(top, window.innerHeight - height - 8));
popover.style.left = left + 'px';
popover.style.top = top + 'px';
requestAnimationFrame(() => popover.classList.add('open'));
}


function renderEventDetailLinks(ev) {
const box = document.getElementById('eventDetailLinks');
if (!box) return;
const links = [];
const canLists = isViewAllowed('lists') && !isCurrentUserGuest();
if (ev.pinnHoliday === 'trip' && ev.pinnTripList) {
if (canLists) links.push(['list', tk('event.link.packList'), ev.pinnTripList]);
links.push(['wx', tk('event.link.tripWeather'), ev.pinnTripList]);
} else if (!ev.pinnHoliday && canLists && calTravelKind(ev.title)) {
const r = calEventRange(ev);
const have = calPackListForRange(r.from, r.to);
if (have) links.push(['list', tk('event.link.packList'), have.id]);
else links.push(['new', tk('event.link.newPackList'), '']);
}

const own = typeof paCallAll === 'function' ? paCallAll('event.links', ev).flat().filter(x => x && x.label && (x.href || typeof x.run === 'function')) : [];
box.innerHTML = links.map(([k, label, id]) => `<button type="button" class="ev-link-btn" data-evlink="${k}" data-id="${escapeHtml(id)}">${escapeHtml(label)}</button>`).join('')
+ own.map((x, i) => (x.href ? `<a class="ev-link-btn" href="${famAttr(x.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.label)}</a>` : `<button type="button" class="ev-link-btn" data-evown="${i}">${escapeHtml(x.label)}</button>`)).join('');
box.classList.toggle('hidden', !links.length && !own.length);
box.querySelectorAll('[data-evown]').forEach(b => b.addEventListener('click', () => { closeEventDetail(); own[Number(b.dataset.evown)].run(); }));
box.querySelectorAll('[data-evlink]').forEach(b => b.addEventListener('click', () => {
const k = b.dataset.evlink, id = b.dataset.id;
closeEventDetail();
if (k === 'list') { setView('lists'); lsOpenList(id); }
else if (k === 'wx') wxOpen(id);
else if (k === 'new') {
const r = calEventRange(ev);
lsStartPackFromEvent({ title: ev.title, from: r.from, until: r.to, place: ev.location || '', kind: calTravelKind(ev.title) });
}
}));
}
function closeEventDetail() {
const popover = document.getElementById('eventDetailPopover');
popover.classList.remove('open');
document.removeEventListener('pointerdown', outsidePopoverPointerDown, true);
clearTimeout(eventDetailHideTimer);
eventDetailHideTimer = setTimeout(() => popover.classList.add('hidden'), 160);
if (expandedEventEl) { expandedEventEl.classList.remove('event-expanded'); expandedEventEl = null; }
}
document.getElementById('closeEventDetailBtn').addEventListener('click', (e) => {
e.stopPropagation();
closeEventDetail();
});
document.getElementById('eventDetailDeleteBtn').addEventListener('click', async (e) => {
e.stopPropagation();
const ev = currentDetailEvent;
if (!ev || !ev.pinnHref || pinnCalViewOnly(ev.pinnCalName)) return;

if (ev.isRecurring && !confirm(tk('event.confirmDeleteSeries', { title: ev.title }))) return;
undoBegin(ev.title);



queueEventDelete(ev.pinnHref);
closeEventDetail();
rebuildEvents();
renderCalendar();
renderTasks();
await flushOutbox();
notifyIfQueuedOffline();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('eventdetails');

;
/* js/calendarfile.js */


var icsLastParsedAt = 0;
async function syncAppleCalendarFile(showErrors) {
try {
const res = await apiFetch(ICS_URL + '?t=' + Date.now(), { cache: 'no-store' });
if (!res.ok) throw new Error('HTTP ' + res.status);
const text = await res.text();


if (!showErrors && text === icsCacheText && icsLastParsedAt && Date.now() - icsLastParsedAt < 10 * 60 * 1000) {
lastIcsSync = new Date();
updateCalendarSyncStatus();
return;
}
eventsServer = parseICS(text);
setPinnCals(readPinnCalsFromIcs(text));
icsLastParsedAt = Date.now();
if (text !== icsCacheText) { icsCacheText = text; writeIcsCache(text); }
rebuildEvents();
lastIcsSync = new Date();
updateCalendarSyncStatus();
renderCalendar();
renderTasks();
} catch (err) {
console.error('Import of the Apple calendar failed', err);

if (!icsCacheText) {
const cached = await readIcsCache();
if (cached) {
icsCacheText = cached;
try { eventsServer = parseICS(cached); } catch (e) { eventsServer = []; }
setPinnCals(readPinnCalsFromIcs(cached));
}
}
rebuildEvents();
renderCalendar();
renderTasks();
if (showErrors) updateCalendarSyncStatus(err);
}
}


var calOpenSyncAt = 0;
async function calSyncOnOpen() {
if (document.visibilityState !== 'visible' || navigator.onLine === false || Date.now() - calOpenSyncAt < 3 * 60 * 1000) return;
calOpenSyncAt = Date.now();
try {
const res = await apiFetch('/api/pinn/calendar/opened', { method: 'POST' });
const body = res.ok ? await res.json() : {};
if (body.synced) await syncAppleCalendarFile(false);
} catch (err) {   }
}
function updateCalendarSyncStatus(err) {
const el = document.getElementById('icsSyncStatus');
if (!el) return;
if (err) {
el.textContent = tk('cal.icsFailed', { error: err.message });
el.classList.add('text-red-500');
} else {
el.textContent = lastIcsSync
? tk('cal.icsLoaded', { time: lastIcsSync.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' }), n: events.length })
: tk('common.notLoadedYet');
el.classList.remove('text-red-500');
}
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendarfile');

;
/* js/weather.js */


var weatherLoading = false;

var LS_WX_PLACES = 'pinn.weatherPlaces';
var wxPlaces = []; 
var wxCityWeather = {}; 


var WX_FORMER_ROW_KEYS = { auf: 'sunrise', unter: 'sunset', tag: 'isDay' };
function wxDataNew(v) {
const K = window.PINN_API_KEYS;
const fix = (x) => {
if (Array.isArray(x)) return x.map(fix);
if (!x || typeof x !== 'object') return x;
const out = {};
Object.keys(x).forEach(k => { const n = Object.prototype.hasOwnProperty.call(WX_FORMER_ROW_KEYS, k) ? WX_FORMER_ROW_KEYS[k] : k; out[n] = fix(x[k]); });
return out;
};
try { return fix(K ? K.deepNew(v) : v); } catch (e) { return v; }
}
async function fetchWeather() {
if (weatherLoading) return;
const loggedIn = !!(pb && pb.authStore && pb.authStore.token);
const payload = {};
if (!loggedIn) {
const dash = readDashboardConfig();
if (!dash) return;
payload.key = dash.key;
}
let fallback = null;
try { fallback = weatherLocation; } catch (e) { fallback = null; }
if (!homeInfo && fallback && fallback.lat != null && fallback.lon != null) {
payload.lat = fallback.lat;
payload.lon = fallback.lon;
}
weatherLoading = true;
try {
const opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) };
const res = loggedIn ? await apiFetch('/api/pinn/residence/weather', opts) : await fetch('/api/pinn/residence/weather', opts);
if (res.status === 404) throw new Error(tk('weather.hookMissing'));
const data = await res.json();

if (data.noPlace) {
weatherNoLocation = true;
weatherData = null;
} else if (data.error || !data.current) {
throw new Error(data.error || tk('weather.noWeatherData'));
} else {
const c = data.current;
weatherData = c.temp != null ? { temp: c.temp, code: c.code, uv: c.uv, feels: c.feels, wind: c.wind, humidity: c.humidity } : null;

weatherDaily = wxBuildDaily(data, (fallback && fallback.label) || '');
paCall('house.weatherChanged'); 
try { localStorage.setItem(LS_WEATHER_DAILY, JSON.stringify(weatherDaily)); } catch (e) {   }
weatherNoLocation = false;
}
} catch (err) {
console.error('Weather request failed', err);
} finally {
weatherLoading = false;
}
tickClock();
if (dashClockTimer) tickDashboardClock();
renderWeatherTile();
try { const ov = document.getElementById('wxOverlay'); if (ov && !ov.classList.contains('hidden') && wxState.place === 'home') wxRender(); } catch (e) {   }
}





function wxBuildDaily(data, label) {
const d = data || {};
const c = d.current || null;
return {
label: d.city || label || '',
ts: Date.now(),
source: 'qweather',
current: c ? { temp: c.temp, code: c.code, uv: c.uv, feels: c.feels, wind: c.wind, humidity: c.humidity } : null,
days: (Array.isArray(d.days) ? d.days : []).map(x => Object.assign({}, x, { date: String(x.date) })),
past: (Array.isArray(d.past) ? d.past : []).map(x => ({ date: String(x.date), mm: x.mm, max: x.max, min: x.min })),
aqi: (d.aqi && typeof d.aqi === 'object') ? d.aqi : null,
warnings: (Array.isArray(d.warnings) ? d.warnings : []).filter(w => w && (w.title || w.text || w.headline || w.description || w.instruction)).slice(0, 4),
pastSince: d.pastSince || '',
attribution: d.attribution || 'QWeather',
};
}

function wxNormalizeDaily(d) {
if (!d) return d;
if (!Array.isArray(d.days)) d.days = [];
if (!Array.isArray(d.past)) d.past = [];
d.aqi = (d.aqi && typeof d.aqi === 'object') ? d.aqi : null;
d.warnings = (Array.isArray(d.warnings) ? d.warnings : []).filter(w => w && (w.title || w.text || w.headline || w.description || w.instruction)).slice(0, 4);
d.pastSince = d.pastSince || '';
d.attribution = d.attribution || 'QWeather';
d.source = 'qweather';
return d;
}
 
async function fetchWeatherCity(place) {
if (!place || place.lat == null || place.lon == null) return null;
const id = String(place.id != null ? place.id : (place.lat + ',' + place.lon));
const old = wxCityWeather[id];
if (old && Date.now() - (Number(old.ts) || 0) < 30 * 60 * 1000) return old;
const res = await apiFetch('/api/pinn/residence/weather', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lat: place.lat, lon: place.lon }) });
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error || !body.current) throw new Error(body.error || tk('weather.noWeatherData'));
const daily = wxBuildDaily(body, place.title || '');
daily.label = daily.label || place.title || '';
wxCityWeather[id] = daily;
return daily;
}


function wxPlacesRead() {
try {
const c = JSON.parse(localStorage.getItem(LS_WX_PLACES) || 'null');
if (Array.isArray(c)) wxPlaces = c.filter(p => p && p.title);
} catch (e) { wxPlaces = []; }
return wxPlaces;
}
function wxPlacesWrite(list) {
wxPlaces = (Array.isArray(list) ? list : []).filter(p => p && p.title).map(p => Object.assign({}, p, {
id: String(p.id != null ? p.id : (p.lat + ',' + p.lon)),
}));
try { localStorage.setItem(LS_WX_PLACES, JSON.stringify(wxPlaces)); } catch (e) {   }
return wxPlaces;
}
async function wxPlacesLoad() {
wxPlacesRead();
try {
const res = await apiFetch('/api/pinn/residence/weather-places', { cache: 'no-store' });
if (res.status === 404) return wxPlaces; 
const body = await res.json().catch(() => ({}));
if (Array.isArray(body.places)) wxPlacesWrite(body.places);
} catch (e) {   }
return wxPlaces;
}
async function wxPlacesAdd(place) {
const res = await apiFetch('/api/pinn/residence/weather-places', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: place.title, addition: place.addition || '', lat: place.lat, lon: place.lon, country: place.country || '' }) });
const body = await res.json().catch(() => ({}));

if (res.status === 404) {
const id = String(place.id != null ? place.id : (place.lat + ',' + place.lon));
const list = wxPlacesRead().filter(p => String(p.id) !== id);
list.push(Object.assign({}, place, { id: id }));
wxPlacesWrite(list);
return wxPlaces;
}
if (!res.ok || body.error) throw new Error(body.error || tk('common.saveFailed'));
if (Array.isArray(body.places)) wxPlacesWrite(body.places);
else await wxPlacesLoad();
return wxPlaces;
}
async function wxPlacesRemove(id) {
const res = await apiFetch('/api/pinn/residence/weather-places/remove', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id }) });
const body = await res.json().catch(() => ({}));
if (res.status === 404) return wxPlacesWrite(wxPlacesRead().filter(p => String(p.id) !== String(id)));
if (!res.ok || body.error) throw new Error(body.error || tk('common.removeFailed'));
if (Array.isArray(body.places)) wxPlacesWrite(body.places);
else await wxPlacesLoad();
return wxPlaces;
}

function initWeather() {
fetchWeather();
wxPlacesLoad();
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('weather');

;
/* js/residence.js */




var LS_HOME = 'pinn.home'; 
var LS_HOME_STATE = 'pinn.homeState'; 
var homeInfo = null; 
var homeOptions = null; 
var homeCanEdit = false;
var homeServerMissing = false;
var homeLoading = false;

var HOME_STATES_CN = {
'CN-AH': ['安徽省', 'Anhui'], 'CN-BJ': ['北京市', 'Beijing'], 'CN-CQ': ['重庆市', 'Chongqing'], 'CN-FJ': ['福建省', 'Fujian'],
'CN-GD': ['广东省', 'Guangdong'], 'CN-GS': ['甘肃省', 'Gansu'], 'CN-GX': ['广西壮族自治区', 'Guangxi'], 'CN-GZ': ['贵州省', 'Guizhou'],
'CN-HA': ['河南省', 'Henan'], 'CN-HB': ['湖北省', 'Hubei'], 'CN-HE': ['河北省', 'Hebei'], 'CN-HI': ['海南省', 'Hainan'],
'CN-HK': ['香港特别行政区', 'Hong Kong'], 'CN-HL': ['黑龙江省', 'Heilongjiang'], 'CN-HN': ['湖南省', 'Hunan'],
'CN-JL': ['吉林省', 'Jilin'], 'CN-JS': ['江苏省', 'Jiangsu'], 'CN-JX': ['江西省', 'Jiangxi'], 'CN-LN': ['辽宁省', 'Liaoning'],
'CN-MO': ['澳门特别行政区', 'Macao'], 'CN-NM': ['内蒙古自治区', 'Inner Mongolia'], 'CN-NX': ['宁夏回族自治区', 'Ningxia'],
'CN-QH': ['青海省', 'Qinghai'], 'CN-SC': ['四川省', 'Sichuan'], 'CN-SD': ['山东省', 'Shandong'], 'CN-SH': ['上海市', 'Shanghai'],
'CN-SN': ['陕西省', 'Shaanxi'], 'CN-SX': ['山西省', 'Shanxi'], 'CN-TJ': ['天津市', 'Tianjin'], 'CN-TW': ['台湾省', 'Taiwan'],
'CN-XJ': ['新疆维吾尔自治区', 'Xinjiang'], 'CN-XZ': ['西藏自治区', 'Tibet'], 'CN-YN': ['云南省', 'Yunnan'], 'CN-ZJ': ['浙江省', 'Zhejiang'],
};


function homeStatesOfCountry() {
return homeCountry() === 'CN' ? HOME_STATES_CN : {};
}

var HOME_COUNTRIES = (function () {
var all = {};
Object.keys(HOME_STATES_CN).forEach(function (k) { all[k] = HOME_STATES_CN[k][0]; });
if (typeof Proxy !== 'function') return all;

return new Proxy(all, {
ownKeys: function () { return Object.keys(homeStatesOfCountry()); },
getOwnPropertyDescriptor: function (t, k) {
if (Object.prototype.hasOwnProperty.call(all, k)) return { value: all[k], enumerable: true, configurable: true, writable: true };
return undefined;
},
get: function (t, k) { return all[k]; },
});
})();

function homeCountry() {
const c = String((homeInfo && homeInfo.country) || '').toUpperCase();
if (c) return c;
try { if (window.PINN_REGION && PINN_REGION.countryCode) return String(PINN_REGION.countryCode).toUpperCase(); } catch (e) {   }
return '';
}

var HOME_FORMER_KEYS = { calendar: 'kalender' };

function homeWithFormer(o) {
try { if (o && window.PINN_API_KEYS) PINN_API_KEYS.formerGetters(o, 0, HOME_FORMER_KEYS); } catch (e) {   }
return o;
}

function homeCacheNew(c) {
if (!c || typeof c !== 'object' || c.family !== undefined || c.familie === undefined) return c;
const K = window.PINN_API_KEYS;
const conv = (o) => {
if (!o || !K) return o || null;

const c = Object.assign({}, o);
if (c.kalender && !c.calendar) { c.calendar = c.kalender; delete c.kalender; }
return K.deepNew(c);
};
return { family: c.familie, home: conv(c.zuhause), options: conv(c.optionen), canEdit: !!c.darf, ts: c.ts };
}
function homeLoadCache(familyId) {
homeInfo = null;
homeOptions = null;
if (!familyId) return;
try {
const c = homeCacheNew(JSON.parse(localStorage.getItem(LS_HOME) || 'null'));
if (c && c.family === familyId) {
homeInfo = homeWithFormer(c.home || null);
homeOptions = homeWithFormer(c.options || null);
homeCanEdit = !!c.canEdit;
}
} catch (e) {   }
}
function homeWriteCache(familyId) {
try { localStorage.setItem(LS_HOME, JSON.stringify({ family: familyId, home: homeInfo, options: homeOptions, canEdit: homeCanEdit, ts: Date.now() })); } catch (e) {   }
}
function homeState() {
const s = (homeOptions && homeOptions.state) || (homeInfo && homeInfo.state) || '';
if (s) return s;

return homeLocalState();
}

function homeLocalState() {
try {
const o = JSON.parse(localStorage.getItem(LS_HOME_STATE) || 'null');
if (o && typeof o.state === 'string' && o.state) return o.state;
} catch (e) {   }
return '';
}
function homeSaveLocalState(code) {
try {
if (code) localStorage.setItem(LS_HOME_STATE, JSON.stringify({ state: code, ts: Date.now() }));
else localStorage.removeItem(LS_HOME_STATE);
} catch (e) {   }
}

function homeApply(body, familyId) {
const before = JSON.stringify([homeInfo, homeOptions]);
homeInfo = homeWithFormer(body && body.home ? body.home : null);
homeOptions = homeWithFormer(body && body.options ? body.options : null);
if (body && typeof body.canEdit === 'boolean') homeCanEdit = body.canEdit;

const st = (homeOptions && homeOptions.state) || (homeInfo && homeInfo.state) || '';
if (st) homeSaveLocalState(st);
homeWriteCache(familyId);
if (before !== JSON.stringify([homeInfo, homeOptions])) homeChanged();
else { try { renderHomeSettings(); } catch (e) {   } }
}

document.addEventListener('change', (ev) => {
const el = ev.target;
if (!el || el.id !== 'homeStateSelect') return;
homeSaveLocalState(String(el.value || ''));
hcInvalidate();
try { rebuildEvents(); renderCalendar(); } catch (e) {   }
});
function homeChanged() {
initWeather();
hcInvalidate();
hcLoadSchoolHolidays(false);
try { rebuildEvents(); renderCalendar(); } catch (e) {   }
try { renderHomeSettings(); } catch (e) {   }
try { renderWeatherTile(); } catch (e) {   }
try { if (kidPageMemberId) renderKidPage(); } catch (e) {   }
try { paCall('location.homeChanged'); } catch (e) {   }
}
async function loadHome() {
const fam = outboxFamily();
if (!fam || homeLoading) return;
homeLoading = true;
try {
const res = await apiFetch('/api/pinn/residence', { cache: 'no-store' });
if (res.status === 404) { homeServerMissing = true; try { renderHomeSettings(); } catch (e) {   } return; }
if (!res.ok) return;
const body = await res.json();
homeServerMissing = false;
homeApply(body, fam);
} catch (e) {
 
} finally {
homeLoading = false;
}
}
 
function sunTimesFor(date, lat, lon) {
const rad = Math.PI / 180;
const noonMs = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
const n = Math.round(noonMs / 86400000 + 2440587.5 - 2451545.0);
const jStar = n - lon / 360;
const M = ((357.5291 + 0.98560028 * jStar) % 360 + 360) % 360;
const Mr = M * rad;
const C = 1.9148 * Math.sin(Mr) + 0.02 * Math.sin(2 * Mr) + 0.0003 * Math.sin(3 * Mr);
const L = (M + C + 180 + 102.9372) % 360;
const Lr = L * rad;
const jTransit = 2451545.0 + jStar + 0.0053 * Math.sin(Mr) - 0.0069 * Math.sin(2 * Lr);
const sinD = Math.sin(Lr) * Math.sin(23.4397 * rad);
const cosD = Math.cos(Math.asin(sinD));
const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * sinD) / (Math.cos(lat * rad) * cosD);
if (cosW > 1 || cosW < -1) return { sunrise: null, sunset: null, polar: cosW > 1 ? 'night' : 'day' };
const w = Math.acos(cosW) / rad;
const toDate = (J) => new Date((J - 2440587.5) * 86400000);
return { sunrise: toDate(jTransit - w / 360), sunset: toDate(jTransit + w / 360) };
}
function homeSunTimes(date) {
if (!homeInfo || !isFinite(homeInfo.lat) || !isFinite(homeInfo.lon)) return null;
const st = sunTimesFor(date || new Date(), Number(homeInfo.lat), Number(homeInfo.lon));

Object.defineProperties(st, { auf: { get() { return this.sunrise; } }, unter: { get() { return this.sunset; } } });
return st;
}
function homeFmtTime(d) { return d ? d.toLocaleTimeString(PINN_I18N.language.locale, { hour: '2-digit', minute: '2-digit' }) : '–'; }
function homeSunLine(date) {
const st = homeSunTimes(date);
if (!st || !st.sunrise) return '';
return `🌅 ${homeFmtTime(st.sunrise)} · 🌇 ${homeFmtTime(st.sunset)}`;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('residence');

;
/* js/holidays.js */


 
var hcSig = '';
var hcList = [];
var hcLoadingSchool = false;
function hcInvalidate() { hcSig = ''; }
 

var HC_LUNAR = [
0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,
0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x055c0,0x0ab60,0x096d5,0x092e0,
0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,
0x0a2e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,
0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,
0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,
0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,0x0d520,
];

var HC_TERMS = [0,21208,42467,63836,85337,107014,128867,150921,173149,195551,218072,240693,263343,285989,308563,331033,353350,375494,397447,419210,440795,462224,483532,504758];
function hcLunarLeapMonth(y) { return HC_LUNAR[y - 1900] & 0xf; }
function hcLunarLeapDays(y) { return hcLunarLeapMonth(y) ? ((HC_LUNAR[y - 1900] & 0x10000) ? 30 : 29) : 0; }
function hcLunarMonthDays(y, m) { return (HC_LUNAR[y - 1900] & (0x10000 >> m)) ? 30 : 29; }
function hcLunarYearDays(y) {
let sum = 348;
for (let i = 0x8000; i > 0x8; i >>= 1) sum += (HC_LUNAR[y - 1900] & i) ? 1 : 0;
return sum + hcLunarLeapDays(y);
}

function hcLunarToSolar(y, m, d, leap) {
if (y < 1900 || y > 2100) return '';
let offset = 0;
for (let i = 1900; i < y; i++) offset += hcLunarYearDays(i);
const lm = hcLunarLeapMonth(y);
for (let i = 1; i < m; i++) {
offset += hcLunarMonthDays(y, i);
if (lm > 0 && i === lm) offset += hcLunarLeapDays(y);
}
if (leap) offset += hcLunarMonthDays(y, m);
offset += d - 1;
const t = new Date(Date.UTC(1900, 0, 31) + offset * 86400000);
return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
}

function hcTermDay(y, n) {
const t = new Date((31556925974.7 * (y - 1900) + HC_TERMS[n] * 60000) + Date.UTC(1900, 0, 6, 2, 5));
return t.getUTCDate();
}

function hcShift(iso, n) {
const p = String(iso).split('-');
const t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]) + n * 86400000);
return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
}

function hcAppIsZh() {
try { return !!(window.PINN_I18N && PINN_I18N.current === 'zh'); } catch (e) { return false; }
}


function hcCnPublicHolidays(y) {
if (y < 1901 || y > 2100) return [];
const zh = hcAppIsZh();
const nm = (a, b) => (zh ? a : b);
const cny = hcLunarToSolar(y, 1, 1, false);
if (!cny) return [];
const rows = [
[y + '-01-01', nm('元旦', "New Year's Day")],
[hcShift(cny, -1), nm('除夕', "Chinese New Year's Eve")],
[cny, nm('春节', 'Spring Festival')],
[hcShift(cny, 1), nm('春节', 'Spring Festival')],
[hcShift(cny, 2), nm('春节', 'Spring Festival')],
[y + '-04-' + pad2(hcTermDay(y, 6)), nm('清明节', 'Qingming Festival')],
[y + '-05-01', nm('劳动节', 'Labour Day')],
[y + '-05-02', nm('劳动节', 'Labour Day')],
[hcLunarToSolar(y, 5, 5, false), nm('端午节', 'Dragon Boat Festival')],
[hcLunarToSolar(y, 8, 15, false), nm('中秋节', 'Mid-Autumn Festival')],
[y + '-10-01', nm('国庆节', 'National Day')],
[y + '-10-02', nm('国庆节', 'National Day')],
[y + '-10-03', nm('国庆节', 'National Day')],
];

const byDate = new Map();
rows.filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r[0])).forEach(r => {
const old = byDate.get(r[0]);
byDate.set(r[0], old ? { date: r[0], name: old.name + ' · ' + r[1], regional: false } : { date: r[0], name: r[1], regional: false });
});
return Array.from(byDate.values()).sort((a, b) => (a.date < b.date ? -1 : (a.date > b.date ? 1 : 0)));
}

function hcHolidayData(y) {
try {
const list = typeof paCall === 'function' ? paCall('cnfest.holidays', y) : undefined;
if (Array.isArray(list) && list.length) {

return list.filter(h => h && /^\d{4}-\d{2}-\d{2}$/.test(String(h.date || '')) && h.isOff !== false)
.map(h => ({ date: h.date, name: String(h.name || ''), regional: false }));
}
} catch (e) {   }
return hcCnPublicHolidays(y);
}
function hcPublicHolidays(y) {
return hcHolidayData(y);
}
function hcIsHoliday(date) {
const y = Number(String(date).slice(0, 4));
if (!(y >= 1901 && y <= 2100)) return false;
try {
if (typeof paCall === 'function') {
const r = paCall('cnfest.isHoliday', date);
if (r === true || r === false) return r;
}
} catch (e) {   }
return hcHolidayData(y).some(h => h.date === date);
}

function hcMakeupWorkdays(y) {
try {
const list = typeof paCall === 'function' ? paCall('cnfest.makeupWorkdays', y) : undefined;
if (Array.isArray(list)) return list.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(String(d)));
} catch (e) {   }
return [];
}



function hcSchoolBreaks(y) {
const zh = hcAppIsZh();
return [
{ name: zh ? '寒假（估算）' : 'Winter break (est.)', from: y + '-01-15', until: y + '-02-15' },
{ name: zh ? '暑假（估算）' : 'Summer break (est.)', from: y + '-07-01', until: y + '-08-31' },
];
}



async function hcLoadSchoolHolidays(force) {
hcLoadingSchool = false;
hcInvalidate();
return undefined;
}
function hcFmtDate(d) {
const p = String(d).split('-');
if (p.length !== 3) return d;
try { return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return `${p[2]}.${p[1]}.${p[0]}`; }
}

function homeStateLabel(bl) {

if (typeof HOME_STATES_CN !== 'undefined' && HOME_STATES_CN[bl]) {
return hcAppIsZh() ? HOME_STATES_CN[bl][0] : HOME_STATES_CN[bl][1];
}
return ((typeof HOME_COUNTRIES !== 'undefined' && HOME_COUNTRIES[bl]) || bl);
}

function hcCountry() {
if (typeof homeCountry === 'function') { const c = homeCountry(); if (c) return c; }

const bl = homeState();
if (bl && /^CN-/.test(bl)) return 'CN';
try { if (window.PINN_REGION && PINN_REGION.countryCode) return String(PINN_REGION.countryCode).toUpperCase(); } catch (e) {   }
return '';
}

function homeCalendarEvents() {
const bl = homeState();
const country = hcCountry();
const isCn = country === 'CN';

if (!bl && !isCn) return [];
const o = homeOptions || {};
const showHol = o.holidays !== false, showSchool = o.schoolHolidays !== false;
if (!showHol && !showSchool) return [];
const y = new Date().getFullYear();
const sig = [bl, country, showHol, showSchool, y].join('|');
if (sig === hcSig) return hcList;
const land = homeStateLabel(bl);

const descHol = isCn
? (hcAppIsZh() ? '中国法定假日' : 'Statutory holidays of China')
: '';
const descSchool = isCn
? (hcAppIsZh() ? '寒暑假估算，非官方校历' : 'Estimated winter/summer break, not an official school calendar')
: '';
const mk = (id, date, title, desc, kind) => ({
id, date, time: '', endTime: null, title, memberId: null, location: '', description: desc,
fullDayFiller: false, pinnHref: '', pinnCalName: '', isRecurring: false, pinnHoliday: kind,
});
const out = [];
if (showHol) {
for (let yy = y - 1; yy <= y + 2; yy++) {
const list = isCn ? hcPublicHolidays(yy) : [];
list.forEach(h => out.push(mk('pinn-ft-' + h.date, h.date, h.name, descHol, 'publicHoliday')));
}
}
if (showSchool && isCn) {
const seen = new Set();
for (let yy = y - 1; yy <= y + 2; yy++) {
hcSchoolBreaks(yy).forEach(f => {
const sk = f.from + '|' + f.name;
if (seen.has(sk) || !f.from || !f.until) return;
seen.add(sk);
const desc = tk('holiday.school', { state: land, from: hcFmtDate(f.from), to: hcFmtDate(f.until) });
let d = f.from, guard = 0;
while (d <= f.until && guard++ < 120) {
out.push(mk('pinn-sf-' + d + '-' + sk, d, f.name, desc, 'schoolHoliday'));
d = addDaysToDateStr(d, 1);
}
});
}
}
hcSig = sig;
hcList = out;
return out;
}



document.addEventListener('pinn-cnfest-updated', function () {
hcSig = '';
try { rebuildEvents(); renderCalendar(); } catch (e) {   }
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('holidays');

;
/* js/members.js */




function memberById(id) { return members.find(m => m.id === id); }


function assignLang() { try { return (PINN_I18N.language && PINN_I18N.language.code) || 'zh'; } catch (e) { return 'zh'; } }
function parseAssignLine(text) { return PINN_TEXTKERN.assign.parse(text); }

function buildAssignLine(names) { return PINN_TEXTKERN.assign.line(assignLang(), names); }

function membersOfAssignLine(text) {
const a = parseAssignLine(text);
if (!a.found) return [];
if (a.all) return members;
return members.filter(m => a.names.includes(String(memberLabelRaw(m) || '').toLowerCase()) || a.names.includes(String(m.name || '').toLowerCase()));
}


function getAssignedMembersForEvent(ev) {
if (!ev || !ev.description) return [];
return membersOfAssignLine(ev.description);
}


function localizeNotes(text) {
const raw = String(text || '');
const a = parseAssignLine(raw);
let out = raw;
if (a.found) {
const shown = a.raw.split(/[,\uFF0C\u3001]/).map(n => n.trim()).filter(Boolean)
.map(n => PINN_TEXTKERN.assign.isAllWord(n) ? tk('tasks.everyone') : localizeOwnName(n)).join(', ');
const rest = PINN_TEXTKERN.assign.strip(raw);
out = (rest ? rest + '\n\n' : '') + tk('event.assignedLine', { names: shown });
}

const rides = PINN_TEXTKERN.rides.parse(out);
['bring', 'pickup'].forEach(k => {
if (!rides[k]) return;
const mark = PINN_TEXTKERN.rides.line(k, '', '').split(' ')[0];
out = out.split('\n').map(l => (l.trim().startsWith(mark) ? PINN_TEXTKERN.rides.line(k, tk('ride.' + k), localizeOwnName(rides[k])) : l)).join('\n');
});
return out
.replace(/^Aus pinn\. → Fahrzeuge → (.+)$/m, (m, name) => tk('vehicle.task.fromStamp', { name }))
.replace(/^Eingelagert:\s*(.+)$/m, (m, place) => tk('vehicle.task.storedAt', { place }));
}

function localizeOwnName(n) {
let me = null;
try { me = currentMember(); } catch (e) { me = null; }
return me && n.toLowerCase() === String(memberLabelRaw(me) || '').toLowerCase() ? tk('member.me') : n;
}

function stripAssignedLine(text) {
return PINN_TEXTKERN.assign.strip(text);
}



function assignedMembersBarHtml(ev) {
const assigned = getAssignedMembersForEvent(ev);
if (!assigned.length) return '';
const segments = assigned.map(m => `<span class="flex-1" style="background:${escapeHtml(m.color)}"></span>`).join('');
return `<div class="absolute left-0 top-0 bottom-0 w-1 flex flex-col overflow-hidden">${segments}</div>`;
}

function memberLabelRaw(m) { return (m.displayMode === 'role' && m.role) ? m.role : m.name; }

function memberIsMe(m) {
try { const me = currentMember(); return !!(m && me && me.id === m.id); } catch (e) { return false; }
}


function memberLabel(m) { return memberIsMe(m) ? tk('member.me') : memberLabelRaw(m); }


function memberSelfTk(m, key, vals) {
return memberIsMe(m) ? tk(key + 'Me', vals || {}) : tk(key, Object.assign({}, vals || {}, { name: memberLabelRaw(m) }));
}
function memberAvatarInnerHTML(m) {
if (m.photo) return `<img src="${escapeHtml(m.photo)}" class="w-full h-full object-cover" alt="" />`;
if (m.avatar) return `<span class="flex items-center justify-center w-full h-full text-base leading-none">${escapeHtml(m.avatar)}</span>`;
const bg = (!m.color || m.color === 'transparent') ? '#9A9A92' : m.color;
const initial = (m.name || '?').trim().charAt(0).toUpperCase() || '?';
return `<span class="flex items-center justify-center w-full h-full text-white text-xs font-semibold" style="background:${escapeHtml(bg)}">${escapeHtml(initial)}</span>`;
}
function memberBorderColor(m) { return (!m.color || m.color === 'transparent') ? 'transparent' : m.color; }
function renderMemberChips() {
['memberChips', 'memberChipsTasks'].forEach(containerId => {
const wrap = document.getElementById(containerId);
if (!wrap) return;
wrap.innerHTML = '';
members.forEach(m => {
const isDimmed = activeMemberFilter.size > 0 && !activeMemberFilter.has(m.id);
const isActive = activeMemberFilter.has(m.id);
const chip = document.createElement('button');
chip.type = 'button';
chip.className = 'inline-flex items-center gap-1.5 pl-0.5 pr-2.5 py-0.5 rounded-full text-xs font-medium bg-ink/5 transition ' + (isDimmed ? 'opacity-35' : '') + (isActive ? ' ring-2 ring-offset-1 ring-ink/70' : '');
const avatarHtml = `<span class="w-6 h-6 rounded-full overflow-hidden border-2 shrink-0" style="border-color:${memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span>`;

chip.innerHTML = `${avatarHtml}<span>${escapeHtml(memberLabel(m))}</span>`;
chip.title = tk('member.clickHighlightOnlyPersons');
chip.addEventListener('click', () => {
if (activeMemberFilter.has(m.id)) activeMemberFilter.delete(m.id);
else activeMemberFilter.add(m.id);
renderMemberChips();
renderCalendar();
renderTasks();
});
wrap.appendChild(chip);
});
});
try { renderFamilyTile(); } catch (e) {   }
}
function passesMemberFilter(memberId) {
if (!memberId) return true; 
return activeMemberFilter.size === 0 || activeMemberFilter.has(memberId);
}



function matchesActiveMemberFilter(item) {
if (activeMemberFilter.size === 0) return true;
return getAssignedMembersForEvent(item).some(m => activeMemberFilter.has(m.id));
}


function memberFilterSortWeight(item) {
return matchesActiveMemberFilter(item) ? 0 : 1;
}



function isEventVisibleAsCalendarEntry(ev) {
if (appleCalendar.taskCalendarName && ev.pinnCalName === appleCalendar.taskCalendarName && !appleCalendar.showTaskCalendarAsEvents) {
return false;
}
return true;
}
function renderMemberAvatarPreview() {
const el = document.getElementById('memberAvatarPreview');
el.style.borderColor = memberBorderColor({ color: selectedMemberColor });
el.innerHTML = memberAvatarInnerHTML({ photo: pendingMemberPhoto, avatar: pendingMemberAvatar, color: selectedMemberColor, name: document.getElementById('newMemberName').value });
}
function buildAvatarGrids() {
Object.keys(AVATARS).forEach(group => {
const wrap = document.querySelector(`.avatar-group[data-group="${group}"]`);
wrap.innerHTML = '';
AVATARS[group].forEach(([emoji, label]) => {
const btn = document.createElement('button');
btn.type = 'button';
btn.title = tk(label);
btn.className = 'avatar-option w-9 h-9 rounded-full border-2 border-transparent bg-ink/5 grid place-items-center text-lg hover:border-pine transition';
btn.textContent = emoji;
btn.addEventListener('click', () => {
pendingMemberAvatar = emoji;
pendingMemberPhoto = null;
document.getElementById('memberPhotoFile').value = '';
document.querySelectorAll('.avatar-option').forEach(b => b.classList.remove('border-pine'));
btn.classList.add('border-pine');
renderMemberAvatarPreview();
});
wrap.appendChild(btn);
});
});
}
buildAvatarGrids();

(window.PINN_PARTS = window.PINN_PARTS || []).push('members');

;
/* js/profilepicture.js */




const AVATAR_MAX_PX = 320;
const AVATAR_MAX_CHARS = 120000; 
function shrinkAvatarImage(src) {
return new Promise((resolve, reject) => {
const img = new Image();
img.onload = () => {
const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
if (!w0 || !h0) { reject(new Error(tk('account.dashBg.unreadable'))); return; }
let max = AVATAR_MAX_PX, quality = 0.82;
for (let i = 0; i < 6; i++) {
const scale = Math.min(1, max / Math.max(w0, h0));
const w = Math.max(1, Math.round(w0 * scale)), h = Math.max(1, Math.round(h0 * scale));
const canvas = document.createElement('canvas');
canvas.width = w; canvas.height = h;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, w, h);
ctx.drawImage(img, 0, 0, w, h);
const data = canvas.toDataURL('image/jpeg', quality);
canvas.width = 0; canvas.height = 0; 
if (/^data:image\/jpeg;base64,/.test(data) && data.length <= AVATAR_MAX_CHARS) { resolve(data); return; }
if (quality > 0.6) quality -= 0.1; else max = Math.round(max * 0.8);
}
reject(new Error(tk('account.dashBg.unreadable')));
};
img.onerror = () => reject(new Error(tk('account.dashBg.unreadable')));
img.src = src;
});
}



function readAvatarPhotoFile(file) {
if (!file || !/^image\//.test(file.type || 'image/')) return Promise.reject(new Error(tk('account.dashBg.notAnImage')));
const url = URL.createObjectURL(file);
return openAvatarCropper(url).then(data => shrinkAvatarImage(data)).finally(() => URL.revokeObjectURL(url));
}


const AVATAR_CROP_SRC_PX = 1600;
const AVATAR_CROP_CIRCLE = 0.84; 
let avatarCropOpen = false;
function openAvatarCropper(src) {
return new Promise((resolve, reject) => {
const img = new Image();
img.onerror = () => reject(new Error(tk('account.dashBg.unreadable')));
img.onload = () => {
const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
if (!w0 || !h0) { reject(new Error(tk('account.dashBg.unreadable'))); return; }
const k = Math.min(1, AVATAR_CROP_SRC_PX / Math.max(w0, h0));
const W = Math.max(1, Math.round(w0 * k)), H = Math.max(1, Math.round(h0 * k));
const srcCanvas = document.createElement('canvas');
srcCanvas.width = W; srcCanvas.height = H;
const sctx = srcCanvas.getContext('2d');
sctx.fillStyle = '#ffffff';
sctx.fillRect(0, 0, W, H);
sctx.drawImage(img, 0, 0, W, H);
avatarCropUi(srcCanvas, resolve, reject);
};
img.src = src;
});
}
function avatarCropUi(srcCanvas, resolve, reject) {
const W = srcCanvas.width, H = srcCanvas.height;
const wrap = document.createElement('div');
wrap.id = 'avatarCropModal';
wrap.className = 'fixed inset-0 bg-ink/30 backdrop-blur-sm grid place-items-center p-4';
wrap.style.zIndex = '600'; 
wrap.setAttribute('role', 'dialog');
wrap.setAttribute('aria-modal', 'true');
wrap.innerHTML = `
    <div class="bg-white rounded-2xl p-5 w-full max-w-sm max-h-[90vh] overflow-y-auto fade-in">
      <div class="flex items-center justify-between gap-2 mb-3">
        <h3 class="font-head text-lg">${tk('recipe.edit.crop')}</h3>
        <button type="button" data-avc="reset" class="text-xs text-ink/40 hover:text-pine transition">${tk('common.reset')}</button>
      </div>
      <div class="avc-stage" tabindex="0" aria-label="${escapeHtml(tk('recipe.edit.cropLabel'))}"><div class="avc-ring" aria-hidden="true"></div></div>
      <div class="flex items-center gap-3 mt-3">
        <span class="text-xs text-ink/40" aria-hidden="true">−</span>
        <input data-avc="zoom" type="range" min="100" max="500" step="1" value="100" class="flex-1" style="accent-color: var(--c-pine);" aria-label="${escapeHtml(tk('recipe.edit.zoom'))}" />
        <span class="text-sm text-ink/40" aria-hidden="true">+</span>
      </div>
      <p class="text-[11px] text-ink/40 mt-1.5">${tk('avatar.dragPictureMoveZoom')}</p>
      <div class="flex justify-end gap-2 mt-4">
        <button type="button" data-avc="cancel" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink">${tk('common.cancel')}</button>
        <button type="button" data-avc="ok" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium transition">${tk('common.apply')}</button>
      </div>
    </div>`;
const stage = wrap.querySelector('.avc-stage');
stage.insertBefore(srcCanvas, stage.firstChild);
const zoomEl = wrap.querySelector('[data-avc="zoom"]');
document.body.appendChild(wrap);
avatarCropOpen = true;

let cx = W / 2, cy = H / 2, zoom = 1;
const ZMIN = 1, ZMAX = 5;
const stageSize = () => stage.clientWidth || 280;
const scale = () => (stageSize() * AVATAR_CROP_CIRCLE / Math.min(W, H)) * zoom; 
function clamp() {
const half = (stageSize() * AVATAR_CROP_CIRCLE / 2) / scale(); 
cx = Math.min(W - half, Math.max(half, cx));
cy = Math.min(H - half, Math.max(half, cy));
}
function draw() {
clamp();
const s = scale(), size = stageSize();
const left = size / 2 - cx * s, top = size / 2 - cy * s;
srcCanvas.style.width = W + 'px';
srcCanvas.style.height = H + 'px';
srcCanvas.style.transform = `translate(${left}px, ${top}px) scale(${s})`;
zoomEl.value = String(Math.round(zoom * 100));
}
function setZoom(z) { zoom = Math.min(ZMAX, Math.max(ZMIN, z)); draw(); }
function moveBy(dx, dy) { const s = scale(); cx -= dx / s; cy -= dy / s; draw(); }

const pts = new Map();
let pinch = null;
stage.addEventListener('pointerdown', (e) => {
stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
stage.classList.add('is-dragging');
if (pts.size === 2) {
const [a, b] = Array.from(pts.values());
pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: zoom };
}
e.preventDefault();
});
stage.addEventListener('pointermove', (e) => {
const prev = pts.get(e.pointerId);
if (!prev) return;
const cur = { x: e.clientX, y: e.clientY };
pts.set(e.pointerId, cur);
if (pts.size >= 2 && pinch) {
const [a, b] = Array.from(pts.values());
setZoom(pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.d);
moveBy((cur.x - prev.x) / 2, (cur.y - prev.y) / 2);
} else if (pts.size === 1) {
moveBy(cur.x - prev.x, cur.y - prev.y);
}
e.preventDefault();
});
const up = (e) => {
pts.delete(e.pointerId);
if (pts.size < 2) pinch = null;
if (!pts.size) stage.classList.remove('is-dragging');
};
stage.addEventListener('pointerup', up);
stage.addEventListener('pointercancel', up);
stage.addEventListener('wheel', (e) => {
e.preventDefault();
setZoom(zoom * Math.exp(-(e.deltaY || 0) * (e.ctrlKey ? 0.01 : 0.002)));
}, { passive: false });

let gz = 1;
stage.addEventListener('gesturestart', (e) => { e.preventDefault(); gz = zoom; });
stage.addEventListener('gesturechange', (e) => { e.preventDefault(); setZoom(gz * (e.scale || 1)); });
stage.addEventListener('keydown', (e) => {
const step = e.shiftKey ? 30 : 10;
if (e.key === 'ArrowLeft') moveBy(step, 0);
else if (e.key === 'ArrowRight') moveBy(-step, 0);
else if (e.key === 'ArrowUp') moveBy(0, step);
else if (e.key === 'ArrowDown') moveBy(0, -step);
else if (e.key === '+' || e.key === '=') setZoom(zoom * 1.1);
else if (e.key === '-' || e.key === '_') setZoom(zoom / 1.1);
else return;
e.preventDefault();
});
zoomEl.addEventListener('input', () => setZoom((Number(zoomEl.value) || 100) / 100));
function close() {
avatarCropOpen = false;
window.removeEventListener('keydown', onKey, true);
window.removeEventListener('resize', draw);
wrap.remove();
}
function cancel() {
close();
srcCanvas.width = 0; srcCanvas.height = 0; 
const err = new Error('');
err.cancelled = true;
reject(err);
}
function finish() {
clamp();
const side = (stageSize() * AVATAR_CROP_CIRCLE) / scale();
const out = document.createElement('canvas');
out.width = AVATAR_MAX_PX; out.height = AVATAR_MAX_PX;
const octx = out.getContext('2d');
octx.fillStyle = '#ffffff';
octx.fillRect(0, 0, out.width, out.height);
octx.imageSmoothingQuality = 'high';
octx.drawImage(srcCanvas, cx - side / 2, cy - side / 2, side, side, 0, 0, out.width, out.height);
const data = out.toDataURL('image/jpeg', 0.88);
out.width = 0; out.height = 0;
close();
srcCanvas.width = 0; srcCanvas.height = 0;
if (/^data:image\/jpeg;base64,/.test(data)) resolve(data);
else reject(new Error(tk('account.dashBg.unreadable')));
}

function onKey(e) {
if (e.key !== 'Escape') return;
e.stopImmediatePropagation();
e.preventDefault();
cancel();
}
window.addEventListener('keydown', onKey, true);
window.addEventListener('resize', draw);
wrap.addEventListener('click', (e) => {
const b = e.target.closest('[data-avc]');
if (e.target === wrap) { cancel(); return; }
if (!b) return;
if (b.dataset.avc === 'cancel') cancel();
else if (b.dataset.avc === 'ok') finish();
else if (b.dataset.avc === 'reset') { cx = W / 2; cy = H / 2; setZoom(1); }
});
requestAnimationFrame(() => { draw(); try { stage.focus({ preventScroll: true }); } catch (e) {   } });
}

let avatarShrinkRunning = false;
async function shrinkOversizedMemberPhotos() {
if (avatarShrinkRunning || !Array.isArray(members)) return;
const big = members.filter(m => m && typeof m.photo === 'string' && m.photo.startsWith('data:') && m.photo.length > AVATAR_MAX_CHARS);
if (!big.length) return;
avatarShrinkRunning = true;
try {
let changed = false;
for (const m of big) {
try { m.photo = await shrinkAvatarImage(m.photo); changed = true; }
catch (e) { m.photo = null; changed = true; } 
}
if (changed) {
try { renderMemberChips(); } catch (e) {   }
await saveMembers();
}
} finally { avatarShrinkRunning = false; }
}
document.getElementById('memberPhotoFile').addEventListener('change', async (e) => {
const input = e.target;
const file = input.files[0];
if (!file) return;
const preview = document.getElementById('memberAvatarPreview');
preview.style.opacity = '0.5';
try {
const data = await readAvatarPhotoFile(file);
pendingMemberPhoto = data;
pendingMemberAvatar = null;
document.querySelectorAll('.avatar-option').forEach(b => b.classList.remove('border-pine'));
} catch (err) {
if (!(err && err.cancelled)) alert(err && err.message ? err.message : tk('account.dashBg.unreadable'));
} finally {
preview.style.opacity = '';
input.value = '';
renderMemberAvatarPreview();
}
});
document.getElementById('memberRemoveImage').addEventListener('click', () => {
pendingMemberPhoto = null;
pendingMemberAvatar = null;
document.getElementById('memberPhotoFile').value = '';
document.querySelectorAll('.avatar-option').forEach(b => b.classList.remove('border-pine'));
renderMemberAvatarPreview();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('profilepicture');

;
/* js/member.js */




function canEditMember(m) {
if (!m || isCurrentUserGuest()) return false;
if (isCurrentUserAdmin()) return true;
const me = currentMember();
return !!(me && me.id === m.id && !m.childLock && !memberKidsOnly(m));
}
function openMemberModal(existingId = null) {
if (isCurrentUserGuest()) return; 
if (existingId && !canEditMember(memberById(existingId))) {
const target = memberById(existingId);
alert(target && (target.childLock || memberKidsOnly(target)) && currentMember() && currentMember().id === target.id
? tk('member.onlyAdminCanEdit')
: tk('member.canOnlyEditOwn'));
return;
}
if (!existingId && !isCurrentUserAdmin()) {
alert(tk('member.onlyAdminCanCreate'));
return;
}
editingMemberId = existingId;
const existing = existingId ? memberById(existingId) : null;
document.getElementById('memberModalTitle').textContent = existing ? tk('member.editFamilyMember') : tk('member.addFamilyMember');
document.getElementById('saveMember').textContent = existing ? tk('common.save') : tk('common.add');
document.getElementById('newMemberName').value = existing ? existing.name : '';
document.getElementById('newMemberRole').value = existing ? (existing.role || '') : '';
document.getElementById('memberPhotoFile').value = '';
selectedDisplayMode = existing ? existing.displayMode : 'name';
document.querySelectorAll('.display-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.display === selectedDisplayMode));
pendingMemberPhoto = existing ? (existing.photo || null) : null;
pendingMemberAvatar = existing ? (existing.avatar || null) : null;
document.querySelectorAll('.avatar-option').forEach(b => b.classList.toggle('border-pine', pendingMemberAvatar && b.textContent === pendingMemberAvatar));
selectedMemberColor = existing ? (existing.color || PALETTE[0]) : PALETTE[members.length % PALETTE.length];
const picker = document.getElementById('colorPicker');
const customInput = document.getElementById('customColorInput');
picker.innerHTML = '';
PALETTE.forEach(c => {
const dot = document.createElement('button');
dot.type = 'button';
dot.className = 'w-7 h-7 rounded-full border-2';
dot.style.backgroundColor = c;
dot.style.borderColor = c === selectedMemberColor ? '#25231F' : 'transparent';
dot.addEventListener('click', () => {
selectedMemberColor = c;
[...picker.children].forEach(ch => ch.style.borderColor = 'transparent');
dot.style.borderColor = '#25231F';
customInput.style.borderColor = 'transparent';
renderMemberAvatarPreview();
});
picker.appendChild(dot);
});
const transparentDot = document.createElement('button');
transparentDot.type = 'button';
transparentDot.title = tk('member.transparent');
transparentDot.className = 'w-7 h-7 rounded-full border-2 bg-white relative overflow-hidden';
transparentDot.style.backgroundImage = 'linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%), linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%)';
transparentDot.style.backgroundSize = '8px 8px';
transparentDot.style.backgroundPosition = '0 0, 4px 4px';
transparentDot.style.borderColor = selectedMemberColor === 'transparent' ? '#25231F' : 'transparent';
transparentDot.addEventListener('click', () => {
selectedMemberColor = 'transparent';
[...picker.children].forEach(ch => ch.style.borderColor = 'transparent');
transparentDot.style.borderColor = '#25231F';
customInput.style.borderColor = 'transparent';
renderMemberAvatarPreview();
});
picker.appendChild(transparentDot);
const isCustomColor = selectedMemberColor !== 'transparent' && !PALETTE.includes(selectedMemberColor);
customInput.value = isCustomColor ? selectedMemberColor : selectedMemberColor === 'transparent' ? '#2F4B41' : selectedMemberColor;
customInput.style.borderColor = isCustomColor ? '#25231F' : 'transparent';
renderMemberAvatarPreview();
renderMemberLoginSection(existing);
initMemberKidSection(existing);
document.getElementById('memberModal').classList.remove('hidden');
document.getElementById('newMemberName').focus();
armModalSnapshot('memberModal');
}
 
let memberLoginMode = 'new';
let memberUsernameTouched = false;
function applyMemberLoginMode() {
document.querySelectorAll('.member-login-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.loginMode === memberLoginMode));

document.getElementById('memberLoginNew').classList.toggle('hidden', memberLoginMode === 'existing');
document.getElementById('memberLoginPasswordWrap').classList.toggle('hidden', memberLoginMode !== 'new');
document.getElementById('memberLoginStartHint').classList.toggle('hidden', memberLoginMode !== 'new');
document.getElementById('memberLoginInviteHint').classList.toggle('hidden', memberLoginMode !== 'invite');
document.getElementById('memberLoginExisting').classList.toggle('hidden', memberLoginMode !== 'existing');
}
function renderMemberLoginSection(existing) {
const section = document.getElementById('memberLoginSection');
const linkedBox = document.getElementById('memberLoginLinked');
const setupBox = document.getElementById('memberLoginSetup');
const noAdmin = document.getElementById('memberLoginNoAdmin');
const linked = existing ? profileForMember(existing.id) : null;
document.getElementById('memberLoginStatus').textContent = '';
linkedBox.classList.add('hidden');
setupBox.classList.add('hidden');
noAdmin.classList.add('hidden');
section.classList.remove('hidden');
if (linked) {
document.getElementById('memberLoginLinkedName').textContent = linked.username + (linked.role === 'admin' ? (' ' + tk('member.admin')) : '');
linkedBox.classList.remove('hidden');
return;
}
if (!isCurrentUserAdmin()) {
noAdmin.classList.remove('hidden');
return;
}
setupBox.classList.remove('hidden');
const free = unlinkedProfiles();
const select = document.getElementById('memberLoginExistingSelect');
select.innerHTML = free.length
? free.map(p => `<option value="${p.id}">${escapeHtml(p.username)}${p.role === 'admin' ? (' ' + tk('member.admin')) : ''}</option>`).join('')
: ('<option value="">' + tk('member.noFreeProfileAvailable') + '</option>');
document.querySelector('.member-login-mode-btn[data-login-mode="existing"]').disabled = !free.length;
document.querySelector('.member-login-mode-btn[data-login-mode="existing"]').classList.toggle('opacity-40', !free.length);
memberUsernameTouched = false;
document.getElementById('memberLoginUsername').value = existing ? existing.name : '';
document.getElementById('memberLoginPassword').value = '';
document.getElementById('memberLoginRole').value = 'member';
memberLoginMode = 'invite';
applyMemberLoginMode();
}
document.querySelectorAll('.member-login-mode-btn').forEach(btn => btn.addEventListener('click', () => {
if (btn.disabled) return;
memberLoginMode = btn.dataset.loginMode;
applyMemberLoginMode();
}));
document.getElementById('memberLoginUsername').addEventListener('input', () => { memberUsernameTouched = true; });
document.getElementById('newMemberName').addEventListener('input', (e) => {
if (!memberUsernameTouched && !document.getElementById('memberLoginSetup').classList.contains('hidden')) {
document.getElementById('memberLoginUsername').value = e.target.value.trim();
}
});
document.getElementById('customColorInput').addEventListener('input', (e) => {
selectedMemberColor = e.target.value;
document.querySelectorAll('#colorPicker button').forEach(b => b.style.borderColor = 'transparent');
e.target.style.borderColor = '#25231F';
renderMemberAvatarPreview();
});
document.querySelectorAll('.display-mode-btn').forEach(btn => {
btn.addEventListener('click', () => {
selectedDisplayMode = btn.dataset.display;
document.querySelectorAll('.display-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
});
});
document.getElementById('settingsAddMember').addEventListener('click', () => openMemberModal(null));
function closeMemberModal() { document.getElementById('memberModal').classList.add('hidden'); }
document.getElementById('cancelMember').addEventListener('click', () => attemptCloseModal('memberModal', closeMemberModal));
wireModalOutsideClick('memberModal', closeMemberModal);
document.getElementById('saveMember').addEventListener('click', async () => {
const name = document.getElementById('newMemberName').value.trim();
if (!name) return;
const role = document.getElementById('newMemberRole').value.trim();
const status = document.getElementById('memberLoginStatus');
const btn = document.getElementById('saveMember');
status.textContent = '';
const existing = editingMemberId ? memberById(editingMemberId) : null;
if (!existing && !isCurrentUserAdmin()) {
status.textContent = tk('member.onlyAdminCanCreate2');
return;
}
if (existing && !canEditMember(existing)) {
status.textContent = tk('member.onlyAdminCanEdit2');
return;
}
const memberId = existing ? existing.id : 'm' + Date.now();
let inviteFor = '';

if (isCurrentUserAdmin() && !profileForMember(memberId)) {
btn.disabled = true;
try {
if (memberLoginMode === 'existing') {
const profileId = document.getElementById('memberLoginExistingSelect').value;
if (!profileId) throw new Error(tk('member.pleaseSelectProfile'));
await postJson('/api/pinn/users/link', { id: profileId, member: memberId });
} else {
const username = document.getElementById('memberLoginUsername').value.trim();
const invite = memberLoginMode === 'invite';
const password = invite ? newRecordId() + newRecordId() : document.getElementById('memberLoginPassword').value; 
const role = document.getElementById('memberLoginRole').value;
if (!username) throw new Error(tk('member.pleaseEnterUsernameProfile'));
if (password.length < 8) throw new Error(tk('member.startPasswordMustLeast'));
const made = await postJson('/api/pinn/users/create', { username, password, role: role, member: memberId });
if (invite) inviteFor = made.id;
}
await loadFamilyProfiles();
} catch (e) {
status.textContent = e.message;
btn.disabled = false;
return;
}
btn.disabled = false;
}
if (existing) {
Object.assign(existing, { name, role, color: selectedMemberColor, displayMode: selectedDisplayMode, photo: pendingMemberPhoto, avatar: pendingMemberAvatar });
if (pendingKidConfig) existing.kid = JSON.parse(JSON.stringify(pendingKidConfig));
} else {
const newMember = { id: memberId, name, role, color: selectedMemberColor, displayMode: selectedDisplayMode, photo: pendingMemberPhoto, avatar: pendingMemberAvatar };
if (pendingKidConfig && (pendingKidConfig.enabled || pendingKidConfig.tasks.length)) newMember.kid = JSON.parse(JSON.stringify(pendingKidConfig));
members.push(newMember);
}
saveMembers();
renderMemberChips();
renderCalendar();
if (currentView === 'settings' || currentView === 'account') renderSettings();
document.getElementById('memberModal').classList.add('hidden');
if (inviteFor) openInvite(inviteFor);
if (kidPageMemberId) renderKidPage();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('member');

;
/* js/kidsdata.js */




const KID_PERIODS = [
{ id: 'morning', get label() { return tk('kid.morning'); }, icon: '🌅' },
{ id: 'midday', get label() { return tk('kid.midday'); }, icon: '☀️' },
{ id: 'afternoon', get label() { return tk('kid.afternoon'); }, icon: '🌤️' },
{ id: 'evening', get label() { return tk('kid.evening'); }, icon: '🌙' },
];
const KID_TASK_GROUPS = [{ id: 'allday', get label() { return tk('kid.allDay'); }, icon: '⭐' }, ...KID_PERIODS];
const KID_TIME_KEYS = ['morning', 'midday', 'afternoon', 'evening', 'night'];

const KID_PERIOD_TIME = { morgens: 'morning', mittags: 'midday', nachmittags: 'afternoon', abends: 'evening', nacht: 'night' };

function kidPeriodOf(v) { return PINN_VOCAB.value('kidPeriod', String(v || '')); }

function kidFormerTimeKeys(o) {
Object.keys(KID_PERIOD_TIME).forEach(f => {
if (Object.prototype.hasOwnProperty.call(o, f)) return;
try { Object.defineProperty(o, f, { configurable: true, enumerable: false, get() { return this[KID_PERIOD_TIME[f]]; }, set(v) { this[KID_PERIOD_TIME[f]] = v; } }); } catch (e) {   }
});
return o;
}
const KID_TIME_LABELS = kidFormerTimeKeys({
get morning() { return tk('kid.morningFrom'); }, get midday() { return tk('kid.middayFrom'); }, get afternoon() { return tk('kid.afternoonFrom'); },
get evening() { return tk('kid.eveningFrom'); }, get night() { return tk('kid.bedtimeFrom'); },
});
const KID_DEFAULT_TIMES = kidFormerTimeKeys({ morning: '05:00', midday: '11:00', afternoon: '14:00', evening: '17:30', night: '21:00' });
const LS_KID_SOUND = 'pinn.kidSound';


let kidPendingConfig = null;
Object.defineProperty(window, 'pendingKidConfig', {
configurable: true,
get() { return kidPendingConfig; },
set(v) { kidPendingConfig = v && typeof v === 'object' ? normalizeKidConfig(v) : null; },
});
let kidPageMemberId = null; 
let kidAudioCtx = null;
function kidAttr(s) { return escapeHtml(s).replace(/"/g, '&quot;'); }
function kidUid() { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function kidToMin(hhmm) {
const match = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
if (!match) return null;
const h = Number(match[1]), m = Number(match[2]);
if (h > 23 || m > 59) return null;
return h * 60 + m;
}
function kidDefaultTasks() {
return [
['morning', '🪥', tk('kid.brushTeeth')],
['morning', '💧', tk('kid.washFace')],
['morning', '👕', tk('kid.getDressed')],
['morning', '💇‍♀️', tk('kid.combHair')],
['morning', '🥣', tk('kid.haveBreakfast')],
['midday', '🧼', tk('kid.washHands')],
['midday', '🍽️', tk('meal.type.lunchLong')],
['afternoon', '🧸', tk('kid.tidyUpToys')],
['afternoon', '🍎', tk('kid.eatFruit')],
['evening', '🍽️', tk('meal.type.dinnerLong')],
['evening', '🛁', tk('kid.wash')],
['evening', '🪥', tk('kid.brushTeeth')],
['evening', '👚', tk('kid.putPyjamas')],
['evening', '📖', tk('kid.bedtimeStory')],
['evening', '🛏️', tk('kid.goBed')],
].map(([period, emoji, title]) => ({ id: kidUid(), emoji, title, period }));
}
function normalizeKidConfig(kid) {
const k = (kid && typeof kid === 'object') ? kid : {};
const times = kidFormerTimeKeys({ ...KID_DEFAULT_TIMES });
const own = (o, key) => !!o && Object.prototype.propertyIsEnumerable.call(o, key);
Object.keys(KID_PERIOD_TIME).forEach(f => {
const key = KID_PERIOD_TIME[f];

const v = own(k.times, f) ? k.times[f] : (k.times ? k.times[key] : undefined);
if (kidToMin(v) !== null) times[key] = v;
});
const valid = new Set(KID_TASK_GROUPS.map(g => g.id));
const tasks = Array.isArray(k.tasks)
? k.tasks.filter(t => t && t.id && t.title).map(t => ({
id: String(t.id), emoji: t.emoji || '⭐', title: String(t.title), period: valid.has(kidPeriodOf(t.period)) ? kidPeriodOf(t.period) : 'allday',
stars: Math.max(1, Math.min(3, Number(t.stars) || 1)),
}))
: [];
const out = { enabled: !!k.enabled, showAllowance: !!k.showAllowance, sunset: !!(own(k, 'sonne') ? k.sonne : k.sunset), times, tasks, stars: normalizeKidStars(k.stars) };

try { Object.defineProperty(out, 'sonne', { configurable: true, enumerable: false, get() { return this.sunset; }, set(v) { this.sunset = v; } }); } catch (e) {   }
return out;
}

function kidMinToTime(min) { return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
function kidEffectiveTimes(cfg, now) {
const times = kidFormerTimeKeys({ ...cfg.times });
if (!cfg.sunset) return times;
const st = homeSunTimes(now || new Date());
if (!st || !st.sunset) return times;
const setMin = st.sunset.getHours() * 60 + st.sunset.getMinutes();
const latest = kidToMin(times.evening), earliest = kidToMin(times.afternoon) + 15;
if (latest !== null && earliest !== null && setMin < latest) times.evening = kidMinToTime(Math.max(earliest, setMin));
return times;
}
function isKidPageEnabled(m) { return !!(m && m.kid && m.kid.enabled); }
function kidCurrentPeriod(cfg, now) {
const t = now.getHours() * 60 + now.getMinutes();
const times = kidEffectiveTimes(cfg, now);
const at = period => kidToMin(times[period]);
if (t < at('morning') || t >= at('night')) return 'night';
if (t >= at('evening')) return 'evening';
if (t >= at('afternoon')) return 'afternoon';
if (t >= at('midday')) return 'midday';
return 'morning';
}
function kidTasksForPeriod(cfg, period) {
const p = kidPeriodOf(period);
if (p === 'night') return [];
return cfg.tasks.filter(t => kidPeriodOf(t.period) === 'allday' || kidPeriodOf(t.period) === p);
}
function kidIsDone(m, taskId, today) { return !!(m.kidDone && m.kidDone[taskId] === today); }
 



const KID_REWARD_TYPES = [
{ id: 'money', label: tk('depot.pocketMoney'), icon: '💶' },
{ id: 'screen', label: tk('stars.screenTime'), icon: '📺' },
{ id: 'wish', label: tk('stars.wish'), icon: '🎁' },
];
function kidStarIs(e, field, kind, value) { return !!e && PINN_VOCAB.value(kind, e[field]) === value; }
function normalizeKidStars(s) {
const x = (s && typeof s === 'object') ? s : {};
const types = new Set(KID_REWARD_TYPES.map(t => t.id));
const rewards = Array.isArray(x.rewards) ? x.rewards.filter(r => r && r.id && r.title).map(r => ({
id: String(r.id),
emoji: r.emoji || '🎁',
title: String(r.title).slice(0, 60),
type: types.has(PINN_VOCAB.value('rewardType', r.type)) ? PINN_VOCAB.value('rewardType', r.type) : 'wish',
value: Math.max(0, Math.min(100000, Number(r.value) || 0)),
cost: Math.max(1, Math.min(9999, Math.round(Number(r.cost) || 1))),
})) : [];
return { on: !!x.on, bonus: Math.max(0, Math.min(5, Math.round(Number(x.bonus) || 0))), rewards };
}
function kidStarsOn(m) { return !!(m && m.kid && m.kid.enabled && m.kid.stars && m.kid.stars.on); }
function kidStarLog(m) { return Array.isArray(m && m.kidStarLog) ? m.kidStarLog.filter(e => e && e.id) : []; }
function kidStarBalance(m) {
const base = (m && m.kidStarBase && Number(m.kidStarBase.n)) || 0;
return base + kidStarLog(m).reduce((s, e) => s + (kidStarIs(e, 's', 'starState', 'declined') ? 0 : (Number(e.n) || 0)), 0);
}
function kidStarPending(m) { return kidStarLog(m).filter(e => kidStarIs(e, 'k', 'starKind', 'exchange') && kidStarIs(e, 's', 'starState', 'open')); }
 
function kidSoundOn() {
try { return localStorage.getItem(LS_KID_SOUND) !== 'off'; } catch (e) { return true; }
}
function kidPlaySound(kind) {
if (!kidSoundOn()) return;
try {
const AC = window.AudioContext || window.webkitAudioContext;
if (!AC) return;
if (!kidAudioCtx) kidAudioCtx = new AC();
const ctx = kidAudioCtx;
if (ctx.state === 'suspended') ctx.resume();
const notes = kind === 'win' ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
: kind === 'undo' ? [392, 311.13]
: [659.25, 987.77];
notes.forEach((freq, i) => {
const osc = ctx.createOscillator();
const gain = ctx.createGain();
osc.type = 'triangle';
osc.frequency.value = freq;
const t0 = ctx.currentTime + i * (kind === 'win' ? 0.11 : 0.09);
gain.gain.setValueAtTime(0.0001, t0);
gain.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
osc.connect(gain);
gain.connect(ctx.destination);
osc.start(t0);
osc.stop(t0 + 0.35);
});
} catch (e) {   }
}
function kidConfettiBurst(x, y, count) {
const bits = ['⭐', '✨', '🎉', '💛', '🌟', '🎈', '💚', '💜'];
for (let i = 0; i < count; i++) {
const el = document.createElement('span');
el.className = 'kid-confetti';
el.textContent = bits[i % bits.length];
el.style.left = x + 'px';
el.style.top = y + 'px';
document.body.appendChild(el);
const angle = Math.random() * Math.PI * 2;
const dist = 70 + Math.random() * 120;
const dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist - 50;
const rot = (Math.random() - 0.5) * 540;
if (!el.animate) { setTimeout(() => el.remove(), 50); continue; }
const anim = el.animate([
{ transform: 'translate(0, 0) scale(.3) rotate(0deg)', opacity: 1 },
{ transform: `translate(${dx}px, ${dy}px) scale(1.15) rotate(${rot}deg)`, opacity: 1, offset: 0.6 },
{ transform: `translate(${dx * 1.1}px, ${dy + 90}px) scale(.8) rotate(${rot * 1.4}deg)`, opacity: 0 },
], { duration: 950 + Math.random() * 450, easing: 'cubic-bezier(.2,.7,.3,1)' });
anim.onfinish = () => el.remove();
}
}
function kidConfettiRain() {
const bits = ['🎉', '⭐', '🎈', '🌟', '💖', '🏆', '✨', '🎊'];
const w = window.innerWidth, h = window.innerHeight;
for (let i = 0; i < 46; i++) {
const el = document.createElement('span');
el.className = 'kid-confetti';
el.textContent = bits[i % bits.length];
el.style.left = (Math.random() * w) + 'px';
el.style.top = '-30px';
el.style.fontSize = (20 + Math.random() * 18) + 'px';
document.body.appendChild(el);
if (!el.animate) { setTimeout(() => el.remove(), 50); continue; }
const drift = (Math.random() - 0.5) * 160;
const anim = el.animate([
{ transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
{ transform: `translate(${drift}px, ${h + 80}px) rotate(${(Math.random() - 0.5) * 720}deg)`, opacity: 0.9 },
], { duration: 2200 + Math.random() * 1600, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'backwards' });
anim.onfinish = () => el.remove();
}
}


var delayedPushTimer = null;
function scheduleDelayedPush() {
clearTimeout(delayedPushTimer);
delayedPushTimer = setTimeout(() => {
delayedPushTimer = null;
apiFetch('/api/pinn/push/due', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
}).catch(() => {   });
}, 10500);
}
 

function kidsAddonOn() { try { return paHas('kids.open'); } catch (e) { return false; } }


function kidPageAvailable(m) { return isKidPageEnabled(m) && kidsAddonOn(); }




function kidPageAddonTakes(memberId) {
try { return !!memberId && typeof paCall === 'function' && paCall('kidpage.has', memberId) === true; } catch (e) { return false; }
}
function openKidPage(memberId) {
if (kidPageAddonTakes(memberId)) { try { paCall('kidpage.open', memberId); } catch (e) {   } kidGateUpdate(); return; }
if (kidsAddonOn()) { paCall('kids.open', memberId); kidGateUpdate(); return; }
kidGateUpdate();
}
function renderKidPage() {
if (kidsAddonOn()) paCall('kids.render');
kidGateUpdate();
}


function initMemberKidSection(existing) {
pendingKidConfig = normalizeKidConfig(existing && existing.kid);
paCall('kids.memberSection', existing);
}


let kidGateTimer = null;
function kidGateNeeded() {
try { if (typeof paCall === 'function' && paCall('kidpage.keepOpen') === true) return false; } catch (e) {   } 
try { return !kidPageMemberId && (isDashboardKidSession() || kidsOnlyActive()); } catch (e) { return false; }
}
function kidGateUpdate() {
clearTimeout(kidGateTimer);
let el = document.getElementById('kidGate');
if (!kidGateNeeded()) { if (el) el.remove(); return; }

const waiting = kidsAddonOn() || (!!(window.pinnAddon && window.pinnAddon.isOn('kids')) && typeof paAwaiting === 'function' && paAwaiting());
if (!el) {
el = document.createElement('div');
el.id = 'kidGate';
el.setAttribute('role', 'dialog');
el.setAttribute('aria-modal', 'true');
document.body.appendChild(el);
}
const dash = isDashboardSession();
const btn = dash ? ['🏠', tk('dashboard.backToProfiles')] : ['🚪', tk('common.logOut')];
el.innerHTML = `<div class="kid-gate-box">
      <div class="kid-gate-icon">${waiting ? '⏳' : '⭐'}</div>
      <div class="kid-gate-title">${escapeHtml(tk(waiting ? 'kid.gate.loading' : 'kid.gate.off'))}</div>
      ${waiting ? '' : `<div class="kid-gate-sub">${escapeHtml(tk('kid.gate.ask'))}</div>`}
      <button type="button" class="kid-gate-btn" data-kid-gate-leave aria-label="${kidAttr(btn[1])}">${btn[0]} <span>${escapeHtml(btn[1])}</span></button>
    </div>`;
el.querySelector('[data-kid-gate-leave]').addEventListener('click', () => {
if (isDashboardSession()) { returnToDashboard(); return; }
if (confirm(tk('kid.logOutQ'))) logout();
});

if (waiting) kidGateTimer = setTimeout(() => { if (kidsAddonOn()) openDashboardKidPageIfNeeded(); else kidGateUpdate(); }, 1500);


else kidGateTimer = setTimeout(() => { try { if (typeof paFetch === 'function') paFetch(); } catch (e) {   } kidGateUpdate(); }, 60000);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('kidsdata');

;
/* js/calendarview.js */






function isCompactOverviewCalendarList() {
return currentView === 'overview' && isMobile() && calendarMode === 'day' && dayViewDisplayMode === 'list';
}
function applyOverviewCalendarHeight() {
const sec = document.getElementById('calendarSection');
const body = document.getElementById('calendarBody');
if (!sec || !body) return;
const stacked = currentView === 'overview' && (isMobile() || isPortraitOrientation());
const compact = isCompactOverviewCalendarList();
if (stacked) sec.style.height = compact ? 'auto' : '65vh';
body.style.flex = compact ? '0 0 auto' : '';
body.style.overflowY = compact ? 'visible' : '';
}

function calIsEventsPage() { return currentView === 'calendar' || (typeof paIsCalendarView === 'function' && paIsCalendarView(currentView)); }

function calHasLongViews() { return calIsEventsPage() || currentView === 'overview'; }
function calIsHostPage() { return typeof paIsCalendarView === 'function' && paIsCalendarView(currentView); }

function calShowMeals() { return !calIsHostPage(); }



function calLayerList() {
if (calIsHostPage() || typeof paCallAll !== 'function') return [];
let out = [];
try { paCallAll('calendar.layers').forEach(l => { if (Array.isArray(l)) out = out.concat(l); }); } catch (e) { out = []; }
return out.filter(l => l && /^[a-z][a-z0-9_-]{1,30}$/.test(String(l.id || '')) && typeof l.on === 'function' && typeof l.toggle === 'function');
}
function calRenderLayerBtns() {
const slot = document.getElementById('calLayerSlot');
if (!slot) return;
const layers = calLayerList();
const label = l => { try { return String(l.label() || l.id); } catch (e) { return l.id; } };
const sig = layers.map(l => l.id + ':' + (l.on() ? 1 : 0) + ':' + l.icon + ':' + label(l)).join('|');
if (slot.dataset.sig === sig) return;
slot.dataset.sig = sig;
slot.innerHTML = layers.map(l => {
const on = !!l.on();
const t = tk(on ? 'cal.layer.hide' : 'cal.layer.show', { name: label(l) });
return `<button type="button" class="cal-layerbtn w-9 h-9 rounded-full border border-ink/15 transition grid place-items-center text-sm${on ? ' is-on' : ''}" data-cal-layer="${escapeHtml(l.id)}" aria-pressed="${on}" title="${escapeHtml(t)}" aria-label="${escapeHtml(t)}">${escapeHtml(String(l.icon || '🧩').slice(0, 8))}</button>`;
}).join('');
}
document.addEventListener('click', (e) => {
const btn = e.target.closest && e.target.closest('#calLayerSlot [data-cal-layer]');
if (!btn) return;
const l = calLayerList().find(x => x.id === btn.dataset.calLayer);
if (!l) return;
try { l.toggle(); } catch (err) {   }
rebuildEvents();
renderCalendar();
});
function renderCalendar() {
try {

if (typeof clnSyncModeBtn === 'function') clnSyncModeBtn();
calRenderLayerBtns();
if (typeof clnSaveScroll === 'function') clnSaveScroll(document.getElementById('calendarBody'));
applyOverviewCalendarHeight();
calSyncPeriodBtn();
if (calHasLongViews()) {
if (calendarMode === 'day') { renderDayView(); return; }
if (calendarMode === 'month') { renderMonthGrid(); return; }
if (calendarMode === 'year') { renderYearGrid(); return; }
}
renderWeekGrid();
} finally {

if (typeof paCallAll === 'function') paCallAll('calendar.rendered');
}
}
 
const CAL_PERIODS = [['day', 'cal.day'], ['week', 'cal.week'], ['month', 'cal.month'], ['year', 'cal.year']];

function calPeriodIcon(mode) {
const n = { day: '1', week: '7', month: '31' }[mode];
const inner = n
? `<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.2h18M8 2.6v3.6M16 2.6v3.6"/><text x="12" y="18.4" text-anchor="middle">${n}</text>`
: [0, 1, 2].map(y => [0, 1, 2, 3].map(x => `<rect x="${2.6 + x * 5.1}" y="${4.4 + y * 5.6}" width="3.6" height="4" rx="1"/>`).join('')).join('');
return `<svg class="cal-period-ico" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
}
function calSyncPeriodBtn() {
const sec = document.getElementById('calendarSection');
const btn = document.getElementById('calPeriodBtn');
if (!sec || !btn) return;
const inOverview = currentView === 'overview';
sec.classList.toggle('cal-ov', inOverview);
btn.classList.toggle('hidden', !inOverview);
if (btn.dataset.mode !== calendarMode) { btn.dataset.mode = calendarMode; btn.innerHTML = calPeriodIcon(calendarMode); }
const label = tk('cal.view.switch', { name: tk((CAL_PERIODS.find(x => x[0] === calendarMode) || CAL_PERIODS[0])[1]) });
btn.title = label;
btn.setAttribute('aria-label', label);
}

function calSetMode(mode) {
calendarMode = mode;
calViewRemember('mode', calendarMode);
weekOffset = 0; monthOffset = 0; dayOffset = 0; yearOffset = 0;
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
}

function calOverviewDayLabel(d) {
const o = { weekday: 'long', day: 'numeric', month: 'long' };
if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
return d.toLocaleDateString(sysLocale(), o);
}
function calOverviewWeekLabel(monday, sunday) {
const o = { day: 'numeric', month: 'long' };
if (monday.getFullYear() !== new Date().getFullYear() || sunday.getFullYear() !== monday.getFullYear()) o.year = 'numeric';
try { return new Intl.DateTimeFormat(sysLocale(), o).formatRange(monday, sunday); } catch (e) { return fmtWeekLabel(monday, sunday); }
}
function calShortWeekLabel(monday, sunday) {
const o = { day: 'numeric', month: 'short' }, f = d => d.toLocaleDateString(sysLocale(), o).replace(/ /g, '\u00a0');
if (monday.getMonth() !== sunday.getMonth()) return f(monday) + ' – ' + f(sunday);
try { return new Intl.DateTimeFormat(sysLocale(), o).formatRange(monday, sunday); } catch (e) { return f(monday) + ' – ' + f(sunday); }
}

function calWeekendCls(d) { const n = d.getDay(); return n === 6 ? ' cal-sat' : (n === 0 ? ' cal-sun' : ''); }
function currentWeekRange() {
const base = new Date();
base.setDate(base.getDate() + weekOffset * 7);
const monday = startOfWeek(base);
const sunday = new Date(monday);
sunday.setDate(monday.getDate() + 6);
return { monday, sunday };
}
 
function attachMealDragSource(el, mealId) {
el.draggable = true;
el.addEventListener('dragstart', (e) => {
e.dataTransfer.setData('text/plain', mealId);
e.dataTransfer.effectAllowed = 'move';
});
}
function attachDayDropTarget(el, dayISO, mealTypeOverride) {
el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('ring-2', 'ring-mustard'); });
el.addEventListener('dragleave', () => el.classList.remove('ring-2', 'ring-mustard'));
el.addEventListener('drop', (e) => {
e.preventDefault();
el.classList.remove('ring-2', 'ring-mustard');
const mealId = e.dataTransfer.getData('text/plain');
const entry = mealPlan.find(p => p.id === mealId);
if (!entry) return;
if (entry.date !== dayISO) { delete entry.cooked; delete entry.cookedAt; }
entry.date = dayISO;
if (mealTypeOverride) entry.mealType = mealTypeOverride;
saveMealPlan();
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
});
}




function computeTimeRange(eventsList) {
const timed = eventsList.filter(e => e.time);
if (timed.length === 0) return { start: 8 * 60, end: 20 * 60 }; 
let minStart = Infinity, maxEnd = -Infinity;
timed.forEach(e => {
const s = toMinutes(e.time);
const en = e.endTime ? toMinutes(e.endTime) : Math.min(s + 60, 1439);
if (s < minStart) minStart = s;
if (en > maxEnd) maxEnd = en;
});
const PAD = 30; 
let start = Math.max(0, minStart - PAD);
let end = Math.min(1440, maxEnd + PAD);
const MIN_SPAN = 120; 
if (end - start < MIN_SPAN) {
const mid = (start + end) / 2;
start = Math.max(0, mid - MIN_SPAN / 2);
end = Math.min(1440, start + MIN_SPAN);
start = Math.max(0, end - MIN_SPAN);
}
return { start, end };
}



function calMealTitle(p) {
const recipe = p.recipeId ? recipes.find(r => r.id === p.recipeId) : null;
return recipe ? recipe.title : (p.title || tk('common.untitled'));
}
function calMealsOfDay(dISO) {
return mealPlan.filter(p => p.date === dISO).sort((a, b) => mealTypeRank(a.mealType) - mealTypeRank(b.mealType));
}

function calMealBarHtml(p, small) {
return `<div class="cal-meal${small ? ' is-small' : ''} fade-in" data-meal-id="${escapeHtml(p.id)}" data-meal-type="${escapeHtml(mealTypeInfo(p.mealType).id)}" title="${escapeHtml(mealTypeLabel(p.mealType, true))}">
    <span class="cal-meal-ico">${mealTypeIcon(p.mealType)}</span>
    <span class="cal-meal-txt">${small ? '' : `<small>${escapeHtml(mealTypeLabel(p.mealType, true))}</small>`}<b>${escapeHtml(calMealTitle(p))}</b></span>
    <button type="button" class="del-meal cal-meal-del" data-id="${escapeHtml(p.id)}" aria-label="${escapeHtml(tk('cal.deleteMeal'))}">×</button>
  </div>`;
}

function calMealSlotNow() {
const n = new Date();
const m = n.getHours() * 60 + n.getMinutes();
return m < 630 ? 0 : (m < 870 ? 1 : 2);
}


function calMealsScroll(list) {
if (!list) return;
const bars = Array.from(list.querySelectorAll('.cal-meal'));
list.dataset.slot = String(calMealSlotNow());
if (!bars.length || list.dataset.today !== '1') return;
const slot = calMealSlotNow();
const i = Math.max(0, bars.findIndex(b => mealTypeRank(b.dataset.mealType) >= slot));
const target = bars.find(b => mealTypeRank(b.dataset.mealType) >= slot) || bars[bars.length - 1];
const row = list.classList.contains('is-row');
const peek = i > 0 ? (row ? 28 : Math.round(target.offsetHeight * 0.35)) : 0;
if (row) list.scrollLeft = Math.max(0, target.offsetLeft - bars[0].offsetLeft - peek);
else list.scrollTop = Math.max(0, target.offsetTop - bars[0].offsetTop - peek);
}
let calMealsTimer = 0;
function calMealsWatch() {
if (calMealsTimer) return;
calMealsTimer = setInterval(() => {
if (document.hidden) return;
const slot = String(calMealSlotNow());
document.querySelectorAll('#calendarBody .cal-meals-list[data-today="1"]').forEach(l => { if (l.dataset.slot !== slot) calMealsScroll(l); });
}, 60000);
}

function calMealsBlockHtml(dISO) {
const meals = calMealsOfDay(dISO);
const today = dISO === isoDate(new Date());
return `<div class="cal-meals" data-day="${dISO}">
    <div class="cal-meals-head"><h3>${tk('cal.meals')}</h3><button type="button" id="dayAddMealBtn" class="cal-meals-add">${tk('cal.addMeal')}</button></div>
    <div id="dayMealsWrap" class="cal-meals-list is-row" data-today="${today ? 1 : 0}">${meals.length ? meals.map(p => calMealBarHtml(p, false)).join('') : `<p class="cal-meals-empty">${tk('cal.noMealsPlanned')}</p>`}</div>
  </div>`;
}

function calMealsCellHtml(dISO, todayISO) {
const meals = calMealsOfDay(dISO);
return `<div class="cal-meals-list is-cell${meals.length > 2 ? ' is-long' : ''}" data-today="${dISO === todayISO ? 1 : 0}">${meals.map(p => calMealBarHtml(p, true)).join('')}</div>
    <button type="button" class="add-meal-btn cal-meals-add is-cell" data-day="${dISO}">${tk('cal.addMeal')}</button>`;
}

function calWireMeals(root) {
root.querySelectorAll('.add-meal-btn').forEach(btn => btn.addEventListener('click', () => openMealModal(btn.dataset.day, null)));
root.querySelectorAll('.cal-meal').forEach(el => attachMealDragSource(el, el.dataset.mealId));
root.querySelectorAll('.del-meal').forEach(btn => btn.addEventListener('click', (e) => {
e.stopPropagation();
mealPlan = mealPlan.filter(p => p.id !== btn.dataset.id);
saveMealPlan();
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
}));
root.querySelectorAll('.cal-meals-list').forEach(calMealsScroll);
calMealsWatch();
}
function renderWeekGrid() {
const { monday, sunday } = currentWeekRange();
const days = [...Array(7)].map((_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; });
const label = document.getElementById('periodLabel');
const short = isMobile() && currentView !== 'overview'; 
label.classList.toggle('truncate', !short);
label.textContent = currentView === 'overview' ? calOverviewWeekLabel(monday, sunday) : (short ? calShortWeekLabel(monday, sunday) : fmtWeekLabel(monday, sunday));
const todayISO = isoDate(new Date());
const dayISOs = days.map(isoDate);

if (dayViewDisplayMode === 'rows' || dayViewDisplayMode === 'split') { clnRenderWeek(days, todayISO); return; }

if (isMobile()) { renderWeekAgenda(days, todayISO); return; }
if (dayViewDisplayMode === 'list') { renderWeekListGrid(days, todayISO); return; }


const weekEvents = events.filter(e => dayISOs.includes(e.date) && isEventVisibleAsCalendarEntry(e));
const { start: rangeStart, end: rangeEnd } = computeTimeRange(weekEvents);
const rangeSpan = rangeEnd - rangeStart;
const hourStepPercent = (60 / rangeSpan) * 100;
const body = document.getElementById('calendarBody');
body.innerHTML = `
    <div class="flex flex-col flex-1 min-h-0">
      <div class="flex shrink-0 bg-paper/95 backdrop-blur z-20">
        <div class="w-10 shrink-0"></div>
        <div id="weekHeaderRow" class="grid grid-cols-7 flex-1 min-w-0"></div>
      </div>
      <div class="flex shrink-0 border-b border-ink/10">
        <div class="w-10 shrink-0 pt-1.5 pl-0.5"><div class="cal-allday-label text-ink/40">${tk('cal.allDay')}</div></div>
        <div id="weekAllDayRow" class="grid grid-cols-7 flex-1 min-w-0"></div>
      </div>
      <div class="flex-1 min-h-0 flex">
        <div id="weekHourGutter" class="relative w-10 shrink-0">${buildHourGutterHtml(rangeStart, rangeEnd)}</div>
        <div id="weekTimelineRow" class="grid grid-cols-7 h-full flex-1 min-w-0"></div>
      </div>
      <div class="flex shrink-0 border-t border-ink/10">
        <div class="w-10 shrink-0"></div>
        <div id="weekMealsRow" class="grid grid-cols-7 flex-1 min-w-0"></div>
      </div>
    </div>
  `;
const headerRow = document.getElementById('weekHeaderRow');
const allDayRow = document.getElementById('weekAllDayRow');
const timelineRow = document.getElementById('weekTimelineRow');
const mealsRow = document.getElementById('weekMealsRow');
days.forEach(d => {
const dISO = isoDate(d);
const isToday = dISO === todayISO;
const allDayEvents = events.filter(e => e.date === dISO && !e.time && isEventVisibleAsCalendarEntry(e))
.sort((a, b) => memberFilterSortWeight(a) - memberFilterSortWeight(b))
.sort(minorSortWeight);
const timedEvents = computeEventLayout(events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e)));

const header = document.createElement('div');
header.className = 'day-col px-2 pt-3 pb-2 text-center cursor-pointer hover:bg-pine/5 transition' + calWeekendCls(d);
header.title = tk('cal.openDayView');
header.innerHTML = `
      <div class="text-[11px] uppercase tracking-wide text-ink/40">${fmtDay(d)}</div>
      <div class="mt-1 inline-flex items-center justify-center w-8 h-8 rounded-full text-sm ${isToday ? 'bg-pine text-white' : 'text-ink/80'}">${d.getDate()}</div>
    `;
header.addEventListener('click', () => jumpToDayView(dISO));
headerRow.appendChild(header);

const allDayCell = document.createElement('div');
allDayCell.className = 'day-col px-2 py-1 flex flex-col gap-1 min-h-[8px]' + calWeekendCls(d);
allDayCell.dataset.day = dISO; 
allDayEvents.forEach(ev => {
const chip = document.createElement('div');
const minor = isMinorCalEvent(ev);
chip.className = 'rounded-md px-1.5 py-1 text-[10px] text-ink truncate' + (minor ? ' cal-minor' : '') + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
const calColor1 = colorForCalendarEvent(ev);
chip.style.backgroundColor = hexToRgba(calColor1, minor ? 0.16 : 0.26);
chip.style.border = `1px solid ${hexToRgba(calColor1, minor ? 0.4 : 0.55)}`;
chip.textContent = (minor ? '' : '📅 ') + ev.title;
attachLongPress(chip, () => ev);
allDayCell.appendChild(chip);
});
allDayRow.appendChild(allDayCell);

const timelineCell = document.createElement('div');
timelineCell.className = 'day-col relative' + calWeekendCls(d);
timelineCell.dataset.day = dISO;
ctMark(timelineCell, dISO, rangeStart, rangeEnd, 'y'); 
timelineCell.style.backgroundImage = `repeating-linear-gradient(to bottom, rgba(37,35,31,0.06) 0, rgba(37,35,31,0.06) 1px, transparent 1px, transparent ${hourStepPercent}%)`;
attachDayDropTarget(timelineCell, dISO);
timedEvents.forEach(ev => {




const top = ev.fullDayFiller ? 0 : Math.min(Math.max((ev.startMin - rangeStart) / rangeSpan * 100, 0), 100);
const bottom = ev.fullDayFiller ? 100 : Math.min(Math.max((ev.endMin - rangeStart) / rangeSpan * 100, 0), 100);
const block = document.createElement('div');
block.className = 'absolute rounded-md px-1.5 py-1 text-[10px] leading-tight text-ink overflow-hidden fade-in' + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
block.style.top = top + '%';
block.style.height = Math.max(bottom - top, 3) + '%';
const calColor = colorForCalendarEvent(ev);
block.style.backgroundColor = hexToRgba(calColor, ev._lvl % 2 === 1 ? 0.16 : 0.26);
block.style.border = `1px solid ${hexToRgba(calColor, 0.55)}`;

calStackApply(block, ev, 2, hexToRgba(calColor, ev._lvl % 2 === 1 ? 0.16 : 0.26), hexToRgba(calColor, 0.55));
const assignedBar = assignedMembersBarHtml(ev);
if (assignedBar) block.style.paddingLeft = '0.5rem';
block.innerHTML = assignedBar + `<div class="cal-ev-txt font-medium truncate">${escapeHtml(ev.title)}</div>`;
block.dataset.ctEv = '1';
attachLongPress(block, () => ev);
timelineCell.appendChild(block);
});
timelineRow.appendChild(timelineCell);

const mealsCell = document.createElement('div');
mealsCell.className = 'day-col cal-meals-cell' + calWeekendCls(d);
attachDayDropTarget(mealsCell, dISO);
mealsCell.innerHTML = calMealsCellHtml(dISO, todayISO);
mealsRow.appendChild(mealsCell);
});
calWireMeals(body);
calStackTexts(timelineRow);
}





function renderWeekAgenda(days, todayISO) {
const body = document.getElementById('calendarBody');
body.innerHTML = `<div class="cal-agenda">${days.map(d => {
    const dISO = isoDate(d);
    const isToday = dISO === todayISO;
    const items = events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e))
      .sort(calListCompare);
    const meals = (calShowMeals() ? mealPlan : []).filter(p => p.date === dISO)
      .sort((a, b) => mealTypeRank(a.mealType) - mealTypeRank(b.mealType));
    const evHtml = items.map(ev => {
      const c = colorForCalendarEvent(ev);
      const t = (ev.fullDayFiller || !ev.time) ? tk('cal.allDay') : `${ev.time}${ev.endTime ? '–' + ev.endTime : ''}`;
      return `<div class="cal-agenda-ev${isMinorCalEvent(ev) ? ' cal-minor-ag' : ''}${matchesActiveMemberFilter(ev) ? '' : ' is-dim'}" data-ev="${escapeHtml(ev.id)}" style="border-left-color:${c};background:${hexToRgba(c, isMinorCalEvent(ev) ? 0.08 : 0.13)}">
        <span class="cal-agenda-time">${t}</span><span class="cal-agenda-title">${escapeHtml(ev.title)}</span></div>`;
    }).join('');
    const mealHtml = meals.map(p => {
      const recipe = p.recipeId ? recipes.find(r => r.id === p.recipeId) : null;
      const title = recipe ? recipe.title : (p.title || tk('common.untitled'));
      return `<div class="cal-agenda-meal" title="${mealTypeLabel(p.mealType, true)}">${mealTypeIcon(p.mealType)} ${escapeHtml(title)}</div>`;
    }).join('');
    return `<div class="cal-agenda-day${isToday ? ' is-today' : ''}${calWeekendCls(d)}" data-day="${dISO}">
      <button type="button" class="cal-agenda-head" data-open-day="${dISO}">
        <span class="cal-agenda-num">${d.getDate()}</span>
        <span class="cal-agenda-wd">${d.toLocaleDateString(sysLocale(), { weekday: 'long' })}<small>${d.toLocaleDateString(sysLocale(), { month: 'long', year: 'numeric' })}</small></span>
        ${isToday ? '<span class="cal-agenda-badge">' + tk('common.today') + '</span>' : ''}
      </button>
      <div class="cal-agenda-items">${evHtml || (mealHtml ? '' : '<p class="cal-agenda-empty">' + tk('cal.noEventsLabel') + '</p>')}${mealHtml}</div>
    </div>`;
  }).join('')}</div>`;
body.querySelectorAll('[data-open-day]').forEach(btn => btn.addEventListener('click', () => jumpToDayView(btn.dataset.openDay)));
body.querySelectorAll('[data-ev]').forEach(el => {
const ev = events.find(x => x.id === el.dataset.ev);
if (ev) attachLongPress(el, () => ev);
});
body.querySelectorAll('.cal-agenda-day').forEach(el => attachDayDropTarget(el, el.dataset.day));
}
function renderWeekListGrid(days, todayISO) {
const body = document.getElementById('calendarBody');
body.innerHTML = `
    <div class="flex flex-col flex-1 min-h-0">
      <div id="weekListHeaderRow" class="grid grid-cols-7 shrink-0 bg-paper/95 backdrop-blur z-20"></div>
      <div id="weekListBodyRow" class="grid grid-cols-7 flex-1 min-h-0"></div>
      <div id="weekListMealsRow" class="grid grid-cols-7 min-w-0 shrink-0 border-t border-ink/10"></div>
    </div>
  `;
const headerRow = document.getElementById('weekListHeaderRow');
const listBodyRow = document.getElementById('weekListBodyRow');
const mealsRow = document.getElementById('weekListMealsRow');
days.forEach(d => {
const dISO = isoDate(d);
const isToday = dISO === todayISO;
const allDayEvents = events.filter(e => e.date === dISO && !e.time && isEventVisibleAsCalendarEntry(e))
.sort((a, b) => memberFilterSortWeight(a) - memberFilterSortWeight(b));
const dayEventsRaw = events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e));

const header = document.createElement('div');
header.className = 'day-col px-2 pt-3 pb-2 text-center cursor-pointer hover:bg-pine/5 transition' + calWeekendCls(d);
header.title = tk('cal.openDayView');
header.innerHTML = `
      <div class="text-[11px] uppercase tracking-wide text-ink/40">${fmtDay(d)}</div>
      <div class="mt-1 inline-flex items-center justify-center w-8 h-8 rounded-full text-sm ${isToday ? 'bg-pine text-white' : 'text-ink/80'}">${d.getDate()}</div>
    `;
header.addEventListener('click', () => jumpToDayView(dISO));
headerRow.appendChild(header);

const listCell = document.createElement('div');
listCell.className = 'day-col px-1.5 py-2 flex flex-col gap-1.5 overflow-y-auto min-h-0' + calWeekendCls(d);
listCell.dataset.day = dISO;
attachDayDropTarget(listCell, dISO);

const allItems = [...new Set([...allDayEvents, ...dayEventsRaw])].sort(calListCompare);
if (allItems.length === 0) {
listCell.innerHTML = '<p class="text-[11px] text-ink/30 italic px-0.5">' + tk('cal.noEvents') + '</p>';
}
allItems.forEach(ev => {
const calColor = colorForCalendarEvent(ev);
const timeLabel = (ev.fullDayFiller || !ev.time) ? tk('cal.allDay') : `${ev.time}${ev.endTime ? '–' + ev.endTime : ''}`;
const card = document.createElement('div');
card.className = 'rounded-lg border overflow-hidden fade-in px-1.5 py-1' + (isMinorCalEvent(ev) ? ' cal-minor-wl' : '') + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
card.style.backgroundColor = hexToRgba(calColor, 0.16);
card.style.borderColor = hexToRgba(calColor, 0.55);
card.innerHTML = `
        <div class="text-[9px] text-ink/50 font-medium">${timeLabel}</div>
        <div class="text-[11px] font-head truncate text-ink leading-tight">${escapeHtml(ev.title)}</div>
      `;
attachLongPress(card, () => ev);
listCell.appendChild(card);
});
listBodyRow.appendChild(listCell);

const mealsCell = document.createElement('div');
mealsCell.className = 'day-col cal-meals-cell' + calWeekendCls(d);
attachDayDropTarget(mealsCell, dISO);
mealsCell.innerHTML = calMealsCellHtml(dISO, todayISO);
mealsRow.appendChild(mealsCell);
});
calWireMeals(body);
}
function jumpToDayView(dISO) {
const d = new Date(dISO);
dayOffset = Math.round((d - new Date(new Date().toDateString())) / 86400000);
calendarMode = 'day';

if (calIsHostPage()) { renderCalendar(); } else { currentView = 'calendar'; setView('calendar'); }
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === 'day'));
}



function calWeekdayLabels(width) {
const out = [];
for (let i = 0; i < 7; i++) {
const d = new Date(2024, 0, 1 + i); 
let s;
try { s = d.toLocaleDateString(sysLocale(), { weekday: width }); } catch (e) { s = ''; }
out.push(s.replace(/\.$/, ''));
}
return out;
}
function buildHourGutterHtml(rangeStart, rangeEnd) {
const rangeSpan = rangeEnd - rangeStart;
if (rangeSpan <= 0) return '';
const firstHour = Math.ceil(rangeStart / 60);
const lastHour = Math.floor(rangeEnd / 60);
let html = '';
for (let h = firstHour; h <= lastHour; h++) {
const pct = (h * 60 - rangeStart) / rangeSpan * 100;
const label = String(h % 24).padStart(2, '0') + ':00';
html += `<div class="absolute right-1 -translate-y-1/2 text-[10px] text-ink/40 whitespace-nowrap" style="top:${pct}%">${label}</div>`;
}
return html;
}
function renderDayView() {
const d = new Date();
d.setDate(d.getDate() + dayOffset);
const dISO = isoDate(d);



const showInlineMeals = !(isMobile() && currentView === 'overview') && calShowMeals();

const periodLabelEl = document.getElementById('periodLabel');
if (currentView === 'overview') {
periodLabelEl.textContent = calOverviewDayLabel(d);
} else if (isMobile()) {

const weekdayShort = d.toLocaleDateString(sysLocale(), { weekday: 'short' });
const monthShort = d.toLocaleDateString(sysLocale(), { month: 'short' });
periodLabelEl.classList.remove('truncate');
periodLabelEl.innerHTML = `<span class="block leading-tight">${weekdayShort} ${d.getDate()}.</span><span class="block leading-tight">${monthShort}</span>`;
} else {
periodLabelEl.classList.add('truncate');
periodLabelEl.textContent = d.toLocaleDateString(sysLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
const allDayEvents = events.filter(e => e.date === dISO && !e.time && isEventVisibleAsCalendarEntry(e))
.sort((a, b) => memberFilterSortWeight(a) - memberFilterSortWeight(b))
.sort(minorSortWeight);
const dayEventsRaw = events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e));
const timedEvents = computeEventLayout(dayEventsRaw);
const { start: rangeStart, end: rangeEnd } = computeTimeRange(dayEventsRaw);
const rangeSpan = rangeEnd - rangeStart;
const hourStepPercent = (60 / rangeSpan) * 100;
const body = document.getElementById('calendarBody');
const mealsBlockHtml = showInlineMeals ? calMealsBlockHtml(dISO) : '';
if (dayViewDisplayMode === 'rows' || dayViewDisplayMode === 'split') {

body.innerHTML = `<div class="flex flex-col flex-1 min-h-0 w-full"><div id="dayLanesWrap" class="flex-1 min-h-0 flex flex-col"></div>${mealsBlockHtml}</div>`;
clnRenderDay(document.getElementById('dayLanesWrap'), dISO, dayEventsRaw);
} else if (dayViewDisplayMode === 'list') {
const compactList = isCompactOverviewCalendarList();
body.innerHTML = `
      <div class="flex flex-col w-full${compactList ? '' : ' flex-1 min-h-0'}">
        <div id="dayListWrap" class="${compactList ? '' : 'flex-1 min-h-0 overflow-y-auto '}px-4 py-3 flex flex-col gap-2"></div>
        ${mealsBlockHtml}
      </div>
    `;
const listWrap = document.getElementById('dayListWrap');

const allItems = [...new Set([...allDayEvents, ...dayEventsRaw])].sort(calListCompare);
if (allItems.length === 0) {
listWrap.innerHTML = '<p class="text-sm text-ink/30 italic px-1">' + tk('cal.noEvents') + '</p>';
}
allItems.forEach(ev => {
const calColor = colorForCalendarEvent(ev);
const timeLabel = (ev.fullDayFiller || !ev.time) ? tk('cal.allDay') : `${ev.time}${ev.endTime ? '–' + ev.endTime : ''}`;
const assignedBar = assignedMembersBarHtml(ev);
const card = document.createElement('div');
card.className = 'rounded-xl border overflow-hidden fade-in flex relative' + (isMinorCalEvent(ev) ? ' cal-minor-card' : '') + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
card.style.backgroundColor = hexToRgba(calColor, 0.16);
card.style.borderColor = hexToRgba(calColor, 0.55);
card.innerHTML = `
        ${assignedBar}
        <div class="flex-1 min-w-0 px-3 py-2.5" style="${assignedBar ? 'padding-left:0.75rem' : ''}">
          <div class="text-[11px] text-ink/50 font-medium">${timeLabel}</div>
          <div class="font-head text-base truncate text-ink">${escapeHtml(ev.title)}</div>
          ${ev.location ? `<div class="text-xs text-ink/60 mt-0.5">📍 ${escapeHtml(ev.location)}</div>` : ''}
        </div>
      `;
attachLongPress(card, () => ev);
listWrap.appendChild(card);
});
} else {
body.innerHTML = `
    <div class="flex flex-col flex-1 min-h-0 w-full">
      <div class="flex px-4 pt-3">
        <div class="w-10 shrink-0 pt-0.5"><div class="cal-allday-label text-ink/40">${tk('cal.allDay')}</div></div>
        <div id="dayAllDayWrap" class="flex-1 min-w-0 flex flex-col gap-1.5"></div>
      </div>
      <div class="flex-1 min-h-0 px-4 py-2 flex">
        <div id="dayHourGutter" class="relative w-10 shrink-0">${buildHourGutterHtml(rangeStart, rangeEnd)}</div>
        <div id="dayTimeline" class="relative flex-1 min-w-0" style="background-image: repeating-linear-gradient(to bottom, rgba(37,35,31,0.08) 0, rgba(37,35,31,0.08) 1px, transparent 1px, transparent ${hourStepPercent}%);"></div>
      </div>
      ${mealsBlockHtml}
    </div>
  `;
const allDayWrap = document.getElementById('dayAllDayWrap');
allDayEvents.forEach(ev => {
const row = document.createElement('div');
const minor = isMinorCalEvent(ev);
row.className = 'rounded-lg px-3 py-2 text-sm text-ink fade-in' + (minor ? ' cal-minor-row' : '') + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
const calColor2 = colorForCalendarEvent(ev);
row.style.backgroundColor = hexToRgba(calColor2, minor ? 0.16 : 0.26);
row.style.border = `1px solid ${hexToRgba(calColor2, minor ? 0.4 : 0.55)}`;
row.textContent = (minor ? '' : '📅 ') + ev.title;
attachLongPress(row, () => ev);
allDayWrap.appendChild(row);
});
const timeline = document.getElementById('dayTimeline');
ctMark(timeline, dISO, rangeStart, rangeEnd, 'y'); 
attachDayDropTarget(timeline, dISO);
if (timedEvents.length === 0 && allDayEvents.length === 0) {
const hint = document.createElement('p');
hint.className = 'absolute top-2 left-2 text-sm text-ink/30 italic';
hint.textContent = tk('cal.noEvents');
timeline.appendChild(hint);
}
timedEvents.forEach(ev => {
const top = ev.fullDayFiller ? 0 : Math.min(Math.max((ev.startMin - rangeStart) / rangeSpan * 100, 0), 100);
const bottom = ev.fullDayFiller ? 100 : Math.min(Math.max((ev.endMin - rangeStart) / rangeSpan * 100, 0), 100);
const block = document.createElement('div');
block.className = 'absolute rounded-lg px-2 py-1.5 text-xs text-ink overflow-hidden fade-in' + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
block.style.top = top + '%';
block.style.height = Math.max(bottom - top, 3) + '%';
const calColor = colorForCalendarEvent(ev);
block.style.backgroundColor = hexToRgba(calColor, ev._lvl % 2 === 1 ? 0.16 : 0.26);
block.style.border = `1px solid ${hexToRgba(calColor, 0.55)}`;

calStackApply(block, ev, 4, hexToRgba(calColor, ev._lvl % 2 === 1 ? 0.16 : 0.26), hexToRgba(calColor, 0.55));
const assignedBar = assignedMembersBarHtml(ev);
if (assignedBar) block.style.paddingLeft = '0.75rem';
block.innerHTML = assignedBar + `<div class="cal-ev-txt font-medium truncate">${escapeHtml(ev.title)}</div>`;
block.dataset.ctEv = '1';
attachLongPress(block, () => ev);
timeline.appendChild(block);
});
calStackTexts(timeline);
}
if (showInlineMeals) {
attachDayDropTarget(document.getElementById('dayMealsWrap'), dISO);
document.getElementById('dayAddMealBtn').addEventListener('click', () => openMealModal(dISO, null));
}
calWireMeals(body);
}
function renderMonthGrid() {
const base = new Date();
base.setMonth(base.getMonth() + monthOffset);
const year = base.getFullYear(), monthIndex = base.getMonth();
document.getElementById('periodLabel').classList.add('truncate');
document.getElementById('periodLabel').textContent = base.toLocaleDateString(sysLocale(), { month: 'long', year: 'numeric' });
const todayISO = isoDate(new Date());

if (dayViewDisplayMode === 'rows' || dayViewDisplayMode === 'split') {
const n = new Date(year, monthIndex + 1, 0).getDate();
clnRenderWeek([...Array(n)].map((_, i) => new Date(year, monthIndex, i + 1)), todayISO, { month: true });
return;
}
const cells = monthGridDays(year, monthIndex);
const weekdayLabels = calWeekdayLabels('short');
const mobileMonth = isMobile();
const body = document.getElementById('calendarBody');
body.innerHTML = `
    <div class="grid grid-cols-7 text-center text-[11px] uppercase tracking-wide text-ink/40 px-2 pt-2">
      ${weekdayLabels.map(l => `<div class="py-1">${l}</div>`).join('')}
    </div>
    <div class="grid grid-cols-7 flex-1 gap-px bg-ink/10 px-2 pb-2 mt-1 rounded-lg overflow-hidden">
      ${cells.map(d => {
        const dISO = isoDate(d);
        const inMonth = d.getMonth() === monthIndex;
        const isToday = dISO === todayISO;
        const dayEvents = events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e))
          .sort(calListCompare);
        const shown = dayEvents.slice(0, mobileMonth ? 4 : 2);
        const more = dayEvents.length - shown.length;
        const hasMeals = calShowMeals() && mealPlan.some(p => p.date === dISO);
        return `<button class="month-cell text-left p-1.5 bg-paper hover:bg-pine/5 transition flex flex-col gap-1 min-h-[76px]${mobileMonth ? ' cal-month-cell-m' : ''}${calWeekendCls(d)} ${inMonth ? '' : 'opacity-35'}" data-day="${dISO}">
          <span class="text-xs flex items-center justify-between">
            <span class="${isToday ? 'inline-flex w-5 h-5 rounded-full bg-pine text-white items-center justify-center' : ''}">${d.getDate()}</span>
            ${hasMeals ? '<span title="' + tk('cal.mealPlanned') + '" class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-mustard-50 shadow-sm shrink-0 leading-none">🍽</span>' : ''}
          </span>
          ${mobileMonth
            ? `<span class="cal-month-dots">${shown.map(ev => `<i${isMinorCalEvent(ev) ? ' class="minor"' : ''} style="background:${colorForCalendarEvent(ev)}${matchesActiveMemberFilter(ev) ? '' : ';opacity:.3'}"></i>`).join('')}${more > 0 ? `<em>+${more}</em>` : ''}</span>`
            : `${shown.map(ev => `<span class="block truncate text-[10px] rounded px-1 py-0.5 text-ink${isMinorCalEvent(ev) ? ' cal-minor' : ''}${matchesActiveMemberFilter(ev) ? '' : ' opacity-30'}" style="background:${hexToRgba(colorForCalendarEvent(ev), isMinorCalEvent(ev) ? 0.16 : 0.26)};border:1px solid ${hexToRgba(colorForCalendarEvent(ev), 0.55)}">${escapeHtml(ev.title)}</span>`).join('')}${more > 0 ? `<span class="text-[10px] text-ink/40">${tk('cal.lanes.more', { n: more })}</span>` : ''}`}
        </button>`;
      }).join('')}
    </div>
  `;
body.querySelectorAll('.month-cell').forEach(btn => {
btn.addEventListener('click', () => jumpToDayView(btn.dataset.day));
attachDayDropTarget(btn, btn.dataset.day);
});
}


function calYearMarks(year) {
const out = {};
const ok = (c) => /^#[0-9a-fA-F]{6}$/.test(String(c || ''));
let all = [];
try { all = typeof paCallAll === 'function' ? paCallAll('calendar.yearMarks', year) : []; } catch (e) { all = []; }
(all || []).forEach(m => {
if (!m || typeof m !== 'object') return;
Object.keys(m).forEach(iso => {
if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !m[iso] || typeof m[iso] !== 'object') return;
const o = out[iso] || (out[iso] = { fill: [], dots: [] });
if (Array.isArray(m[iso].fill)) m[iso].fill.filter(ok).forEach(c => { if (o.fill.length < 6) o.fill.push(c); });
if (Array.isArray(m[iso].dots)) m[iso].dots.filter(ok).forEach(c => { if (o.dots.length < 3) o.dots.push(c); });
});
});
return out;
}

function calPie(cols) {
if (cols.length === 1) return cols[0];
const step = 100 / cols.length;
return 'conic-gradient(' + cols.map((c, i) => c + ' ' + (i * step).toFixed(2) + '% ' + ((i + 1) * step).toFixed(2) + '%').join(', ') + ')';
}
function renderYearGrid() {
const base = new Date();
base.setFullYear(base.getFullYear() + yearOffset);
const year = base.getFullYear();
document.getElementById('periodLabel').classList.add('truncate');
document.getElementById('periodLabel').textContent = String(year);
const todayISO = isoDate(new Date());
const weekdayLabels = calWeekdayLabels('narrow');
const body = document.getElementById('calendarBody');
const marks = calYearMarks(year);
const meals = calShowMeals();
body.innerHTML = `<div class="${isMobile() ? 'grid grid-cols-2 gap-2 p-2' : currentView === 'overview' ? 'cal-year-ov' : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4'}">${
    [...Array(12)].map((_, monthIndex) => {
      const cells = monthGridDays(year, monthIndex);
      const monthLabel = new Date(year, monthIndex, 1).toLocaleDateString(sysLocale(), { month: 'long' });
      return `
        <div class="rounded-xl border border-ink/10 bg-white p-3">
          <button class="year-month-label font-head text-sm mb-2 hover:text-pine transition" data-month="${monthIndex}">${monthLabel}</button>
          <div class="grid grid-cols-7 gap-[2px] text-center text-[9px] text-ink/30 mb-1">
            ${weekdayLabels.map(l => `<div>${l}</div>`).join('')}
          </div>
          <div class="grid grid-cols-7 gap-[2px]">
            ${cells.map(d => {
              const dISO = isoDate(d);
              const inMonth = d.getMonth() === monthIndex;
              const isToday = dISO === todayISO;
              const hasItems = events.some(e => e.date === dISO) || (meals && mealPlan.some(p => p.date === dISO));
              const mk = inMonth ? marks[dISO] : null;
              if (mk && (mk.fill.length || mk.dots.length)) {
                // marks of an add-on (since 1.189.0): round background in the colours, dots under the number
                const fill = mk.fill.length ? `background:${calPie(mk.fill)};color:#fff;` : '';
                return `<button class="year-day cal-ymark text-[10px] w-full aspect-square grid place-items-center relative${mk.fill.length ? ' is-filled' : ''}${isToday ? ' is-today' : ''}" style="${fill}" data-day="${dISO}">
                  <span class="cal-ymark-n">${d.getDate()}</span>
                  ${mk.dots.length ? `<span class="cal-ydots">${mk.dots.map(c => `<i style="background:${c}"></i>`).join('')}</span>` : ''}
                </button>`;
              }
              return `<button class="year-day text-[10px] w-full aspect-square rounded grid place-items-center relative ${inMonth ? 'text-ink/70 hover:bg-pine/10' : 'text-ink/20'} ${isToday ? 'bg-pine text-white' : (inMonth ? calWeekendCls(d) : '')}" data-day="${dISO}">
                ${d.getDate()}
                ${hasItems && !isToday ? '<span class="absolute bottom-0.5 w-1 h-1 rounded-full bg-mustard"></span>' : ''}
              </button>`;
            }).join('')}
          </div>
        </div>
      `;
    }).join('')
  }</div>`;
body.querySelectorAll('.year-day').forEach(btn => btn.addEventListener('click', () => {
if (currentView === 'overview') { jumpToDayView(btn.dataset.day); return; } 
const d = new Date(btn.dataset.day);
dayOffset = Math.round((d - new Date(new Date().toDateString())) / 86400000);
calendarMode = 'day';
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === 'day'));
renderCalendar();
}));
body.querySelectorAll('.year-month-label').forEach(btn => btn.addEventListener('click', () => {
const base2 = new Date(year, parseInt(btn.dataset.month, 10), 1);
monthOffset = (base2.getFullYear() - new Date().getFullYear()) * 12 + (base2.getMonth() - new Date().getMonth());
calendarMode = 'month';
if (currentView === 'overview') calViewRemember('mode', 'month'); 
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === 'month'));
renderCalendar();
}));
}
 



const LS_CAL_VIEW = 'pinn.calendarView';
function calViewPlace() { return currentView === 'overview' ? 'overview' : 'calendar'; }
function calViewReadAll() {
try { const all = JSON.parse(localStorage.getItem(LS_CAL_VIEW) || '{}'); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; } catch (e) { return {}; }
}
function calViewProfile() { const u = currentUser(); return u && u.id ? String(u.id) : ''; }
function calViewRemember(what, value) {
const id = calViewProfile();
if (!id || (what === 'mode' && calIsHostPage())) return; 
const all = calViewReadAll(), place = calViewPlace();
const mine = all[id] && typeof all[id] === 'object' ? all[id] : (all[id] = {});
mine[place] = Object.assign({}, mine[place], { [what]: value });
try { localStorage.setItem(LS_CAL_VIEW, JSON.stringify(all)); } catch (e) {   }
}
function calViewMemory(place) {
const mine = calViewReadAll()[calViewProfile()], m = (mine && mine[place]) || {};
const phone = isMobile();
const modes = CAL_PERIODS.map(x => x[0]);
const dayFirst = phone || (place === 'overview' && isPortraitOrientation());

const scope = phone ? defaultViewScopeMobile : defaultViewScopeDesktop;
const former = scope === 'both' || scope === place ? (phone ? defaultViewModeMobile : defaultViewModeDesktop) : 'timeline';
return {
mode: modes.includes(m.mode) ? m.mode : (dayFirst ? 'day' : 'week'),
display: ['timeline', 'list', 'rows', 'split'].includes(m.display) ? m.display : former,
};
}
 
document.querySelectorAll('.mode-btn').forEach(btn => {
btn.addEventListener('click', () => calSetMode(btn.dataset.mode));
});
document.getElementById('calPeriodBtn').addEventListener('click', () => {
const i = CAL_PERIODS.findIndex(x => x[0] === calendarMode);
calSetMode(CAL_PERIODS[(i + 1) % CAL_PERIODS.length][0]);
});
document.getElementById('prevPeriod').addEventListener('click', () => {
if (calendarMode === 'day') dayOffset--;
else if (calHasLongViews() && calendarMode === 'month') monthOffset--;
else if (calHasLongViews() && calendarMode === 'year') yearOffset--;
else weekOffset--;
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
});
document.getElementById('nextPeriod').addEventListener('click', () => {
if (calendarMode === 'day') dayOffset++;
else if (calHasLongViews() && calendarMode === 'month') monthOffset++;
else if (calHasLongViews() && calendarMode === 'year') yearOffset++;
else weekOffset++;
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
});
document.getElementById('todayBtn').addEventListener('click', () => {
weekOffset = 0; monthOffset = 0; dayOffset = 0; yearOffset = 0;
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendarview');
