// --- AYARLAR VE VERİLER ---
const RENKLER = [
  { ad: "Kırmızı", kod: "#ef4444" },
  { ad: "Mavi", kod: "#3b82f6" },
  { ad: "Yeşil", kod: "#22c55e" },
  { ad: "Sarı", kod: "#eab308" },
  { ad: "Mor", kod: "#a855f7" },
  { ad: "Turuncu", kod: "#f97316" }
];

// Zorluğa göre kelime havuzları
let KELIME_HAVUZU = {
  kolay: [
    "araba", "yol", "hiz", "mavi", "kedi", "masa", "elma", "su", "ev", "kalem",
    "kitap", "kapı", "cam", "gün", "ay", "yıl", "deniz", "kum", "yaz", "kış",
    "park", "oyun", "renk", "ses", "ışık", "gece", "sabah", "ekmek", "çay", "tuz"
  ],
  orta: [
    "pencere", "şemsiye", "yağmur", "klavye", "öğrenci", "bilgisayar", "telefon",
    "okulda", "trafik", "otobüs", "istasyon", "yolculuk", "mutfak", "bahçe",
    "güneşli", "rüzgar", "bulutlu", "ekran", "fare", "kulaklık", "defter",
    "çanta", "saatler", "dakika", "saniye", "yarışma", "derece", "başarı"
  ],
  zor: [
    "senkronizasyon", "çözümleme", "algoritma", "mühendislik", "yapılandırma",
    "optimizasyon", "karşılaştırma", "sürdürülebilir", "geliştirici", "veritabanı",
    "bağımsızlık", "elektronik", "programlama", "uygulama", "haberleşme",
    "değerlendirme", "hızlandırma", "profesyonel", "sorumluluk", "teknoloji",
    "koordinasyon", "kütüphane", "güvenilirlik", "performans", "mikroişlemci"
  ]
};

const ZORLUK_AYARLARI = {
  kolay: { kelimeSayisi: 15, botHizMin: 30, botHizMax: 40 },
  orta:  { kelimeSayisi: 20, botHizMin: 30, botHizMax: 37 },
  zor:   { kelimeSayisi: 25, botHizMin: 18, botHizMax:25 }
};

// --- DURUM DEĞİŞKENLERİ ---
let seciliRenk = RENKLER[0].kod;
let seciliZorluk = "kolay";
let yarisKelimeleri = [];
let aktifKelimeIndex = 0;
let dogruKelimeSayisi = 0;
let hedefKelimeSayisi = 15;
let kelimeDurumlari = [];
let dogruTus = 0;
let toplamTus = 0;
let baslangicZamani = null;
let yarisAktif = false;
let botInterval = null;

let bot1Ilerleme = 0;
let bot2Ilerleme = 0;

// --- DOM ELEMANLARI ---
const startScreen = document.getElementById("start-screen");
const gameScreen = document.getElementById("game-screen");
const resultScreen = document.getElementById("result-screen");

const carPreview = document.getElementById("car-preview");
const colorPicker = document.getElementById("color-picker");
const diffBtns = document.querySelectorAll(".diff-btn");
const startBtn = document.getElementById("start-btn");

const playerCar = document.getElementById("player-car");
const bot1Car = document.getElementById("bot1-car");
const bot2Car = document.getElementById("bot2-car");

const countdownEl = document.getElementById("countdown");
const wordRow = document.getElementById("word-row");
const wordInput = document.getElementById("word-input");

const wpmDisplay = document.getElementById("wpm-display");
const accDisplay = document.getElementById("acc-display");
const progressDisplay = document.getElementById("progress-display");

const resultTitle = document.getElementById("result-title");
const finalWpm = document.getElementById("final-wpm");
const finalAcc = document.getElementById("final-acc");
const finalDiff = document.getElementById("final-diff");
const menuBtn = document.getElementById("menu-btn");

// --- ARABA SVG OLUŞTURUCU ---
function arabaSVG(renk) {
  return `
    <svg viewBox="0 0 100 44" width="72" height="32" xmlns="http://www.w3.org/2000/svg">
      <rect x="8" y="14" width="82" height="18" rx="6" fill="${renk}" />
      <path d="M26 14 L38 4 L66 4 L76 14 Z" fill="#cbd5e1" />
      <rect x="84" y="17" width="6" height="5" rx="2" fill="#fef08a" />
      <circle cx="26" cy="34" r="8" fill="#0f172a" stroke="#94a3b8" stroke-width="2" />
      <circle cx="74" cy="34" r="8" fill="#0f172a" stroke="#94a3b8" stroke-width="2" />
    </svg>
  `;
}

