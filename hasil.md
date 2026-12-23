# Laporan Mingguan (`hasil.md`)

**Periode:** Minggu ini (14–18 Desember 2026)  
**Proyek:** Toco / tocoffee Marketplace (`backend-marketplace` & `frontend-marketplace`)

---

## 1. Achievement Minggu Ini (Per Hari)

### Senin, 14 Desember 2026

- **Frontend (`frontend-marketplace`):**
  - **Sam (`Samudra-repo`):** Inisialisasi repositori (`Initial commit` — `059fad1`).
  - **Fadhli (`fdliiialffajri`):** Membangun fondasi awal frontend `tocoffee` dengan React + Vite (`test fitur baru tocoffee` — `d9f7f1e`): katalog menu (`menuData.js`), mode Take Away & WFC, keranjang & order tracking (`App.jsx`), `FlashSaleSection.jsx`, dan `AnalyticsPanel.jsx`; serta menyelesaikan merge remote `main` dan konflik `README.md` (`5673913`).
  - **Fachri (`Fachri Alfarizky`):** Mengembangkan UI/UX dan integrasi API backend (`Update UI/UX design and font teks` — `d4f59ab`): menambahkan `src/api/client.js`, komponen `SellerStudioModal.jsx`, `LiveVideoSection.jsx`, `ProductFlashSaleManager.jsx`, `AiConsultationSection.jsx`, serta pembaruan styling & font (`App.css`, `index.css`).
- **Backend (`backend-marketplace`):**
  - **Sam:** Membuat dan menyediakan **API Key Gemini** (`GEMINI_API_KEY`) untuk integrasi live AI pada backend.
  - **Fachri (`Yuuhao /` & `Fachri Alfarizky`):** Inisialisasi repositori (`532fe41`), membangun arsitektur `Backend API` (`9c4388c`: Express + TypeScript + Prisma + Zod + OpenAPI + Vitest untuk modul Catalog, Live/Video, Flash Sale, dan AI Seller), serta pembaruan `Update AI consultation, Supabase config, and fixes` (`321b377`: konfigurasi Supabase `prisma.config.ts`, route `chat.ts`, perbaikan `ai.service.ts` & `tests/api.test.ts`).

### Selasa, 15 Desember 2026

- **Backend (`backend-marketplace`):**
  - Menambahkan 3 seller kompetitor (`Kopi Kenangan Senja - BSD`, `Roastery Serpong - Cisauk`, `Bakery & Brew Hub`) beserta 9 produk pembanding di `prisma/seed.ts` dan menjalankan `npm run db:seed`.
  - Membuat endpoint `POST /api/ai/consult` (`src/modules/ai-seller/ai.routes.ts` & `generateSellerConsult` di `src/modules/ai-seller/ai.service.ts`) agar AI dapat membaca seluruh katalog marketplace (produk toko sendiri & semua kompetitor), membandingkan harga/stok, serta mengembalikan kartu kompetitor (`cards`) dan saran pertanyaan lanjutan (`followUpSuggestions`).
  - Memverifikasi `npx tsc --noEmit` lolos tanpa error dan pengujian `POST /api/ai/consult` mengembalikan status `201` dengan `provider: "GEMINI"`.
- **Frontend (`frontend-marketplace`):**
  - Memperbaiki penanganan `DELETE /api/ai/logs/:id` (`404` & klik ganda) di `src/api/client.js`, `src/components/AiConsultationSection.jsx`, dan `src/components/SellerStudioModal.jsx`.
  - Mengubah tampilan aplikasi dari single-page scroll menjadi **multi-page** berbasis hash (`#/home`, `#/products`, `#/live-video`, `#/ai`) di `src/App.jsx`.
  - Menggabungkan menu **Live Streaming** dan **Upload Video** menjadi satu menu (`📹 Live & Upload Video`) dengan integrasi **Camera API** (`getUserMedia`, `MediaRecorder`, ganti kamera depan/belakang, dan `<input type="file" capture>`) di `src/components/LiveVideoSection.jsx`.
  - Mengubah **Konsultasi AI Seller** menjadi **1 chat box terpadu** tanpa navbar mode, dilengkapi pilihan saran pertanyaan di dalam chat dan kartu perbandingan produk kompetitor.
  - Memverifikasi `npm run build` (`vite build`) berhasil tanpa error.

### Rabu, 16 Desember 2026

