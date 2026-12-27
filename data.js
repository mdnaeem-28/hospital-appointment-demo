
(function (root) {

  var TODAY = '2026-12-24';

  var LIVE = !!root.APP_LIVE;
  if (LIVE) TODAY = new Date(Date.now() + 6 * 3600000).toISOString().slice(0, 10);

  var CLOSED_DOW = [5, 6];
  var BN = '০১২৩৪৫৬৭৮৯';
  var MON = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  var WD = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];
  function parseD(s) { var p = s.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
  function shift(s, n) { var d = parseD(s); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function isOpenDay(s) { return CLOSED_DOW.indexOf(parseD(s).getUTCDay()) < 0; }

  function openDay(n) { var x = TODAY, step = n < 0 ? -1 : 1, left = Math.abs(n); while (left) { x = shift(x, step); if (isOpenDay(x)) left--; } return x; }
  function bnd(n) { return String(n).replace(/[0-9]/g, function (c) { return BN.charAt(+c); }); }
  function dday(s) { var x = parseD(s); return bnd(x.getUTCDate()) + ' ' + MON[x.getUTCMonth()] + ' ' + bnd(x.getUTCFullYear()); }
  function dow(s) { return WD[parseD(s).getUTCDay()]; }
  function dfull(s) { return dow(s) + ' ' + dday(s); }
  function daysTo(s) { return Math.round((parseD(s) - parseD(TODAY)) / 86400000); }
  // How people count: how many days from now. Nothing for the current date, the date itself says it.
  function away(s) { var n = daysTo(s); return n > 0 ? bnd(n) + ' দিন পরে' : n < 0 ? bnd(-n) + ' দিন আগে' : ''; }
  function dwhen(s) { return dfull(s) + (daysTo(s) > 0 ? ', ' + away(s) : ''); }


  function dr(name, g, rank, degree, days) { return { name: name, g: g, rank: rank, degree: degree, days: days }; }
  var PROF = 'অধ্যাপক', ASSOC = 'সহযোগী অধ্যাপক', ASST = 'সহকারী অধ্যাপক', MO = 'মেডিকেল অফিসার';
  var ALL = [0, 1, 2, 3, 4], A = [0, 2, 4], B = [1, 3], C = [0, 1, 3];


  var DEPTS = [
    { id: 'med', name: 'মেডিসিন', icon: 'stethoscope', desc: 'জ্বর, ডায়াবেটিস, উচ্চ রক্তচাপ ও সাধারণ রোগ', room: '২০৪', closedDates: [],
      doctors: [dr('ডা. রফিকুল ইসলাম', 'm', PROF, 'এমবিবিএস, এফসিপিএস (মেডিসিন)', A), dr('ডা. শারমিন সুলতানা', 'f', ASSOC, 'এমবিবিএস, এমডি (ইন্টারনাল মেডিসিন)', ALL), dr('ডা. তানভীর আহমেদ', 'm', ASST, 'এমবিবিএস, এফসিপিএস (মেডিসিন)', B), dr('ডা. ফারহানা ইয়াসমিন', 'f', ASST, 'এমবিবিএস, এমসিপিএস', C), dr('ডা. সাইফুল করিম', 'm', MO, 'এমবিবিএস', ALL)],
      conditions: ['অনেক দিনের জ্বর', 'ডায়াবেটিস', 'উচ্চ রক্তচাপ', 'গ্যাস্ট্রিক ও পেটের সমস্যা', 'শ্বাসকষ্ট ও হাঁপানি', 'থাইরয়েডের সমস্যা', 'দুর্বলতা ও ওজন কমে যাওয়া'] },
    { id: 'ped', name: 'শিশু', icon: 'baby', desc: 'শিশুদের জ্বর, কাশি ও টিকা', room: '১০১', closedDates: LIVE ? [] : [openDay(2)],
      doctors: [dr('ডা. মোস্তফা কামাল', 'm', PROF, 'এমবিবিএস, এফসিপিএস (শিশুরোগ)', A), dr('ডা. নাসরিন আক্তার', 'f', ASST, 'এমবিবিএস, ডিসিএইচ', ALL), dr('ডা. ইমরান হোসেন', 'm', ASST, 'এমবিবিএস, এমডি (শিশুরোগ)', B), dr('ডা. সাদিয়া রহমান', 'f', MO, 'এমবিবিএস', C)],
      conditions: ['জ্বর ও সর্দি কাশি', 'নিউমোনিয়া ও শ্বাসকষ্ট', 'ডায়রিয়া ও বমি', 'অপুষ্টি ও ওজন না বাড়া', 'শিশুর নিয়মিত টিকা', 'খিঁচুনি', 'ত্বকের ফুসকুড়ি'] },
    { id: 'card', name: 'হৃদরোগ', icon: 'heart-pulse', desc: 'বুকে ব্যথা, ধড়ফড় ও রক্তচাপ', room: '৩১২', closedDates: [],
      doctors: [dr('ডা. আব্দুল্লাহ আল মামুন', 'm', PROF, 'এমবিবিএস, ডি কার্ড, এমডি (কার্ডিওলজি)', B), dr('ডা. রওশন আরা', 'f', ASSOC, 'এমবিবিএস, এমডি (কার্ডিওলজি)', A), dr('ডা. জাহিদুল হক', 'm', ASST, 'এমবিবিএস, ডি কার্ড', ALL)],
      conditions: ['বুকে ব্যথা', 'বুক ধড়ফড়', 'উচ্চ রক্তচাপ', 'হার্ট অ্যাটাকের পরের চিকিৎসা', 'অল্প হাঁটলেই হাঁপিয়ে ওঠা', 'পা ফুলে যাওয়া'] },
    { id: 'ortho', name: 'হাড় ও জোড়া', icon: 'bone', desc: 'হাড়, জোড়া ও হাঁটুর ব্যথা', room: '৩০৬', closedDates: [],
      doctors: [dr('ডা. আনোয়ার হোসেন', 'm', PROF, 'এমবিবিএস, এমএস (অর্থোপেডিক্স)', [0, 1, 2, 4]), dr('ডা. মাহমুদুল হাসান', 'm', ASSOC, 'এমবিবিএস, ডি অর্থো, এমএস (অর্থোপেডিক্স)', ALL), dr('ডা. তাসলিমা খানম', 'f', ASST, 'এমবিবিএস, ডি অর্থো', B), dr('ডা. রাকিবুল ইসলাম', 'm', MO, 'এমবিবিএস', C)],
      conditions: ['হাঁটু ও কোমরের ব্যথা', 'হাড় ভাঙা', 'জোড়া ফুলে যাওয়া', 'বাতের ব্যথা', 'ঘাড় ও পিঠের ব্যথা', 'মচকানো ও খেলার আঘাত'] },
    { id: 'eye', name: 'চক্ষু', icon: 'eye', desc: 'চোখের ব্যথা, ঝাপসা দেখা ও চশমা', room: '১১৫', closedDates: [],
      doctors: [dr('ডা. শাহনাজ পারভীন', 'f', PROF, 'এমবিবিএস, এফসিপিএস (চক্ষু)', A), dr('ডা. কামরুজ্জামান', 'm', ASSOC, 'এমবিবিএস, ডিও', ALL), dr('ডা. মেহেদী হাসান', 'm', MO, 'এমবিবিএস', B)],
      conditions: ['ঝাপসা দেখা', 'চোখের ছানি', 'চোখ লাল হওয়া ও ব্যথা', 'চশমার পাওয়ার পরীক্ষা', 'চোখে আঘাত', 'ডায়াবেটিস রোগীর চোখ পরীক্ষা'] },
    { id: 'ent', name: 'নাক কান গলা', icon: 'ear', desc: 'কানে ব্যথা, গলা ব্যথা ও সাইনাস', room: '২১০', closedDates: [],
      doctors: [dr('ডা. নজরুল ইসলাম', 'm', ASSOC, 'এমবিবিএস, এফসিপিএস (ইএনটি)', ALL), dr('ডা. সুমাইয়া তাবাসসুম', 'f', ASST, 'এমবিবিএস, ডিএলও', B)],
      conditions: ['কানে ব্যথা ও পুঁজ', 'কানে কম শোনা', 'গলা ব্যথা ও টনসিল', 'নাক বন্ধ ও সাইনাস', 'নাক দিয়ে রক্ত পড়া', 'গলার স্বর বসে যাওয়া'] },
    { id: 'skin', name: 'ত্বক', icon: 'hand', desc: 'চুলকানি, ফুসকুড়ি ও এলার্জি', room: '১১২', closedDates: LIVE ? [] : [openDay(1)],
      doctors: [dr('ডা. হাবিবুর রহমান', 'm', ASSOC, 'এমবিবিএস, ডিডিভি', A), dr('ডা. আফরোজা বেগম', 'f', ASST, 'এমবিবিএস, এফসিপিএস (চর্মরোগ)', ALL)],
      conditions: ['চুলকানি ও খোসপাঁচড়া', 'দাদ ও ছত্রাক', 'এলার্জি', 'ব্রণ', 'চুল পড়া', 'ঘা যা শুকায় না'] },
    { id: 'gyn', name: 'গাইনি ও প্রসূতি', icon: 'heart-handshake', desc: 'গর্ভকালীন সেবা ও নারীদের রোগ', room: '২১৪', closedDates: [],
      doctors: [dr('ডা. সেলিনা আক্তার', 'f', PROF, 'এমবিবিএস, এফসিপিএস (গাইনি)', A), dr('ডা. মাহফুজা খাতুন', 'f', ASST, 'এমবিবিএস, ডিজিও', ALL), dr('ডা. নুসরাত জাহান', 'f', MO, 'এমবিবিএস', B)],
      conditions: ['গর্ভকালীন নিয়মিত পরীক্ষা', 'প্রসব ও প্রসবের পরের সেবা', 'মাসিকের সমস্যা', 'তলপেটে ব্যথা', 'জরায়ুর সমস্যা', 'পরিবার পরিকল্পনার পরামর্শ'] },
    { id: 'surg', name: 'সার্জারি', icon: 'scissors', desc: 'অপারেশন লাগে এমন রোগ ও কাটা ঘা', room: '৩০২', closedDates: [],
      doctors: [dr('ডা. মনিরুজ্জামান', 'm', PROF, 'এমবিবিএস, এফসিপিএস (সার্জারি)', B), dr('ডা. আরিফুল হক', 'm', ASSOC, 'এমবিবিএস, এমএস (সার্জারি)', A), dr('ডা. লাবনী দাস', 'f', ASST, 'এমবিবিএস, এফসিপিএস (সার্জারি)', ALL)],
      conditions: ['হার্নিয়া', 'পিত্তথলির পাথর', 'অ্যাপেন্ডিক্স', 'পাইলস', 'টিউমার বা চাকা', 'কাটা ঘা ও ফোড়া'] },
    { id: 'neuro', name: 'নিউরো মেডিসিন', icon: 'brain', desc: 'মাথা ব্যথা, স্ট্রোক ও স্নায়ুর রোগ', room: '৩১৮', closedDates: [],
      doctors: [dr('ডা. গোলাম কিবরিয়া', 'm', PROF, 'এমবিবিএস, এমডি (নিউরোলজি)', B), dr('ডা. ইশরাত জাহান', 'f', ASST, 'এমবিবিএস, এমডি (নিউরোলজি)', ALL)],
      conditions: ['অনেক দিনের মাথা ব্যথা', 'স্ট্রোকের পরের চিকিৎসা', 'খিঁচুনি', 'হাত পা অবশ হওয়া', 'হাত কাঁপা', 'ভুলে যাওয়া'] },

    { id: 'mental', name: 'মানসিক স্বাস্থ্য', icon: 'smile', desc: 'দুশ্চিন্তা, মন খারাপ, ঘুম ও আসক্তির সমস্যা', room: '২০৮', closedDates: [], doctors: [],
      conditions: ['অনেক দিন মন খারাপ', 'বেশি দুশ্চিন্তা ও ভয়', 'ঘুমের সমস্যা', 'আসক্তি', 'আচরণে হঠাৎ বদল'] },
    { id: 'dental', name: 'দন্ত', icon: 'smile', desc: 'দাঁত ও মাড়ির ব্যথা', room: '১০৫', closedDates: [], doctors: [],
      conditions: ['দাঁতে ব্যথা', 'মাড়ি ফোলা ও রক্ত পড়া', 'দাঁতে গর্ত', 'দাঁত তোলা', 'মুখে ঘা'] }
  ];


  var OFFICERS = [['ডা. শফিকুল আলম', 'm'], ['ডা. রেহানা পারভীন', 'f'], ['ডা. মিজানুর রহমান', 'm'], ['ডা. তানজিলা হক', 'f'], ['ডা. আশরাফুল ইসলাম', 'm'], ['ডা. সাবরিনা নওশিন', 'f'], ['ডা. ফয়সাল মাহমুদ', 'm']];
  var DOC_IMG = { m: ['doc-02.jpg', 'doc-04.jpg', 'doc-06.jpg', 'doc-08.jpg', 'doc-10.jpg', 'doc-12.jpg'], f: ['doc-01.jpg', 'doc-03.jpg', 'doc-05.jpg', 'doc-07.jpg', 'doc-09.jpg', 'doc-11.jpg'] };


  var TYPE = { mch: 'মেডিকেল কলেজ হাসপাতাল', sadar: 'সদর হাসপাতাল', uhc: 'উপজেলা স্বাস্থ্য কমপ্লেক্স', specialized: 'বিশেষায়িত হাসপাতাল' };
  var IMG = { mch: 'hosp-generic-mch.jpg', sadar: 'hosp-generic-sadar.jpg', uhc: 'hosp-generic-uhc.jpg', specialized: 'hosp-generic-mch.jpg' };
  function hs(id, name, short, type, district, area, address, mapq, more) {
    return Object.assign({ id: id, name: name, short: short, type: type, typeLabel: TYPE[type], district: district, area: area, address: address, mapq: mapq, img: IMG[type], gate: 'নিচতলা, জরুরি গেট', off: [], on: [] }, more || {});
  }
  var HOSPITALS = [
    hs('h1', 'শের-ই-বাংলা মেডিকেল কলেজ হাসপাতাল', 'শের-ই-বাংলা মেডিকেল', 'mch', 'বরিশাল', 'বান্দ রোড', 'বান্দ রোড, বরিশাল', 'Sher-e-Bangla Medical College Hospital Barishal', { img: 'hosp-h1.jpg', off: ['xray'], amb: ['০১৬৩২ ২৩৬৯৯৪', '01632236994'], blood: ['০১৮৫০ ৯৩৭২২৮', '01850937228'] }),
    hs('h2', 'ঢাকা মেডিকেল কলেজ হাসপাতাল', 'ঢাকা মেডিকেল', 'mch', 'ঢাকা', 'বকশীবাজার', 'সেক্রেটারিয়েট রোড, বকশীবাজার, ঢাকা', 'Dhaka Medical College Hospital', { img: 'hosp-h2.jpg' }),
    hs('h3', 'বরিশাল জেনারেল হাসপাতাল (সদর হাসপাতাল)', 'বরিশাল জেনারেল', 'sadar', 'বরিশাল', 'সদর রোড', 'সদর রোড, বরিশাল', 'Barishal General Hospital'),
    hs('h4', 'বাকেরগঞ্জ উপজেলা স্বাস্থ্য কমপ্লেক্স', 'বাকেরগঞ্জ', 'uhc', 'বরিশাল', 'বাকেরগঞ্জ', 'বাকেরগঞ্জ, বরিশাল', 'Bakerganj Upazila Health Complex', { off: ['rabies'] }),
    hs('h5', 'উজিরপুর উপজেলা স্বাস্থ্য কমপ্লেক্স', 'উজিরপুর', 'uhc', 'বরিশাল', 'উজিরপুর', 'উজিরপুর, বরিশাল', 'Wazirpur Upazila Health Complex', { buy: ['rabies'] }),
    hs('h6', 'শহীদ সোহরাওয়ার্দী মেডিকেল কলেজ হাসপাতাল', 'সোহরাওয়ার্দী মেডিকেল', 'mch', 'ঢাকা', 'শেরেবাংলা নগর', 'শেরেবাংলা নগর, ঢাকা', 'Shaheed Suhrawardy Medical College Hospital', { buy: ['rabies'] }),
    hs('h7', 'কুর্মিটোলা জেনারেল হাসপাতাল', 'কুর্মিটোলা জেনারেল', 'sadar', 'ঢাকা', 'কুর্মিটোলা', 'কুর্মিটোলা, ঢাকা', 'Kurmitola General Hospital', { typeLabel: 'জেনারেল হাসপাতাল', on: ['icu'] }),
    hs('h8', 'চট্টগ্রাম মেডিকেল কলেজ হাসপাতাল', 'চট্টগ্রাম মেডিকেল', 'mch', 'চট্টগ্রাম', 'পাঁচলাইশ', 'কে বি ফজলুল কাদের রোড, চট্টগ্রাম', 'Chittagong Medical College Hospital'),
    hs('h9', 'রাজশাহী মেডিকেল কলেজ হাসপাতাল', 'রাজশাহী মেডিকেল', 'mch', 'রাজশাহী', 'লক্ষ্মীপুর', 'লক্ষ্মীপুর, রাজশাহী', 'Rajshahi Medical College Hospital'),
    hs('h10', 'সিলেট এম এ জি ওসমানী মেডিকেল কলেজ হাসপাতাল', 'ওসমানী মেডিকেল', 'mch', 'সিলেট', 'মেডিকেল রোড', 'মেডিকেল রোড, সিলেট', 'Sylhet MAG Osmani Medical College Hospital'),
    hs('h11', 'খুলনা মেডিকেল কলেজ হাসপাতাল', 'খুলনা মেডিকেল', 'mch', 'খুলনা', 'বয়রা', 'বয়রা, খুলনা', 'Khulna Medical College Hospital'),
    hs('h12', 'পটুয়াখালী ২৫০ শয্যা জেনারেল হাসপাতাল', 'পটুয়াখালী জেনারেল', 'sadar', 'পটুয়াখালী', 'পটুয়াখালী সদর', 'পটুয়াখালী সদর, পটুয়াখালী', 'Patuakhali 250 Bed General Hospital', { typeLabel: 'জেনারেল হাসপাতাল' }),
    hs('h13', 'জাতীয় চক্ষু বিজ্ঞান ইনস্টিটিউট ও হাসপাতাল', 'জাতীয় চক্ষু ইনস্টিটিউট', 'specialized', 'ঢাকা', 'আগারগাঁও', 'শেরেবাংলা নগর, আগারগাঁও, ঢাকা', 'National Institute of Ophthalmology Dhaka'),
    hs('h14', 'ঝালকাঠি সদর হাসপাতাল', 'ঝালকাঠি সদর', 'sadar', 'ঝালকাঠি', 'ঝালকাঠি সদর', 'ঝালকাঠি সদর, ঝালকাঠি', 'Jhalokati Sadar Hospital', { off: ['rabies'] })
  ];

  var BD = root.HOSP_BD || { areas: {}, ups: {}, uhc: [], list: [] };
  HOSPITALS.forEach(function (h) { h.district = h.district.normalize('NFC'); h.up = BD.ups[h.id] || h.area; h.en = h.mapq; });
  function where(up, district) { return up.indexOf(district) === 0 ? up : up + ', ' + district; }
  function add(id, name, short, type, district, up, en, more) {
    HOSPITALS.push(hs(id, name, short, type, district, up, where(up, district), en + ' ' + BD.areas[district][0], Object.assign({ up: up, en: en }, more)));
  }
  BD.uhc.forEach(function (x) { add(x[0], x[2] + ' উপজেলা স্বাস্থ্য কমপ্লেক্স', x[2], 'uhc', x[1], x[2], x[3]); });
  BD.list.forEach(function (x) {
    var m = {}; if (x[7]) m.depts = x[7].split(' '); if (x[8]) m.typeLabel = x[8]; if (x[8] === 'সরকারি হাসপাতাল') m.small = true;
    add(x[0], x[1], x[2], x[3], x[4], x[5], x[6], m);
  });


  function test(name, room, time, report) { return { name: name, room: room, time: time, report: report }; }
  var LAB = 'প্যাথলজি, নিচতলা ১০৮', LT = 'সকাল ৮টা থেকে দুপুর ১টা', LONG = 'সকাল ৮টা থেকে দুপুর ২টা';
  var T_UHC = [test('রক্তের হিমোগ্লোবিন', LAB, LT, 'সেদিনই'), test('প্রস্রাব পরীক্ষা', LAB, LT, 'পরের দিন'), test('রক্তের সুগার', LAB, LT, 'সেদিনই')];
  var T_SADAR = T_UHC.concat([test('এক্স রে (বহির্বিভাগ)', 'ইমেজিং, নিচতলা ১১০', LONG, 'সেদিনই'), test('আলট্রাসনোগ্রাম', 'ইমেজিং, নিচতলা ১১১', 'সকাল ৯টা থেকে দুপুর ১টা', 'সেদিনই'), test('ইসিজি', 'ইসিজি কক্ষ, নিচতলা ১০৯', LONG, 'সেদিনই'), test('রক্তের গ্রুপ ও ক্রস ম্যাচিং', 'ব্লাড ব্যাংক, নিচতলা ১০৭', LONG, 'সেদিনই')]);
  var T_MCH = T_SADAR.concat([test('সিটি স্ক্যান', 'রেডিওলজি, নিচতলা ১২০', LONG, '২ দিন পরে'), test('এমআরআই', 'রেডিওলজি, নিচতলা ১২১', LT, '৩ দিন পরে'), test('ইকো (হৃদযন্ত্রের আলট্রাসনোগ্রাম)', 'হৃদরোগ বিভাগ, তিনতলা ৩১৪', LT, 'সেদিনই'), test('ডায়ালাইসিস', 'ডায়ালাইসিস কক্ষ, দোতলা ২২০', 'আগে নাম লেখাতে হয়', 'সেদিনই')]);
  var T_EYE = [test('চশমার পাওয়ার পরীক্ষা', 'কক্ষ ১১৬, নিচতলা', LONG, 'সেদিনই'), test('চোখের চাপ পরীক্ষা', 'কক্ষ ১১৭, নিচতলা', LT, 'সেদিনই'), test('রেটিনা পরীক্ষা', 'কক্ষ ১১৮, নিচতলা', LT, 'সেদিনই'), test('রক্তের সুগার', LAB, LT, 'সেদিনই')];
  var EPI = { id: 'epi', name: 'শিশুদের নিয়মিত টিকা (ইপিআই)', days: 'রবি থেকে বৃহস্পতি, শিশু বিভাগ' };
  var TT = { id: 'tt', name: 'টিটেনাস টিকা', days: 'প্রতিদিন, জরুরি বিভাগ' };
  var RAB = { id: 'rabies', name: 'জলাতঙ্ক (রেবিস) টিকা', days: 'প্রতিদিন, জরুরি বিভাগ' };
  var SNAKE = { id: 'snake', name: 'সাপের কামড়ের ইনজেকশন (অ্যান্টিভেনম)', days: 'প্রতিদিন, জরুরি বিভাগ' };
  var HEPB = { id: 'hepb', name: 'হেপাটাইটিস বি টিকা', days: 'রবি থেকে বৃহস্পতি, মেডিসিন বিভাগ', buy: true };
  var SERVICES = [
    { id: 'opd', name: 'জরুরি বিভাগ', short: 'জরুরি বিভাগ' },
    { id: 'rabies', name: 'কুকুর বা বিড়ালের কামড়ের টিকা', short: 'রেবিস টিকা' },
    { id: 'blood', name: 'রক্ত সঞ্চালন', short: 'রক্ত' },
    { id: 'xray', name: 'জরুরি বিভাগের এক্স রে', short: 'এক্স রে' },
    { id: 'icu', name: 'আইসিইউ', short: 'আইসিইউ' }
  ];
  var TIERS = {
    uhc: { depts: ['med', 'ped', 'gyn'], tests: T_UHC, vaccines: [EPI, TT, RAB], services: ['opd', 'rabies'] },
    sadar: { depts: ['med', 'ped', 'ortho', 'eye', 'ent', 'skin', 'gyn', 'surg'], tests: T_SADAR, vaccines: [EPI, TT, RAB, SNAKE, HEPB], services: ['opd', 'rabies', 'blood', 'xray'] },
    mch: { depts: ['med', 'ped', 'card', 'ortho', 'eye', 'ent', 'skin', 'gyn', 'surg', 'neuro'], tests: T_MCH, vaccines: [EPI, TT, RAB, SNAKE, HEPB], services: ['opd', 'rabies', 'blood', 'xray', 'icu'] },
    specialized: { depts: ['eye'], tests: T_EYE, vaccines: [], services: ['opd'] }
  };
  function findH(id) { return HOSPITALS.filter(function (h) { return h.id === id; })[0]; }

  function buys(h, vid) { return (h.buy || (/^h1000/.test(h.id) && +h.id.slice(-2) % 3 === 0 ? ['rabies'] : [])).indexOf(vid) >= 0; }

  function info(id) {
    var h = findH(id), t = TIERS[h.type];
    function has(sid) { return h.off.indexOf(sid) < 0 && (t.services.indexOf(sid) >= 0 || h.on.indexOf(sid) >= 0); }
    var own = h.depts || t.depts, eye = own.indexOf('eye') >= 0, kids = own.indexOf('ped') >= 0;
    return {
      depts: own, tests: h.type === 'specialized' && !eye ? T_SADAR : t.tests,
      vaccines: (h.type === 'specialized' && kids ? [EPI] : t.vaccines).map(function (v) { return Object.assign({ on: h.off.indexOf(v.id) < 0 }, v, { buy: !!v.buy || buys(h, v.id) }); }),
      services: SERVICES.map(function (s) { return Object.assign({ on: has(s.id), vax: s.id === 'rabies', buy: buys(h, s.id) }, s); })
    };
  }

  function doctorsFor(hid, did) {
    var h = findH(hid), d = DEPTS.filter(function (x) { return x.id === did; })[0], list, di = DEPTS.indexOf(d);
    if (h.type === 'mch') list = d.doctors.map(function (x, i) { return Object.assign({ head: i === 0 }, x); });
    else {
      list = [];
      var start = (+hid.slice(1) * 2 + di) % OFFICERS.length;
      for (var i = 0; i < (h.type === 'uhc' ? 2 : 3); i++) { var o = OFFICERS[(start + i) % OFFICERS.length]; list.push({ name: o[0], g: o[1], rank: MO, degree: 'এমবিবিএস', days: i === 0 ? ALL : i === 1 ? A : B, head: false }); }
    }
    var used = { m: di, f: di };
    return list.map(function (x) { var set = DOC_IMG[x.g]; x.img = set[used[x.g]++ % set.length]; return x; });
  }


  // stock: ok = all of it, low = only part (give of need), out = none. got: true or false after the pharmacy visit.
  function rxm(name, dose, rule, days, more) { return Object.assign({ name: name, dose: dose, rule: rule, days: days }, more || {}); }
  var PHARMACY = 'ফার্মেসি, নিচতলা রুম ১০৩';

  var RECORDS = {
    b11: { diagnosis: 'রক্তস্বল্পতা', next: openDay(12), advice: ['শাক, ডিম ও কলিজা খাওয়ান।', 'সিরাপ খাওয়ানোর আগে বোতল ঝাঁকিয়ে নিন।'], tests: ['রক্তের হিমোগ্লোবিন', 'প্রস্রাব পরীক্ষা'],
      meds: [rxm('আয়রন সিরাপ', '১ চামচ', 'দিনে ১ বার, খাবারের পরে', '৩০ দিন', { stock: 'ok' }), rxm('ভিটামিন সি ২৫০ মি.গ্রা.', '১টি বড়ি', 'দিনে ১ বার', '৩০ দিন', { stock: 'out' })] },
    b1: { diagnosis: 'গ্যাস্ট্রিকের সমস্যা', next: openDay(10), advice: ['ঝাল ও ভাজাপোড়া কম খান।', 'সময়মতো খাবার খান।'],
      meds: [rxm('ওমিপ্রাজল ২০ মি.গ্রা.', '১টি ক্যাপসুল', 'দিনে ২ বার, খাবারের আগে', '১৪ দিন', { stock: 'low', need: '২৮টির', give: '১৪টি' }), rxm('প্যারাসিটামল ৫০০ মি.গ্রা.', '১টি বড়ি', 'ব্যথা থাকলে দিনে ৩ বার', '৩ দিন', { stock: 'ok' }), rxm('অ্যান্টাসিড সিরাপ', '২ চামচ', 'দিনে ৩ বার, খাবারের পরে', '৭ দিন', { stock: 'out' })] },

    b7: { diagnosis: 'হাঁটুর ব্যথা (বয়সজনিত ক্ষয়)', next: openDay(8), advice: ['সিঁড়ি কম ভাঙুন, নিচু আসনে বসবেন না।', 'প্রতিদিন হালকা হাঁটুন ও হাঁটুর ব্যায়াম করুন।', 'ব্যথা বাড়লে বা হাঁটু ফুলে গেলে দেরি না করে আসুন।'],
      meds: [rxm('প্যারাসিটামল ৫০০ মি.গ্রা.', '১টি বড়ি', 'দিনে ৩ বার', '৫ দিন', { got: true }), rxm('ওমিপ্রাজল ২০ মি.গ্রা.', '১টি ক্যাপসুল', 'দিনে ২ বার, খাবারের আগে', '৭ দিন', { got: true }), rxm('ক্যালসিয়াম ৫০০ মি.গ্রা.', '১টি বড়ি', 'দিনে ১ বার', '৩০ দিন', { got: true }), rxm('ডাইক্লোফেনাক জেল', '১টি টিউব', 'দিনে ২ বার হাঁটুতে', 'টিউব শেষ হওয়া পর্যন্ত', { got: false })] },
    b8: { diagnosis: 'সর্দি জ্বর ও কাশি', next: null, advice: ['কুসুম গরম পানি পান করুন ও বিশ্রাম নিন।'], meds: [rxm('প্যারাসিটামল ৫০০ মি.গ্রা.', '১টি বড়ি', 'জ্বর থাকলে দিনে ৩ বার', '৩ দিন')] },
    b9: { diagnosis: 'ডায়াবেটিস (টাইপ ২)', next: openDay(12), advice: ['চিনি ও মিষ্টি বাদ দিন।', 'প্রতিদিন ৩০ মিনিট হাঁটুন।', 'পরের বার খালি পেটের রক্তের সুগার রিপোর্ট সঙ্গে আনুন।'], meds: [rxm('মেটফরমিন ৫০০ মি.গ্রা.', '১টি বড়ি', 'দিনে ২ বার, খাবারের পরে', '৩০ দিন')] },
    b10: { diagnosis: 'চোখে কম দেখা, চশমা দরকার', next: null, advice: ['লেখা পড়ার সময় চশমা পরুন।'], meds: [rxm('চোখের ড্রপ (কৃত্রিম অশ্রু)', '১ ফোঁটা', 'দিনে ৩ বার', '১৫ দিন')] },
    b4: { diagnosis: 'গ্যাস্ট্রিকের সমস্যা', next: openDay(6), advice: ['ঝাল ও ভাজাপোড়া কম খান।', 'সময়মতো খাবার খান।'], meds: [rxm('ওমিপ্রাজল ২০ মি.গ্রা.', '১টি ক্যাপসুল', 'দিনে ২ বার, খাবারের আগে', '১৪ দিন')] },
    b6: { diagnosis: 'কুকুরের কামড়ের পরের চিকিৎসা', next: null, advice: ['টিকার বাকি ডোজ তারিখমতো নিন।'], meds: [rxm('অ্যামোক্সিসিলিন ৫০০ মি.গ্রা.', '১টি ক্যাপসুল', 'দিনে ৩ বার, খাবারের পরে', '৫ দিন')] }
  };
  function res(k, v, range, flag) { return { k: k, v: v, range: range, flag: flag }; }
  var REPORTS = [
    { id: 'r1', patient: 'p4', name: 'হাঁটুর এক্স রে', date: openDay(-3), hospital: 'h1', rows: [res('হাঁটুর জোড়ার ফাঁক', '৩ মি.মি.', '৪ থেকে ৬ মি.মি.', 'low'), res('হাড়ে ভাঙা', 'নেই', 'ভাঙা না থাকা', 'normal')] },
    { id: 'r2', patient: 'p4', name: 'রক্ত পরীক্ষা (CBC)', date: openDay(-3), hospital: 'h1', rows: [res('হিমোগ্লোবিন', '১২.৪ g/dL', '১৩ থেকে ১৭ g/dL', 'low'), res('শ্বেত রক্তকণিকা', '৭,২০০ /cumm', '৪,০০০ থেকে ১১,০০০ /cumm', 'normal')] },
    { id: 'r3', patient: 'p2', name: 'রক্তের সুগার (খালি পেটে)', date: openDay(-8), hospital: 'h1', rows: [res('সুগার', '৮.২ mmol/L', '৩.৯ থেকে ৫.৫ mmol/L', 'high')] },
    { id: 'r4', patient: 'p2', name: 'HbA1c (তিন মাসের গড় সুগার)', date: openDay(-8), hospital: 'h1', rows: [res('HbA1c', '৭.৬%', '৫.৭% এর নিচে', 'high')] },
    { id: 'r5', patient: 'p1', name: 'রক্ত পরীক্ষা (CBC)', date: shift(TODAY, -24), hospital: 'h3', rows: [res('হিমোগ্লোবিন', '১৪.১ g/dL', '১৩ থেকে ১৭ g/dL', 'normal')] }
  ];


  var LATER = {
    b11: [
      { id: 'r6', patient: 'p3', name: 'রক্তের হিমোগ্লোবিন', date: TODAY, hospital: 'h1', rows: [res('হিমোগ্লোবিন', '৯.৮ g/dL', '১১.৫ থেকে ১৫.৫ g/dL', 'low')] },
      { id: 'r7', patient: 'p3', name: 'প্রস্রাব পরীক্ষা', date: TODAY, hospital: 'h1', rows: [res('সংক্রমণ', 'নেই', 'সংক্রমণ না থাকা', 'normal')] }
    ]
  };

  var DATA = {
    LATER: LATER,
    TODAY: TODAY,
    MON: MON,
    WD: WD,
    parseD: parseD,
    dfull: dfull, dwhen: dwhen, dday: dday, away: away, daysTo: daysTo, weekday: dow,
    isOpenDay: isOpenDay,
    openDay: openDay,
    shift: shift,
    PHARMACY: PHARMACY,
    NOW_MIN: 500,
    FEE: 10,
    WINDOW_DAYS: 3, 
    bookDays: function () { var a = []; for (var i = 0; i < this.WINDOW_DAYS; i++) a.push(openDay(i)); return a; },
    SEATS_PER_WINDOW: 10,
    RESERVED_PER_WINDOW: 2, 
    RESERVED_AGE: 65,
    HOLD_SECONDS: 300,
    CALL_SECONDS: 600,
    OTP_CODE: '123456',
    OTP_WAIT: 45,
    DEMO_PHONE: '01712345678',
    district: 'বরিশাল', 
    hospitals: HOSPITALS,
    areas: BD.areas,
    where: where,
    info: info,
    doctorsFor: doctorsFor,
    depts: DEPTS,
    records: RECORDS,
    reports: REPORTS,
    windowStarts: [540, 580, 620, 660, 700, 740, 780],
    windowLen: 40,
    relations: ['নিজে', 'মা', 'বাবা', 'স্বামী', 'স্ত্রী', 'ছেলে', 'মেয়ে', 'অন্য'],
    reasons: ['আমার পরিকল্পনা বদলেছে', 'ভুল সময় বেছেছি', 'অন্য জায়গায় দেখিয়েছি', 'অন্য কারণ'],
    steps: ['জরুরি গেটে যান ও টিকিট দেখান।', 'জরুরি বিভাগের কর্মী আপনার তথ্য দেখে চিকিৎসা শুরু করবেন।', 'ভর্তি লাগলে কর্মী বাকি কাগজপত্রে সাহায্য করবেন।'],
    hotlines: [
      { id: 'n999', name: 'জাতীয় জরুরি সেবা', sub: 'পুলিশ, ফায়ার, অ্যাম্বুলেন্স', num: '৯৯৯', tel: '999' },
      { id: 'n16263', name: 'স্বাস্থ্য বাতায়ন', sub: 'স্বাস্থ্য পরামর্শ', num: '১৬২৬৩', tel: '16263' }
    ],
    gates: [
      { id: 'main', name: 'প্রধান ফটক', way: 'বড় রাস্তার পাশে। ঢুকে সোজা গেলে বহির্বিভাগ ভবন।' },
      { id: 'opd', name: 'বহির্বিভাগ গেট', way: 'প্রধান ফটকের বাঁ পাশে। ঢুকেই টিকিট কাউন্টার, তার পরে লিফট ও সিঁড়ি।' },
      { id: 'er', name: 'জরুরি গেট', way: 'ভবনের ডান পাশে, সব সময় খোলা। অ্যাম্বুলেন্স এখানে থামে।' }
    ],

    awareness: [
      { id: 'a1', title: 'শীতে শিশুর ঠান্ডা ও নিউমোনিয়া', line: 'শ্বাস দ্রুত হলে দেরি না করে শিশু বিভাগে আনুন।', icon: 'baby', img: 'banner-child-winter.jpg', alt: 'কোলে থাকা একটি শিশু', body: 'শিশুর শ্বাস দ্রুত হলে, বুক দেবে গেলে বা খেতে না পারলে শিশু বিভাগে আনুন। বিভাগ বন্ধ থাকলে জরুরি বিভাগে যান।' },
      { id: 'a2', title: 'বিনামূল্যে ডায়াবেটিস পরীক্ষা ক্যাম্প', line: dwhen(openDay(3)) + ', হাসপাতালের মাঠে', icon: 'droplet', img: 'banner-diabetes.jpg', alt: 'রক্তের সুগার পরীক্ষা করা হচ্ছে', body: 'ক্যাম্পের সময় হাসপাতাল ঠিক করে জানাবে।' },
      { id: 'a3', title: 'শিশুদের টিকা সপ্তাহ', line: 'জন্ম নিবন্ধন কার্ড সঙ্গে আনুন।', icon: 'syringe', img: 'banner-vaccine.jpg', alt: 'শিশুর মুখে টিকার ফোঁটা দেওয়া হচ্ছে', body: 'শিশুর জন্ম নিবন্ধন কার্ড সঙ্গে আনুন। তারিখ হাসপাতাল ঠিক করে জানাবে।' },
      { id: 'a4', title: 'জ্বর হলে খেয়াল রাখুন', line: 'জ্বর তিন দিনের বেশি থাকলে ডাক্তার দেখান।', icon: 'thermometer', img: 'banner-fever.jpg', alt: 'থার্মোমিটারে জ্বর মাপা হচ্ছে', body: 'জ্বর তিন দিনের বেশি থাকলে ডাক্তার দেখান। শ্বাসকষ্ট বা খিঁচুনি হলে সঙ্গে সঙ্গে জরুরি বিভাগে যান।' }
    ],
    videos: [
      { id: 'v1', dept: 'ped', doctor: 'ডা. নাসরিন আক্তার', role: 'সহকারী অধ্যাপক, শিশু বিভাগ', title: 'শীতে শিশুর নিউমোনিয়া: কখন হাসপাতালে আনবেন', thumb: 'শিশুর নিউমোনিয়া', len: '৩:১২', icon: 'baby', points: ['শিশুকে গরম কাপড়ে রাখুন, মাথা ও পা ঢেকে রাখুন।', 'শ্বাস দ্রুত হলে বা বুক দেবে গেলে দেরি না করে হাসপাতালে আনুন।', 'বুকের দুধ ও তরল খাবার বারবার দিন।'] },
      { id: 'v2', dept: 'ortho', doctor: 'ডা. মাহমুদুল হাসান', role: 'সহযোগী অধ্যাপক, হাড় ও জোড়া বিভাগ', title: 'শীতে জোড়ার ব্যথা বাড়লে কী করবেন', thumb: 'শীতে জোড়ার ব্যথা', len: '২:৪০', icon: 'bone', points: ['হাঁটু ও অন্য জোড়া গরম কাপড়ে ঢেকে রাখুন।', 'প্রতিদিন হালকা ব্যায়াম ও হাঁটাহাঁটি করুন।', 'ডাক্তারের পরামর্শ ছাড়া ব্যথার ওষুধ খাবেন না।'] }
    ],
    faq: [
      { q: 'কত দিন আগে অ্যাপয়েন্টমেন্ট নেওয়া যায়?', a: '২ দিন আগে পর্যন্ত। শুক্র ও শনিবার বহির্বিভাগ বন্ধ থাকে, তাই ওই দুই দিন গোনা হয় না। আসার সময় বাছার পর আসনটি ৫ মিনিট আপনার জন্য ধরা থাকে।' },
      { q: 'সময় বদলানো যায়?', a: 'একটি অ্যাপয়েন্টমেন্টের সময় একবার বদলানো যায়, কোনো ফি লাগে না। বিভাগ বন্ধ থাকলে নতুন সময় নেওয়া আলাদা।' },
      { q: 'সংরক্ষিত আসন কারা পাবেন?', a: '৬৫ বছর বা বেশি বয়সী, গর্ভবতী ও প্রতিবন্ধী রোগী। বয়স রোগীর তথ্য থেকে নেওয়া হয়। গর্ভবতী বা প্রতিবন্ধী হলে পরিবার থেকে রোগীর তথ্যে টিক দিন। হাসপাতাল প্রমাণ দেখতে চাইতে পারে।' },
      { q: 'টোকেন কীভাবে পাব?', a: 'অ্যাপয়েন্টমেন্ট নিন। হাসপাতালে পৌঁছে অ্যাপে টিকিট প্রিন্ট করলে টোকেন নম্বর আসবে।' },
      { q: 'আসার সময়ে পৌঁছাতে না পারলে কী হবে?', a: 'দেরিতে এলে আপনি পরের ফাঁকা আসনে ঢুকবেন। না আসতে পারলে অ্যাপয়েন্টমেন্ট বাতিল করুন।' },
      { q: 'অন্য কারও জন্য অ্যাপয়েন্টমেন্ট নেওয়া যায়?', a: 'যায়। পরিবারের সদস্য যোগ করে তাঁকে রোগী হিসেবে বেছে নিন।' },
      { q: 'টাকা ফেরত পাব?', a: 'অনলাইনে দেওয়া ১০ টাকা ফেরত হয় না। বিভাগ বন্ধ থাকলে আপনি নতুন সময় পাবেন এবং আবার টাকা লাগবে না।' }
    ],

    seed: function () {
      var next1 = openDay(1), next2 = openDay(2), prev1 = openDay(-1);
      function sent() { return { ratings: { doctor: 4, pharmacy: 4 }, tags: {}, text: '', anon: true }; }

      function visit(id, patient, hid, did, ago, ticket, doc, feedback) {
        return { id: id, patient: patient, hospital: hid, dept: did, date: openDay(-ago), start: 580, status: 'done', pay: 'bkash', ticket: ticket, note: '', token: 12, doctor: doctorsFor(hid, did)[doc].name, tests: [], feedback: feedback };
      }
      function up(id, patient, did, date, start, status, pay, ticket) { return { id: id, patient: patient, hospital: 'h1', dept: did, date: date, start: start, status: status, pay: pay, ticket: ticket, note: '', token: null }; }
      return {
        v: 9,
        meds: [
          { patient: 'p1', name: 'ওমিপ্রাজল ২০', how: '১টা ক্যাপসুল · সকালে খাবারের আগে', left: 5 },
          { patient: 'p2', name: 'মেটফরমিন ৫০০', how: '১টা ট্যাবলেট · দিনে ২ বার খাবারের পরে', left: 22 },
          { patient: 'p4', name: 'প্যারাসিটামল ৫০০', how: '১টা ট্যাবলেট · দিনে ৩ বার', left: 2 },
          { patient: 'p4', name: 'ওমিপ্রাজল ২০', how: '১টা ক্যাপসুল · দিনে ২ বার খাবারের আগে', left: 4 },
          { patient: 'p4', name: 'ক্যালসিয়াম ৫০০', how: '১টা ট্যাবলেট · দিনে ১ বার', left: 27 }
        ],
        vaccines: [
          // days: as written on the prescription. Day 0 is the date of the first dose. given: how many are taken.
          { id: 'v1', patient: 'p1', vid: 'rabies', name: 'জলাতঙ্ক (রেবিস) টিকা', days: [0, 3, 7, 14, 28], start: shift(TODAY, -24), given: 4, hospital: 'h3', visit: 'b6', where: 'জরুরি বিভাগ' }
        ],
        session: { loggedIn: false, phone: '' },
        theme: 'light', textSize: 'normal',
        prefs: { awareness: true },
        nowMin: 500, offline: false,
        demo: { pay: 'success', fast: false },
        hospital: 'h1', myHospital: null,
        activePatient: 'p1',
        nextTicket: 4723, nextEmergency: 12, nextNotif: 100, nextPatient: 5, nextBooking: 20,
        patients: [
          { id: 'p1', name: 'রহিম উদ্দিন', short: 'র', rel: 'নিজে', age: 38, phone: '01712345678', nid: '', pregnant: false, disabled: false, treatment: { dept: 'med', condition: 'গ্যাস্ট্রিকের সমস্যা' } },
          { id: 'p2', name: 'ফাতেমা বেগম', short: 'ফা', rel: 'মা', age: 62, phone: '', nid: '', pregnant: false, disabled: false, treatment: { dept: 'med', condition: 'ডায়াবেটিস' } },
          { id: 'p4', name: 'আবদুল হক', short: 'আ', rel: 'বাবা', age: 68, phone: '', nid: '', pregnant: false, disabled: false, treatment: { dept: 'ortho', condition: 'হাঁটুর ব্যথা' } },
          { id: 'p3', name: 'করিম', short: 'ক', rel: 'ছেলে', age: 8, phone: '', nid: '', pregnant: false, disabled: false }
        ],
        bookings: [
          up('b1', 'p1', 'med', TODAY, 580, 'confirmed', 'bkash', 4721),
          up('b2', 'p2', 'ortho', next2, 620, 'cash_due', 'cash', 4722),
          up('b3', 'p1', 'skin', next1, 540, 'closed', 'bkash', 4720),
          Object.assign(visit('b4', 'p1', 'h1', 'med', 5, 4698, 0, sent()), { token: 21 }),
          { id: 'b5', patient: 'p1', hospital: 'h1', dept: 'eye', date: openDay(-7), start: 620, status: 'cancelled', pay: 'bkash', ticket: 4650, note: '', token: null, reason: 'আমার পরিকল্পনা বদলেছে' },
          Object.assign(visit('b6', 'p1', 'h3', 'med', 18, 4410, 0, sent()), { date: shift(TODAY, -24) }),
          Object.assign(visit('b7', 'p4', 'h1', 'ortho', 3, 4705, 0, null), { tests: ['হাঁটুর এক্স রে', 'রক্ত পরীক্ষা (CBC)'] }),
          visit('b8', 'p4', 'h3', 'med', 26, 4302, 0, sent()),
          Object.assign(visit('b9', 'p2', 'h1', 'med', 8, 4655, 1, sent()), { tests: ['রক্তের সুগার', 'HbA1c'] }),
          visit('b10', 'p2', 'h3', 'eye', 31, 4120, 0, sent()),
          Object.assign(visit('b11', 'p3', 'h1', 'ped', 1, 4716, 0, null), { tests: ['রক্তের হিমোগ্লোবিন', 'প্রস্রাব পরীক্ষা'], care: 'tests' })
        ],
        notifications: [
          { id: 'n3', title: 'টাকা জমা বাকি', body: dfull(next2) + ', ১০:৫০ এর মধ্যে হাসপাতালে ১০ টাকা জমা দিন।', day: TODAY, read: false, icon: 'banknote', to: '#/appt/b2', kind: 'warning' },
          { id: 'n2', title: 'বিভাগ বন্ধ, নতুন সময় বাছুন', body: 'ত্বক বিভাগ ' + dfull(next1) + ' বন্ধ। নতুন সময় নিলে আবার ১০ টাকা লাগবে না।', day: TODAY, read: false, icon: 'calendar-x', to: '#/appt/b3', kind: 'warning' },
          { id: 'n1', title: 'অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে', body: 'মেডিসিন বিভাগ, রুম ২০৪, ' + dfull(TODAY) + ', আসার সময় ৯:৪০ থেকে ১০:২০।', day: prev1, read: false, icon: 'circle-check', to: '#/appt/b1', kind: 'info' },
          { id: 'n5', title: 'হাড় ও জোড়া বিভাগে সাক্ষাতের মতামত দিন', body: 'আপনার মতামত হাসপাতালের সেবা আরও ভালো করতে সাহায্য করে। প্রতিটা সেবার আলাদা মতামত দিন, নাম ছাড়াই পাঠাতে পারেন।', day: openDay(-3), time: 'সন্ধ্যা ৬:০০', read: false, icon: 'message-square', to: '#/feedback/b7', kind: 'info' },
          { id: 'n4', title: 'স্বাস্থ্য সচেতনতা', body: 'জ্বর তিন দিনের বেশি থাকলে ডাক্তার দেখান।', day: openDay(-3), read: true, icon: 'megaphone', to: '#/home', kind: 'awareness' }
        ],

        feedbackDue: { b7: { at: 1080, sent: true, popped: true } },
        draft: null,
        queue: { serving: 12, updated: 0, calledAt: 0, resolved: false },
        emergency: null,
        lastBookingId: null
      };
    }
  };
  DATA.setToday = function (s) { TODAY = s; DATA.TODAY = s; };
  if (LIVE) {

    HOSPITALS.forEach(function (h) { delete h.amb; delete h.blood; });
    DATA.awareness = DATA.awareness.filter(function (a) { return a.id === 'a1' || a.id === 'a4'; });
    DATA.records = {}; DATA.reports = []; DATA.LATER = {};
    DATA.seed = function () {
      return {
        v: 9, meds: [], vaccines: [], records: {}, session: { loggedIn: false, phone: '' }, owner: '', noticed: false, skew: 0,
        theme: 'light', textSize: 'normal', prefs: { awareness: true }, nowMin: 0, offline: false, demo: { pay: 'success', fast: false },
        hospital: 'h1', myHospital: null, activePatient: 'p1',
        nextTicket: 4723, nextEmergency: 12, nextNotif: 100, nextPatient: 5, nextBooking: 20,
        patients: [], bookings: [], notifications: [], feedbackDue: {}, draft: null,
        queue: { serving: 12, updated: 0, calledAt: 0, resolved: false }, emergency: null, lastBookingId: null
      };
    };

    DATA.visitRecord = function (withTests) {
      return { diagnosis: 'রোগের নাম ডাক্তার এখানে লিখবেন', next: openDay(8), advice: ['ডাক্তারের পরামর্শ এখানে লেখা থাকবে।'], tests: withTests ? ['রক্তের হিমোগ্লোবিন', 'আলট্রাসনোগ্রাম'] : [],
        meds: [rxm('ওষুধ ১', '১টি বড়ি', 'দিনে ২ বার, খাবারের পরে', '৭ দিন', { stock: 'ok' }), rxm('ওষুধ ২', '১টি ক্যাপসুল', 'সকালে খাবারের আগে', '১৪ দিন', { stock: 'out' })] };
    };
  }
  root.DATA = DATA;
})(window);