// --- MENÜ KURULUMU ---
function menuyuHazirla() {
  colorPicker.innerHTML = "";
  RENKLER.forEach((renk) => {
    const dot = document.createElement("button");
    dot.className = "color-dot" + (renk.kod === seciliRenk ? " selected" : "");
    dot.style.backgroundColor = renk.kod;
    dot.title = renk.ad;
    dot.addEventListener("click", () => {
      seciliRenk = renk.kod;
      document.querySelectorAll(".color-dot").forEach(d => d.classList.remove("selected"));
      dot.classList.add("selected");
      carPreview.innerHTML = arabaSVG(seciliRenk);
    });
    colorPicker.appendChild(dot);
  });

  carPreview.innerHTML = arabaSVG(seciliRenk);
}

diffBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    diffBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    seciliZorluk = btn.dataset.diff;
  });
});

function yeniKelimeEkle() {
  const havuz = KELIME_HAVUZU[seciliZorluk];
  const sonBes = yarisKelimeleri.slice(-5);
  const uygunKelimeler = havuz.filter(k => !sonBes.includes(k));
  const secimHavuzu = uygunKelimeler.length > 0 ? uygunKelimeler : havuz;

  const rastgeleKelime = secimHavuzu[Math.floor(Math.random() * secimHavuzu.length)];
  yarisKelimeleri.push(rastgeleKelime);
}

// --- YARIŞI BAŞLAT ---
function yarisiHazirla() {
  startScreen.classList.add("hidden");
  resultScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");

  // Renkleri dağıt (rakipler oyuncudan ve birbirinden farklı olsun)
  const digerRenkler = RENKLER.map(r => r.kod).filter(k => k !== seciliRenk);
  digerRenkler.sort(() => Math.random() - 0.5);

  playerCar.innerHTML = arabaSVG(seciliRenk);
  bot1Car.innerHTML = arabaSVG(digerRenkler[0]);
  bot2Car.innerHTML = arabaSVG(digerRenkler[1]);

  // Konumları sıfırla
  playerCar.style.left = "2%";
  bot1Car.style.left = "2%";
  bot2Car.style.left = "2%";

  // Sayaçları sıfırla
  aktifKelimeIndex = 0;
  dogruKelimeSayisi = 0;
  kelimeDurumlari = [];
  dogruTus = 0;
  toplamTus = 0;
  bot1Ilerleme = 0;
  bot2Ilerleme = 0;
  yarisAktif = false;

  // Kelimeleri oluştur
  const ayar = ZORLUK_AYARLARI[seciliZorluk];
  hedefKelimeSayisi = ayar.kelimeSayisi;
  yarisKelimeleri = [];

  for (let i = 0; i < hedefKelimeSayisi; i++) {
    yeniKelimeEkle();
  }

  kelimeleriCiz();
  istatistikGuncelle();

  wordInput.value = "";
  wordInput.disabled = true;
  geriSayimBaslat();
}

function geriSayimBaslat() {
  let sayac = 3;
  countdownEl.textContent = sayac;
  countdownEl.classList.remove("hidden");

  const timer = setInterval(() => {
    sayac--;
    if (sayac > 0) {
      countdownEl.textContent = sayac;
    } else if (sayac === 0) {
      countdownEl.textContent = "BAŞLA!";
    } else {
      clearInterval(timer);
      countdownEl.classList.add("hidden");
      yarisAktif = true;
      baslangicZamani = Date.now();
      wordInput.disabled = false;
      wordInput.focus();
      botlariBaslat();
    }
  }, 800);
}

// --- KELİMELERİ EKRANA YAZDIR ---
function kelimeleriCiz() {
  wordRow.innerHTML = "";
  const baslangic = Math.max(0, aktifKelimeIndex - 1);
  const bitis = Math.min(yarisKelimeleri.length, baslangic + 8);

  for (let i = baslangic; i < bitis; i++) {
    const span = document.createElement("span");
    span.textContent = yarisKelimeleri[i];
    span.className = "word";
    if (i < aktifKelimeIndex) span.classList.add(kelimeDurumlari[i] || "done");
    if (i === aktifKelimeIndex) span.classList.add("active");
    wordRow.appendChild(span);
  }
}