- **Backend (`backend-marketplace`):**
  - **Fachri (`Fachri Alfarizky`):** Menambahkan fitur upload video Shorts & integrasi Supabase Storage (`Fitur short dan keranjang kuning` — `6f3bf56`): endpoint `POST /api/short-videos/upload` (`multer` + `src/lib/storage.ts`) ke bucket `short-videos` dengan fallback lokal `/uploads/short-videos/`.
  - **Sam (`Samudra-repo`):** Memperbaiki AI Konsultan (`POST /api/ai/consult`) dengan deteksi `includeComparison` sehingga perbandingan harga dan kartu kompetitor hanya muncul apabila diminta oleh seller (`npx tsc --noEmit` lolos; pengujian `NO_COMP` menghasilkan `cards: 0` dan `WITH_COMP` menghasilkan `cards: 5`).
- **Frontend (`frontend-marketplace`):**
  - **Fachri (`Fachri Alfarizky`):** Menambahkan fitur upload file video permanen (`uploadShortVideoFile`) dan tampilan **Keranjang Kuning ala TikTok** pada feed video (`Fitur short dan keranjang kuning` — `1ea501e` di `LiveVideoSection.jsx`).
  - **Sam (`Samudra-repo`):**
    - Menghapus menu `🤖 Konsultasi AI` dari navbar & drawer, serta menjadikan logo **AI** di header kanan sebagai toggle untuk membuka/menutup widget chat box berukuran kecil (`toco-ai-popover`) di pojok kanan bawah.
    - Menambahkan navigasi & halaman khusus **Short** (`#/short`, `src/components/ShortPage.jsx`) lengkap dengan 3 video dummy Short dalam mode **slide vertikal ke bawah** (`scroll-snap-type: y mandatory`, tombol slide `▲`/`▼`, like, `+ Beli`), serta memasukkan **Daftar Live Streaming** dengan tombol khusus **`🔴 Lihat Daftar Live`**.
    - Melakukan polish UI/UX profesional (`/impeccable`): mengganti tipografi ke **Outfit** & **DM Sans** (`tabular-nums`), merapikan navbar 2-tingkat (pengelompokan **Buyer** & **Seller** dengan ikon SVG), menghapus menu garis 3 (hamburger/drawer) dan section yang tidak perlu di halaman Belanja (`ProductFlashSaleManager`, `LiveVideoSection`, `AiConsultationSection`, `AnalyticsPanel` duplikat), serta menerapkan tema **gradient kuning profesional** dan efek **hover interaktif** pada hero, tombol, kartu produk, dan navigasi.
    - Memperbarui `PRODUCT.md` dan seluruh permukaan UI/UX dengan atmosphere **Yellow Paper Menagerie** — latar washi-paper kuning lembut (`#fcf9ec`) bertekstur halus, tipografi editorial **Newsreader** + **DM Sans**, kartu kertas berlapis dengan bayangan lipatan (`#e7d58b` / `#f3e8c0`), banner Flash Sale bergaya tiket kertas putus-putus, serta aksen saffron/kuning (`#fde047` -> `#eab308`) dan tinta arang (`#1f1d18`).
    - Memverifikasi `npm run build` (`vite build`) dan `npx impeccable@4.13.16 detect --json` lolos dengan 0 temuan.

### Kamis, 17 Desember 2026

- **Backend (`backend-marketplace`) — Fachri (`Fachri Alfarizky`):**
  - Menambahkan tabel terpisah `Admin` dan `User`, model `Feedback` (`NEW | REVIEWED | RESOLVED`), serta auth token (`scrypt` + HMAC Bearer) di `prisma/schema.prisma`, `src/lib/auth.ts`, `src/modules/auth/auth.routes.ts`, dan `src/modules/feedback/feedback.routes.ts`.
  - Mendaftarkan 3 akun Admin (`fachriadmin@toco.id`, `fadhliadmin@toco.id`, `samudraadmin@toco.id`) ke Supabase via `prisma/create-admin.ts`.
  - Menambahkan fitur **Follow Toko** (`SellerFollow`, `GET/POST/DELETE /api/sellers/:id/follow*` di `catalog.routes.ts`) serta **Live Room Interaktif** (`LiveComment`, `like`, `comments`, dan pin produk di `liveVideo.routes.ts`).
  - Menyiapkan deployment serverless Vercel (`api/index.ts`, `vercel.json` — `ddeca2f`) dan memperbaiki matching `CORS_ORIGIN` (`src/app.ts` — `d045c29`) untuk domain `*.vercel.app`.
  - Memverifikasi `npm.cmd run build` (`tsc`), `npm.cmd test` (`vitest run`) lulus **6/6 test passed**, serta endpoint live `https://backend-marketplace-theta.vercel.app` (`GET` `200`, `OPTIONS` `204` dengan header `Access-Control-Allow-Origin`).
