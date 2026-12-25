
(function (root) {
  var BN = '০১২৩৪৫৬৭৮৯';

  function toAscii(s) {
    return String(s).replace(/[০-৯]/g, function (d) { return String(BN.indexOf(d)); });
  }
  function toBangla(s) {
    return String(s).replace(/[0-9]/g, function (d) { return BN.charAt(+d); });
  }

  function normalize(raw) {
    var s = toAscii(raw);
    var hadPlus = /^\s*\+/.test(s);
    var d = s.replace(/\D/g, '');
    if (d.indexOf('880') === 0) d = d.slice(3);
    else if ((hadPlus || d.length >= 13) && d.indexOf('88') === 0) d = d.slice(2);
    if (d.charAt(0) === '1') d = '0' + d;
    return d.slice(0, 11);
  }

  function mask(d) {
    return d.length > 5 ? d.slice(0, 5) + ' ' + d.slice(5) : d;
  }

  function isValid(d) {
    return /^01[3-9]\d{8}$/.test(d);
  }

  function problem(d) {
    if (!d.length) return 'মোবাইল নম্বর লেখা হয়নি।';
    if (d.length < 11) return 'নম্বরে আরও ' + toBangla(11 - d.length) + ' অঙ্ক লিখুন।';
    if (!isValid(d)) return 'নম্বর ০১৩ থেকে ০১৯ এর মধ্যে শুরু হতে হবে।';
    return '';
  }

  function attach(input) {
    function run() {
      var caret = input.selectionStart == null ? input.value.length : input.selectionStart;
      var before = normalize(input.value.slice(0, caret)).length;
      var d = normalize(input.value);
      var shown = toBangla(mask(d));
      input.value = shown;
      input.dataset.value = d;
      input.dataset.problem = problem(d);
      var pos = 0, seen = 0;
      while (pos < shown.length && seen < before) { if (shown.charAt(pos) !== ' ') seen++; pos++; }
      if (input.setSelectionRange) { try { input.setSelectionRange(pos, pos); } catch (e) {  } }
    }
    input.addEventListener('input', run);
    input.addEventListener('paste', function () { setTimeout(run, 0); });
    run();
    return run;
  }

  var api = { toAscii: toAscii, toBangla: toBangla, normalize: normalize, mask: mask, isValid: isValid, problem: problem, attach: attach };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PhoneInput = api;
})(typeof window !== 'undefined' ? window : this);