// --- YAZMA KONTROLÜ ---
wordInput.addEventListener("input", () => {
  if (!yarisAktif) return;

  const hedefKelime = yarisKelimeleri[aktifKelimeIndex];
  const girilen = wordInput.value;
  toplamTus++;

  const aktifSpan = wordRow.querySelector(".word.active");

  // Boşken yanlışlıkla Space'e basılırsa kelimeyi atlama
  if (girilen === " ") {
    wordInput.value = "";
    return;
  }

  // Anlık harf kontrolü
  if (hedefKelime.startsWith(girilen.trim())) {
    dogruTus++;
    wordInput.classList.remove("wrong");
    if (aktifSpan) aktifSpan.classList.remove("error");
  } else {
    wordInput.classList.add("wrong");
    if (aktifSpan) aktifSpan.classList.add("error");
  }

  const sonKelimeMi = dogruKelimeSayisi === hedefKelimeSayisi - 1;
  const spaceBasildi = girilen.endsWith(" ");
  const sonKelimeDogru = sonKelimeMi && girilen.trim() === hedefKelime;

  if (spaceBasildi || sonKelimeDogru) {
    if (girilen.trim() === hedefKelime) {
      // DOĞRU: Arabayı ilerlet
      dogruKelimeSayisi++;
      kelimeDurumlari[aktifKelimeIndex] = "done";
      const yuzde = (dogruKelimeSayisi / hedefKelimeSayisi) * 84 + 2;
      playerCar.style.left = `${yuzde}%`;
    } else {
      // YANLIŞ: Araba ilerlemez, sona 1 ekstra kelime eklenir
      kelimeDurumlari[aktifKelimeIndex] = "missed";
      yeniKelimeEkle();
    }

    aktifKelimeIndex++;
    wordInput.value = "";
    wordInput.classList.remove("wrong");

    kelimeleriCiz();
    istatistikGuncelle();

    if (dogruKelimeSayisi >= hedefKelimeSayisi) {
      yarisiBitir(true);
    }
  } else {
    istatistikGuncelle();
  }
});

// --- BOT HAREKETİ ---
function botlariBaslat() {
  const ayar = ZORLUK_AYARLARI[seciliZorluk];
  const bot1Hiz = (ayar.botHizMin + Math.random() * (ayar.botHizMax - ayar.botHizMin)) / 60;
  const bot2Hiz = (ayar.botHizMin + Math.random() * (ayar.botHizMax - ayar.botHizMin)) / 60;

  clearInterval(botInterval);
  botInterval = setInterval(() => {
    if (!yarisAktif) return;

    bot1Ilerleme += (bot1Hiz * 0.2) / ayar.kelimeSayisi;
    bot2Ilerleme += (bot2Hiz * 0.2) / ayar.kelimeSayisi;

    bot1Car.style.left = `${Math.min(bot1Ilerleme, 1) * 84 + 2}%`;
    bot2Car.style.left = `${Math.min(bot2Ilerleme, 1) * 84 + 2}%`;

    if (bot1Ilerleme >= 1 || bot2Ilerleme >= 1) {
      yarisiBitir(false);
    }
  }, 200);
}

// --- İSTATİSTİK VE BİTİŞ ---
function istatistikGuncelle() {
  const gecenDakika = baslangicZamani ? (Date.now() - baslangicZamani) / 60000 : 0;
  const wpm = gecenDakika > 0 ? Math.round(dogruKelimeSayisi / gecenDakika) : 0;
  const dogruluk = toplamTus > 0 ? Math.round((dogruTus / toplamTus) * 100) : 100;

  wpmDisplay.textContent = wpm;
  accDisplay.textContent = `${dogruluk}%`;
  progressDisplay.textContent = `${dogruKelimeSayisi} / ${hedefKelimeSayisi}`;
}

function yarisiBitir(kazandiMi) {
  if (!yarisAktif) return;
  yarisAktif = false;
  clearInterval(botInterval);
  wordInput.disabled = true;

  resultTitle.textContent = kazandiMi ? "🏆 Kazandınız!" : "❌ Kaybettiniz!";
  finalWpm.textContent = wpmDisplay.textContent;
  finalAcc.textContent = accDisplay.textContent;
  finalDiff.textContent = seciliZorluk.toUpperCase();

  setTimeout(() => {
    gameScreen.classList.add("hidden");
    resultScreen.classList.remove("hidden");
  }, 400);
}

// --- OLAY DİNLEYİCİLER ---
startBtn.addEventListener("click", yarisiHazirla);

menuBtn.addEventListener("click", () => {
  resultScreen.classList.add("hidden");
  startScreen.classList.remove("hidden");
});

// İlk açılışta menüyü hazırla
menuyuHazirla();