- **Frontend (`frontend-marketplace`) — Fachri (`Fachri Alfarizky`):**
  - Menambahkan session khusus **Saran & Feedback** (`#/feedback`, `FeedbackSection.jsx`) lengkap dengan Login Khusus Admin (Email + Password), badge status (_Baru Masuk_, _Sedang Ditinjau_, _Selesai_), pelacak _Status Saran Saya_, dan perbaikan merge header `Content-Type` di `src/api/client.js`.
  - Menambahkan **TikTok-style Live Selling Room** (`TikTokLiveRoomModal.jsx`) serta tombol **+ Follow / ✓ Mengikuti** toko di ruang live dan `ShortPage.jsx`.
  - Menambahkan `vercel.json` untuk SPA routing (`76a16d7`), mengonfigurasi `VITE_API_URL` di Vercel, dan menayangkan aplikasi di `https://frontend-marketplace-lac.vercel.app`.
  - Memverifikasi `npm.cmd run build` (`vite build`) berhasil (`28 modules transformed`, `1.70s`).
- **Frontend (`frontend-marketplace`):**
  - **Fadhli (`fdliiialffajri`):**
    - Membuat halaman gerbang autentikasi **Login & Register** (`src/components/AuthPage.jsx`) yang langsung tampil saat user belum login, lengkap dengan penyimpanan sesi di `localStorage` (`src/App.jsx`, `src/App.css`).
    - **Halaman Login:** Menyediakan input email & password (dengan toggle lihat/sembunyikan), opsi **Masuk dengan Google**, serta pengalihan otomatis ke **Halaman Register** apabila email belum pernah terdaftar/login.
    - **Halaman Register:** Menyediakan input **Username**, **Alamat E-mail**, **Password**, dan **Confirm Password** lengkap dengan validasi form, tombol **Register**, serta opsi **Daftar dengan Google**.
    - Menghapus daftar akun bawaan pada dialog **Masuk / Daftar dengan Akun Google** agar tidak ada akun pribadi yang terlihat atau digunakan orang lain, serta menambahkan badge user & dialog **konfirmasi logout** (_"Apakah Anda yakin ingin logout?"_) pada tombol **Keluar** di header beranda.

### Kamis, 17 Desember 2026 (Update)

- **Frontend (`frontend-marketplace`):**
  - Menambahkan alur pembuatan toko per akun. Pengguna yang belum memiliki toko diminta membuat toko sebelum dapat masuk ke fitur pengelolaan produk, video, dan sesi live. ID toko aktif digunakan oleh fitur seller dan konsultasi AI.
  - Menampilkan daftar sesi live lintas toko, memberi label toko sendiri atau kompetitor, dan membatasi kontrol mulai/akhiri, edit, serta hapus sesi ke pemilik toko.
  - Mengunci nama pengirim komentar ke username akun yang sedang masuk.
  - Menghubungkan ruang live penonton ke host menggunakan WebRTC. Penonton mengirim offer dan host mengembalikan answer serta ICE candidate melalui API signaling.
  - Menambahkan konfigurasi `VITE_WEBRTC_ICE_SERVERS` untuk STUN/TURN dan menjelaskan alur serta kebutuhan deployment di `README.md`.
  - Memverifikasi `npm.cmd run build` (`vite build`) berhasil.
- **Backend (`backend-marketplace`):**
  - Menambahkan `POST` dan `GET /api/live-sessions/:id/stream/signals` sebagai relay signaling WebRTC. Endpoint memeriksa sesi masih berstatus `LIVE`; pengiriman dan polling sinyal host dilindungi `streamKey`.
  - Menyimpan antrean signaling sementara di memori server dengan batas jumlah pesan dan masa simpan, tanpa meneruskan media video melalui API.
  - Memverifikasi `npm.cmd run build` (`tsc`) berhasil.

### Jumat, 18 Desember 2026
- **Backend (`backend-marketplace`) — Fachri (`Fachri Alfarizky`):**
  - Memindahkan penyimpanan signaling WebRTC (`offer`, `answer`, `candidate`, `leave`) dari `Map` memori ke tabel `LiveSignal` di Supabase (`prisma/schema.prisma`, `liveVideo.routes.ts`) agar stabil di lingkungan serverless Vercel, serta memperbaiki urutan `GET /api/live-sessions/:id/comments` agar mengambil 50 komentar terbaru.
  - Memverifikasi `npx.cmd prisma db push`, `npm.cmd run build` (`tsc`), dan `npm.cmd test` (`vitest run`) lulus **6/6 test passed**.
- **Frontend (`frontend-marketplace`) — Fachri (`Fachri Alfarizky`):**
  - Menambahkan polling realtime (2 detik) di `TikTokLiveRoomModal.jsx` (komentar, like, pengikut, produk di-pin), memperbaiki autoplay kamera host untuk penonton (`muted` awal + `play()` + tombol toggle suara), dan menstabilkan `RTCPeerConnection` host di `LiveVideoSection.jsx`.
  - Mengubah katalog beranda `App.jsx` menjadi dinamis dari `/api/products` dan menambahkan auto-sync saat pindah halaman, kembali ke tab (`focus`/`visibilitychange`), serta polling berkala (8 detik) tanpa perlu refresh manual.
  - Memverifikasi `npm.cmd run build` (`vite build`) berhasil (`28 modules transformed`, `480ms`).

