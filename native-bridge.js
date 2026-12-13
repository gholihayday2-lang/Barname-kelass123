/* پل بین برنامه و اندروید: اثر انگشت و ذخیره‌ی فایل. در مرورگر کاری نمی‌کند. */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var P = C.Plugins;

  window.AuthBridge = {
    verify: async function () {
      try {
        var r = await P.NativeBiometric.isAvailable();
        if (!r.isAvailable) { alert('اثر انگشتی روی گوشی ثبت نشده است.'); return false; }
        await P.NativeBiometric.verifyIdentity({ title: 'داوری حفظ قرآن', reason: 'ورود با اثر انگشت', negativeButtonText: 'ورود با رمز' });
        return true;
      } catch (e) { return false; }
    }
  };

  var blobs = new Map();
  var create = URL.createObjectURL.bind(URL);
  URL.createObjectURL = function (b) { var u = create(b); blobs.set(u, b); return u; };

  function toBase64(blob) {
    return new Promise(function (ok, no) {
      var r = new FileReader();
      r.onload = function () { ok(r.result.split(',')[1] || ''); };
      r.onerror = no;
      r.readAsDataURL(blob);
    });
  }
  async function shareFile(blob, name) {
    try {
      var safe = name.replace(/[\\/:*?"<>|]/g, '_');
      var f = await P.Filesystem.writeFile({ path: safe, data: await toBase64(blob), directory: 'CACHE' });
      await P.Share.share({ title: safe, files: [f.uri] });
    } catch (e) {
      if (!/cancel/i.test(e && e.message)) alert('ارسال فایل ناموفق بود: ' + (e && e.message));
    }
  }
  var click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    var blob = blobs.get(this.href);
    if (this.download && blob) { shareFile(blob, this.download); return; }
    return click.call(this);
  };

  /* دکمه‌ی بازگشت اندروید */
  function isOpen(id) { var e = document.getElementById(id); return e && e.classList.contains('active'); }
  P.App.addListener('backButton', function () {
    var lock = document.getElementById('lock');
    if (lock && lock.classList.contains('on')) return P.App.minimizeApp();
    var modals = [['errorModal', 'closeErrorModal'], ['pageEditModal', 'closePageEditModal'], ['awqModal', 'closeAwqModal']];
    for (var i = 0; i < modals.length; i++) if (isOpen(modals[i][0])) return window[modals[i][1]]();
    var tab = document.querySelector('.tabs button.on');
    if (tab && tab.dataset.tab !== 'exam') return document.querySelector('.tabs button[data-tab="exam"]').click();
    if (isOpen('judgeSheet')) return window.closeJudgeSheet();
    if (isOpen('archiveModal')) return window.closeArchiveModal();
    P.App.minimizeApp();
  });

  /* دکمه‌ی تمام‌صفحه */
  var full = false;
  window.addEventListener('load', function () {
    window.toggleFullscreen = function () { full = !full; P.SystemBars[full ? 'hide' : 'show']({}); };
  });
})();
