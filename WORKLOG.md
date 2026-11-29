# WORKLOG — Runtuh! Collapse Lab

## 29 Nov 2026, build v1 (sesi builder, mulai sesudah 10:00 WIB)

- Baca BRIEF + RULES.txt + competition.yaml + starter/main.ts (referensi
  struktur saja). Game ditulis sendiri dari nol, tanpa library luar.
- Skills dipakai: hallmark + impeccable (token warna, satu aksi utama,
  hierarki UI), web-design + refactoring-ui (ranking konten, skala, grup),
  code_rendered_video_qa + video_defect_doctor (cek frame final, tiap
  defect dicatat di bawah).
- Mesin fisika verlet buatan sendiri (`physics.js`): partikel, constraint
  batang/tali, tumbukan lingkaran/kotak, gesekan, balok bisa patah.
- 4 screenshot asli dari headless Chrome, `?shot=1..4`, tiap adegan
  dimainkan fisika nyata ke momen yang ditangkap.
- `vendor/makefun-game.ts` = salinan kit, sha256 terverifikasi sama persis.
- `main.ts` dites 2x byte-identik (lihat laporan builder).

## Defect yang ditemukan & diperbaiki

1. Bounce bola di tanah salah arah (kecepatan tidak dibalik, bola menempel
   di tanah): penyebab — tanda minus di rumus restitusi verlet;
   diperbaiki di `physics.js`, diverifikasi ulang di screenshot.
2. Jembatan demo runtuh seketika: ujung balok bebas tanpa tumpuan di
   sudut tebing. Perbaiki: `jointAt()` menjepit joint yang mendarat di
   static (tebing/pedestal/tanah); tambah `collideSegments()` (batang
   jadi papan padat, gerobak bisa menggelinding di atas balok).
3. Jembatan melengkung seperti hammock: rantai balok + penyangga dangkal
   berubah bentuk. Perbaiki: `buildDemoBridge()` dibangun ulang jadi
   truss segitiga (deck + chord bawah + vertikal + diagonal, 17 balok).
4. Gerobak terlempar ke atas dan terbang keluar layar: dua penyebab —
   (a) roda tumpang tindih zona padat tepi bawah sasis (tabrakan melawan
   batang sasis, memompa energi); (b) bug kontak verlet — koreksi posisi
   menambah dorongan ke kecepatan tiap langkah sehingga benda diam
   mengumpulkan kecepatan ke bawah tanpa batas. Perbaiki: tulis ulang
   semua metode tumbukan dengan `resolveContact()` (pindah partikel
   keluar DAN buang kecepatan ke arah permukaan); geometri spawn gerobak
   diperbaiki (roda 26px di bawah lantai sasis).
5. Beban gerobak menembus tepi atas sasis lalu menyeret gerobak mundur:
   penyebab — normal kontak segmen tipis dipilih dari posisi geometris,
   jadi benda yang sudah melewati garis didorong makin dalam. Perbaiki:
   normal dipilih dari posisi LANGKAH SEBELUMNYA (sisi benda itu datang);
   beban diikat kaku ke sasis dengan 4 batang (tidak bisa tenggelam /
   berayun). Lalu roda berayun ke samping sasis seperti pendulum saat
   sasis melorot: perbaiki dengan triangulasi tiap roda ke dua sudut
   sasis. Terakhir gerobak berhenti di tengah jalan: gesekan 30% dari
   `collideStatics()` ikut mengenai partikel roda (bola ditangani di
   `collideBalls()` tanpa gesekan) — perbaiki: partikel bola dilewati di
   `collideStatics()` (`p.isBall`). Sesudah semua perbaikan, gerobak
   menggelinding stabil menyeberang jembatan (debug Node: x 208 → 565
   di langkah 137, roda y=542,0 terkunci, 0 constraint patah).
6. Shot 2: balok sudah jatuh ke tanah di 0,7 dtk — waktu dipendekkan ke
   0,4 dtk supaya balok masih di udara. Shot 4: bola perusak mengayun
   MELEWATI dinding (busur terlalu tinggi) lalu mendarat di atas dinding
   — anchor dipindah ke atas dinding (950), tali dipanjangkan (lepas dari
   x=450), waktu 1,6 dtk: bola menghantam sisi kiri dinding, peti
   terdorong masuk.
7. `video_defect_doctor` history: tidak ada baris baru yang ditambahkan
   ke tabel skill — semua defect di atas dicatat lengkap di WORKLOG ini
   (sumber kebenaran untuk build ini) beserta laporan builder ke parent.

## QA akhir (file final, 29 Nov 2026 ~11:56 WIB)

- `main.ts` 2x: dossier.json sha256
  `50ce23f9b6f38574d8607bcae06f6db2bcc78de625c7bfb4c592450290a8d968`
  di kedua run; `diff -r` tree identik; tiap run <2,5 dtk (<10 dtk).
- 0 JS error: semua 4 shot + mode normal dimuat di headless Chrome
  dengan `--enable-logging=stderr`, grep console/uncaught kosong.
- Screenshot (semua 1280x800 PNG, ditulis langsung oleh browser):
  - `1-collapse.png` 122131 byte, sha256
    `e07c44864b2372fc0a0afaf9a5e6bb27dd160769d36ef9fb74c3f3339a4b6ebb`
    — jembatan truss melengkung di bawah gerobak tengah menyeberang +
    bola perusak berayun, toolbar kelihatan.
  - `2-build.png` 107890 byte, sha256
    `2a3d02100e091c2920f4d1037bfdb880332ced6353d70f2fa9b56bc59bd93e6b`
    — menara 6,7 m berdiri + balok di udara + roda & beban 10t di tanah.
  - `3-tower.png` 105721 byte, sha256
    `7f12207562513f5ee7b85d8abe179c6e84c77dcd00f633080c031448eaa80e60`
    — menara runtuh sesudah gempa (3,4 m), peti berserakan + debu.
  - `4-wrecking.png` 118097 byte, sha256
    `b26ba1d657bb8becda253ddf613ed1a75668243a09316b41968ac4a603758e69`
    — bola perusak menghantam sisi kiri dinding target, peti terdorong.
- Catatan jujur: menara shot 2 agak miring (fisika jujur — menara
  buatan pemain yang goyah, bukan menara sempurna); label TARGET merah
  di shot 4 menumpuk di atas peti (label itu memang penanda target);
  jembatan shot 1 melengkung cukup dalam di bawah beban gerobak
  (realistis, lalu patah di ~4 dtk bila gerobak dibiarkan — shot diambil
  di 2,3 dtk saat jembatan masih utuh).
- Batas gate: game/ 74758 byte (<48 MiB), 12 entri (<993), index.html
  6445 byte (<1 MiB), 4 screenshot semua <256 KiB, tanpa symlink,
  tanpa library luar, tanpa request network.