- **Frontend (`frontend-marketplace`) — Fadhli (`fdliiialffajri`):**
  - Menyederhanakan halaman Login & Register (`src/components/AuthPage.jsx`) dengan menghapus opsi **Masuk dengan Google** dan **Daftar dengan Google** beserta ikon `GoogleIcon`, divider, state & modal dialog Google, handler terkait, serta memperbarui teks deskripsi agar autentikasi berfokus pada **Email & Password**.
  - Memverifikasi struktur JSX, state, dan alur form Login/Register di `src/components/AuthPage.jsx` bersih tanpa error sintaks maupun referensi tak terpakai.

### Senin, 21 Desember 2026

- **Frontend (`frontend-marketplace`) — Fadhli (`fdliiialffajri`):**
  - **Integrasi Katalog Google Sheets:** Menampilkan seluruh **8 kategori** dan **32 produk** dari spreadsheet (nama produk, harga, jumlah terjual) di beranda buyer (`src/data/menuData.js`, `src/App.jsx`, `src/App.css`), digabungkan dengan produk backend `/api/products`, dilengkapi dropdown **Kategori Pilihan**, filter pengurutan (*Terlaris*, *Harga Termurah*, *Harga Termahal*), dan penanganan aman harga `Tidak tertera`.
  - **Pembaruan Alur Checkout & Pembayaran QRIS:** Menyederhanakan judul **Checkout**, mengganti tampilan total ke kotak **Total Harga Barang**, menutup modal otomatis saat keranjang kosong, menambahkan halaman **Pembayaran QRIS** dengan QR Code & alert **`Pembayaran berhasil`**, serta tombol **`Selesai`** di halaman Status Pesanan.
  - **Halaman Jendela Baru Seller Studio & Penataan Tata Letak:** Membuat `src/components/SellerStudioPage.jsx` (terbuka di jendela/tab baru dari tombol `Seller Studio`) lengkap dengan dialog **Ubah Nama Toko** + textarea alamat, membuat `src/components/SellerFeedbackSection.jsx` di navigasi Seller untuk menampilkan masukan buyer secara otomatis antar tab (`FeedbackSection.jsx`), menambahkan drawer kiri garis 3 (**Menu Akun**), memindahkan **Saran & Feedback** ke navigasi utama dan **Tanya AI / Tocomin** ke kanan bawah search, menyelaraskan lebar navbar antar tab, serta merapikan jarak antar kolom dan kartu.
  - **Resolusi Merge Conflict & Parse Error:** Membersihkan sisa marker konflik di `src/App.jsx` (header Seller Studio & modal Checkout) serta memperbaiki `createMyStore` yang belum tertutup (`Final brace depth: 0`).
  - **Dark Mode Menyeluruh:** Menambahkan fitur **Dark / Light Mode** (`localStorage` + sinkronisasi antar tab) yang tersedia di seluruh layar (`AuthPage.jsx`, Buyer, Seller Studio, QR Payment, Status Pesanan, Persiapan Toko, dan drawer akun) dengan palet gelap yang disesuaikan dengan tema warna tiap halaman di `src/App.css`.

---

## 2. Task Management Tim Minggu Ini (Pembagian Tugas per Orang)

| Hari | PIC / Anggota Tim | Area | Tugas | Status |
| :----------------- | :----------------------- | :---------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- | :----- |
| Senin, 14 Des 2026 | **Sam** (`Samudra-repo`) | Inisialisasi Repo & AI Config | `Initial commit` repositori `frontend-marketplace` (`059fad1`) serta membuat **API Key Gemini** (`GEMINI_API_KEY`) untuk backend AI | Done |
| Kamis, 17 Des 2026 | **Fachri** (`Fachri Alfarizky`) | Backend & Frontend | Membuat session khusus Saran & Feedback (tabel `Admin` & `User` terpisah, login Admin, status _Sedang Ditinjau_ / _Selesai_, fix header `Content-Type`), fitur **TikTok-style Live Selling Room** (`TikTokLiveRoomModal.jsx`) & **Follow Toko**, serta deployment ke Vercel (`backend-marketplace-theta.vercel.app` & `frontend-marketplace-lac.vercel.app`) + fix CORS | Done |
| Kamis, 17 Des 2026 | Tim Backend & Frontend | Live Streaming & Seller Account | Toko per akun, daftar live kompetitor, komentar dengan username, signaling WebRTC host-penonton, dan konfigurasi ICE/TURN | Done |
| Kamis, 17 Des 2026 | **Fadhli** (`fdliiialffajri`) | Frontend (`frontend-marketplace`) | Membuat halaman Login & Register (`AuthPage.jsx`) dengan validasi, redirect otomatis ke Register jika belum terdaftar, opsi Masuk/Daftar dengan Google (tanpa daftar akun bawaan demi privasi), integrasi sesi di `App.jsx` & `App.css`, serta dialog konfirmasi logout di beranda | Done |
| Senin, 14 Des 2026 | **Fadhli** (`fdliiialffajri`) | Frontend (`frontend-marketplace`) | Setup React + Vite, buat UI awal `tocoffee` (katalog, cart, `FlashSaleSection`, `AnalyticsPanel`) (`d9f7f1e`), dan resolve merge conflict `README.md` (`5673913`) | Done |
| Senin, 14 Des 2026 | **Fachri** (`Yuuhao /` & `Fachri Alfarizky`) | Backend & Frontend | Backend: `Initial commit` (`532fe41`), bangun `Backend API` Express + Prisma + OpenAPI (`9c4388c`), dan `Update AI consultation, Supabase config, and fixes` (`321b377`). Frontend: integrasi `api/client.js`, tambah komponen Seller Studio, Live/Video, Product/Flash Sale, AI Consultation, update UI/UX & font (`d4f59ab`) | Done |
| Selasa, 15 Des 2026 | **Sam** | Ketua / Task Manager, Backend & Frontend | Mengerjakan seluruh task hari Selasa: review & koreksi kesesuaian sistem, fix hapus log AI (`404`/double-click), ubah UI menjadi multi-page, gabungkan menu Live & Video dengan Camera API, redesign AI Consultant menjadi 1 chat box dengan kartu kompetitor, seed 3 seller & 9 produk kompetitor, serta endpoint `POST /api/ai/consult` full-katalog | Done |
| Rabu, 16 Des 2026 | **Fachri** (`Fachri Alfarizky`) | Backend & Frontend | `Fitur short dan keranjang kuning` (`6f3bf56` backend & `1ea501e` frontend): endpoint `POST /api/short-videos/upload` + Supabase Storage (fallback lokal `/uploads/short-videos/`), upload file video permanen (`uploadShortVideoFile`), player vertikal 9:16, dan **Keranjang Kuning ala TikTok** | Done |
| Rabu, 16 Des 2026 | **Sam** (`Samudra-repo`) | Backend & Frontend | Filter perbandingan AI (`includeComparison`) agar hanya muncul saat diminta, hapus AI dari navbar & ubah chat box jadi popover kecil via logo AI, buat navigasi & halaman khusus Short (slide vertikal + video dummy + daftar live + tombol Lihat Daftar Live) & Flash Sale (`#/flash-sale`), serta rombak seluruh style marketplace menjadi tema kuning penuh (`#fffdf4` + gradient `#ffd400 -> #f59e0b` + hover interaktif) | Done |
| Kamis, 17 Des 2026 | **Fachri** (`Fachri Alfarizky`) | Backend & Frontend | Membuat session khusus Saran & Feedback (tabel `Admin` & `User` terpisah, login Admin, status _Sedang Ditinjau_ / _Selesai_, fix header `Content-Type`), serta fitur **TikTok-style Live Selling Room** (`TikTokLiveRoomModal.jsx`) & **Follow Toko** | Done |
| Kamis, 17 Des 2026 | Tim Backend & Frontend | Live Streaming & Seller Account | Toko per akun, daftar live kompetitor, komentar dengan username, signaling WebRTC host-penonton, dan konfigurasi ICE/TURN | Done |
| Kamis, 17 Des 2026 | **Fadhli** (`fdliiialffajri`) | Frontend (`frontend-marketplace`) | Membuat halaman Login & Register (`AuthPage.jsx`) dengan validasi, redirect otomatis ke Register jika belum terdaftar, opsi Masuk/Daftar dengan Google (tanpa daftar akun bawaan demi privasi), integrasi sesi di `App.jsx` & `App.css`, serta dialog konfirmasi logout di beranda | Done |
| Jumat, 18 Des 2026 | **Fachri** (`Fachri Alfarizky`) | Backend & Frontend | Memindahkan signaling WebRTC ke tabel `LiveSignal` Supabase, polling realtime komentar/like live, fix kamera penonton hitam (autoplay muted + stabilisasi host WebRTC), serta auto-sync katalog dinamis `/api/products` & antar-halaman tanpa refresh manual | Done |
| Jumat, 18 Des 2026 | **Fadhli** (`fdliiialffajri`) | Frontend (`frontend-marketplace`) | Menghapus opsi **Masuk dengan Google** dan **Daftar dengan Google** beserta ikon, modal, dan handler terkait pada halaman Login & Register di `src/components/AuthPage.jsx` agar autentikasi berfokus pada Email & Password | Done |
| Senin, 21 Des 2026 | **Fadhli** (`fdliiialffajri`) | Frontend (`frontend-marketplace`) | Integrasi 8 kategori & 32 produk Google Sheets (`menuData.js`), dropdown kategori, alur Checkout + halaman Pembayaran QRIS + tombol Selesai, jendela baru Seller Studio (`SellerStudioPage.jsx`) dengan edit nama & alamat toko, tab Saran & Feedback buyer di Seller (`SellerFeedbackSection.jsx`), drawer Menu Akun & polish tata letak, fix merge conflict/parse error `App.jsx`, serta fitur **Dark Mode** menyeluruh sesuai tema tiap halaman | Done |

---

## 3. Blockers Minggu Ini & Cara Solving-nya

### Senin, 14 Desember 2026

1. **Blocker:** Konflik merge pada `README.md` saat sinkronisasi dengan branch remote `main` (`frontend-marketplace`).
   - **Solusi:** Diselesaikan oleh Fadhli (`fdliiialffajri`) melalui commit `Merge remote main and resolve README conflict` (`5673913`) sebelum integrasi fitur lanjutan oleh Fachri.

### Selasa, 15 Desember 2026

1. **Blocker:** `DELETE /api/ai/logs/:id` mengembalikan `404 (Not Found)` di frontend.
   - **Penyebab:** ID log sudah terhapus di database, namun UI tidak menonaktifkan tombol saat request berjalan (rawan klik ganda) dan tidak menyinkronkan ulang daftar saat menerima status `404`.
   - **Solusi:** Menambahkan `err.status = res.status` di `src/api/client.js`, menambahkan state `deletingLogId` / `deletingAiLogId` untuk mencegah klik ganda, dan memanggil ulang fetch log saat status `404` agar daftar UI sinkron dengan database.
2. **Blocker:** Server dev lokal (`localhost:3000`) sempat mengembalikan `500` ketika endpoint baru belum termuat / koneksi database remote terputus.
   - **Solusi:** Memverifikasi typecheck (`npx tsc --noEmit`) serta menguji endpoint `POST /api/ai/consult` langsung via `tsx` + `supertest` (hasil `201`), dan memastikan server `npm run dev` di-restart saat ada perubahan route baru.
3. **Blocker:** Sebagian test CRUD pada `npm test` (`vitest run`) terkena timeout default `5000ms`.
   - **Penyebab:** Latensi koneksi ke database remote PostgreSQL saat menjalankan beberapa query berurutan dalam satu test case.
   - **Solusi:** Mengisolasi verifikasi endpoint AI secara terpisah dan mencatat perlunya penyesuaian timeout test (`>5000ms`) atau penggunaan database lokal untuk test suite CRUD.

### Rabu, 16 Desember 2026

1. **Blocker:** AI Consultant selalu memunculkan kartu dan teks perbandingan kompetitor meskipun seller hanya bertanya tentang produknya sendiri, dan menu AI memakan ruang di navbar.
   - **Solusi:** Menambahkan deteksi intent `includeComparison` pada backend `ai.routes.ts` & `ai.service.ts` agar kartu kompetitor hanya dikirim saat diminta, serta memindahkan AI chat ke popover kecil yang dibuka lewat tombol logo **AI** di header.
2. **Blocker:** Hasil rekaman `MediaRecorder` sebelumnya hanya menghasilkan `blob:` URL sementara yang tidak permanen setelah reload.
   - **Solusi:** Menambahkan endpoint `POST /api/short-videos/upload` (`multer` + Supabase Storage dengan fallback lokal `/uploads/short-videos/`) dan mengonversi `Blob` menjadi `File` di frontend sebelum diunggah.

### Kamis, 17 Desember 2026

1. **Blocker:** Saat Admin mengklik tombol _Sedang Ditinjau_ atau _Selesai_ pada feedback, backend mengembalikan error `Validation failed`.
   - **Penyebab:** Di `src/api/client.js`, spread `...options` menimpa properti `headers` bawaan sehingga `"Content-Type": "application/json"` hilang ketika header `Authorization` dikirim.
   - **Solusi:** Memisahkan `headers` dari `options` lalu menggabungkannya dengan `"Content-Type": "application/json"` di `request()`.
2. **Blocker:** Setelah deploy ke Vercel (`frontend-marketplace-lac.vercel.app`), muncul error `Failed to fetch` saat memanggil API backend dan peringatan `Sensitive` pada `VITE_API_URL`.
   - **Penyebab:** `VITE_API_URL` ditandai sebagai `Sensitive` (padahal prefix `VITE_` bersifat publik untuk browser) dan backend (`backend-marketplace-theta.vercel.app`) mengembalikan `Access-Control-Allow-Origin: null` karena pencocokan `CORS_ORIGIN` sensitif terhadap tanda kutip/trailing slash.
   - **Solusi:** Mengubah `VITE_API_URL` ke tipe `Config` di Vercel dan memperbarui `src/app.ts` (`d045c29`) untuk membersihkan tanda kutip/trailing slash serta mengizinkan domain `*.vercel.app`.

### Kamis, 17 Desember 2026 (Update)

1. **Blocker:** Kamera host pada browser tidak otomatis tersedia di browser penonton hanya dengan mengubah status sesi menjadi `LIVE`.
   - **Penyebab:** Camera API hanya memberikan `MediaStream` kepada browser host; aplikasi sebelumnya belum memiliki signaling untuk membangun koneksi antar-browser.
   - **Solusi:** Menambahkan endpoint signaling REST dan koneksi WebRTC peer-to-peer. Backend meneruskan offer, answer, serta ICE candidate, sementara media dikirim langsung dari host ke penonton.
2. **Batasan deployment:** Sinyal WebRTC saat ini disimpan di memori proses backend, sehingga instance API harus sama untuk host dan penonton. Koneksi antarjaringan juga dapat memerlukan layanan TURN.
   - **Tindak lanjut konfigurasi:** Atur `VITE_WEBRTC_ICE_SERVERS` dengan server STUN/TURN; gunakan penyimpanan signaling bersama (misalnya Redis/pub-sub) bila backend dijalankan lebih dari satu instance.
3. **Blocker:** Pada dialog **Masuk dengan Akun Google**, sempat terdapat daftar akun bawaan/demo yang menampilkan identitas akun sehingga berisiko terlihat dan digunakan oleh orang lain.
   - **Solusi:** Menghapus seluruh daftar akun bawaan (`DEMO_GOOGLE_ACCOUNTS`) dari `src/components/AuthPage.jsx`, menggantinya dengan form input kosong khusus akun milik pengguna aktif, serta mereset input otomatis setelah login berhasil.

### Jumat, 18 Desember 2026

1. **Blocker:** Kamera host tampil hitam di browser penonton, komentar/like live tidak realtime, dan produk baru Seller belum otomatis muncul di Beranda tanpa refresh manual.
   - **Penyebab:** Signaling WebRTC masih di memori proses (`Map` yang hilang di serverless Vercel), autoplay `<video>` penonton tidak `muted` sehingga diblokir browser, dependency `useEffect` host memutus koneksi saat `liveSessions` di-refresh, serta katalog beranda masih memakai array statis `MENU_ITEMS`.
   - **Solusi:** Memindahkan `LiveSignal` ke Supabase, menambahkan polling realtime di `TikTokLiveRoomModal.jsx` + autoplay `muted` dengan tombol suara, menstabilkan dependency WebRTC host di `LiveVideoSection.jsx`, serta menambahkan auto-sync dan katalog dinamis `/api/products` di `App.jsx`.

### Senin, 21 Desember 2026

1. **Blocker:** Sisa merge conflict (`>>>>>>> 0cb845c`) dan error parse Vite `[PARSE_ERROR] Expected } but found EOF` pada `src/App.jsx` setelah proses `git pull`/merge.
   - **Penyebab:** Blok duplikat pada header Seller Studio, modal Checkout, serta fungsi `createMyStore` yang terpotong tanpa kurung penutup `}`.
   - **Solusi:** Menghapus seluruh marker konflik dan blok duplikat pada `src/App.jsx`, menyatukan dukungan parameter `createMyStore` (string nama toko maupun event form), serta memverifikasi keseimbangan kurung kurawal (`Final brace depth: 0`).
2. **Blocker:** Lebar navbar Seller Studio sempat menyempit pada tab *Toko Saya* dan *Saran & Feedback* dibanding tab *Produk & Flash Sale*.
   - **Solusi:** Menetapkan `width: 100%` pada `.app-shell`, `.top-bar-inner`, dan `.page-container` (`max-width: 1120px`) di `src/App.css` sehingga lebar navbar konsisten di seluruh tab.

---

## 4. Key Takeaways yang Bisa Dipelajari Minggu Ini

### Senin, 14 Desember 2026

- **Kolaborasi Git Multi-Author:** Melakukan pull/merge dari remote `main` dan menyelesaikan konflik sedini mungkin menjaga branch tetap bersih sebelum fitur API dan UI/UX lanjutan ditambahkan.
- **Pemisahan Layer API Client:** Memusatkan request HTTP pada `src/api/client.js` mempermudah integrasi komponen-komponen baru (`FlashSale`, `LiveVideo`, `AI Consultation`) dengan backend.

### Selasa, 15 Desember 2026

- **Sinkronisasi State UI dengan Backend:** Operasi `DELETE` di frontend sebaiknya selalu memiliki guard anti-double-click dan menangani status `404` sebagai tanda data sudah tidak ada (lalu refresh state), bukan membiarkan item usang tetap tampil.
- **Arsitektur Multi-Page & Lifecycle Resource Browser:** Saat menggunakan Camera API (`getUserMedia` & `MediaRecorder`), cleanup `stream.getTracks().forEach(t => t.stop())` pada `useEffect` unmount wajib dilakukan agar kamera tidak tetap menyala ketika user berpindah halaman.
- **Konteks Data Penuh untuk AI:** Memberikan data katalog lintas-seller (toko sendiri + kompetitor) ke prompt AI menghasilkan analisis persaingan yang akurat.

### Rabu, 16 Desember 2026

- **Kontrol Konteks & Intent pada AI Agent:** Memberi akses penuh bukan berarti semua data harus ditampilkan setiap saat; filter intent (`includeComparison`) menjaga jawaban AI tetap fokus dan tidak membingungkan pengguna.
- **UX Feed Vertikal & Popover Non-Intrusif:** Menggunakan `scroll-snap-type: y mandatory` membuat pengalaman menonton Short terasa natural di desktop maupun mobile, sementara popover chat lewat ikon **AI** menjaga navbar tetap bersih dan chat tetap bisa diakses dari halaman mana saja.

### Kamis, 17 Desember 2026

- **Pemisahan Tabel Auth & Guard Middleware:** Memisahkan tabel `Admin` dan `User` di database serta memvalidasi peran (`role === 'ADMIN'`) di middleware backend memastikan data sensitif (seperti daftar saran user) tetap aman dari akses user biasa.
- **Urutan Merge Opsi `fetch`:** Selalu gabungkan `headers` secara eksplisit di wrapper HTTP client agar header otentikasi (`Authorization`) tidak menimpa `Content-Type: application/json`.

### Jumat, 18 Desember 2026

- **State Serverless & Browser Autoplay Policy:** Di platform serverless seperti Vercel, state antar-request (termasuk signaling WebRTC) harus disimpan di penyimpanan persisten (database/Redis) bukan di memori proses, dan elemen `<video>` penonton perlu dimulai dalam kondisi `muted` agar lolos kebijakan autoplay browser modern.
- **Auto-Sync Lintas Peran:** Menghubungkan katalog beranda ke API dinamis serta memicu sinkronisasi saat perpindahan halaman, fokus tab, dan polling ringan menghilangkan kebutuhan refresh manual antara aktivitas Seller dan Buyer.

### Kamis, 17 Desember 2026 (Update)

- **WebRTC Signaling dan Media:** API signaling hanya membantu host dan penonton bertukar informasi koneksi; aliran video peer-to-peer berjalan langsung di antara browser. TURN dibutuhkan pada sebagian jaringan dan skala penonton dibatasi oleh bandwidth upload host.
- **State Toko per Akun:** Menggunakan ID toko aktif untuk permintaan seller menjaga katalog, live, video, dan konteks AI tetap terhubung ke toko yang tepat. Nama komentar sebaiknya berasal dari sesi akun, bukan kolom teks yang dapat diubah penonton.
- **Privasi & Keamanan Identitas di UI Auth:** Tidak menampilkan daftar akun bawaan/hardcoded pada dialog login Google menjaga privasi pengguna; setiap user cukup memasukkan akunnya sendiri dan state input dibersihkan setelah masuk.
- **Konfirmasi Aksi Sesi (`alertdialog`):** Menampilkan dialog konfirmasi sebelum logout mencegah pengguna keluar dari sesi secara tidak sengaja akibat salah klik di header.

### Jumat, 18 Desember 2026

- **Penyederhanaan Alur Autentikasi:** Menghapus opsi login/daftar pihak ketiga (Google) yang belum terintegrasi penuh dengan OAuth produksi menjaga konsistensi autentikasi Email & Password dengan backend sekaligus membersihkan kode UI dan state yang tidak diperlukan.

### Senin, 21 Desember 2026

- **Pemisahan Jendela Buyer & Seller + Sinkronisasi Antar Tab:** Membuka **Seller Studio** di tab baru sambil menyinkronkan sesi, nama/alamat toko, feedback buyer, dan tema **Dark Mode** melalui `localStorage` + event `storage` memberikan pengalaman kerja terpisah yang tetap terhubung secara realtime.
- **Dark Mode Berbasis Atribut Tema (`data-theme`):** Mengelola Dark Mode lewat `:root[data-theme="dark"]` memungkinkan penyesuaian palet warna spesifik tiap modul (Flash Sale, AI Chat, Seller Studio, QR Payment) tanpa merusak keterbacaan elemen kritis seperti kode QR.
