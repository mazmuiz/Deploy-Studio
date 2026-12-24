# Deploy Studio AI
Dashboard pribadi untuk mengunggah dan deploy website ke Vercel. Node.js 20.6+.

## 1. Buat Integration di Vercel
1. Buka https://vercel.com/dashboard/integrations/console lalu Create (connectable account).
2. Redirect URL: `APP_URL` + `/api/auth/callback`.
3. Scope: Deployments (read/write), Projects (read/write), User (read).
4. Aktifkan **Issue Only Short-Lived Access Tokens**.
5. Catat slug, Client ID, dan Client Secret.

## 2. Environment variables
| Nama | Isi |
|---|---|
| VERCEL_CLIENT_ID | Client ID integration |
| VERCEL_CLIENT_SECRET | Client Secret |
| VERCEL_INTEGRATION_SLUG | slug integration |
| SESSION_SECRET | minimal 32 karakter acak (`openssl rand -hex 32`) |
| APP_URL | URL aplikasi tanpa garis miring di akhir |

## 3. Lokal
    cp .env.example .env   # lalu isi
    npm install && npm start

## 4. Deploy
Push ke GitHub, Import di Vercel (preset Other), isi environment variables, deploy.
Lalu set APP_URL dan Redirect URL ke domain produksi dan redeploy.

## Batasan
- Login hanya lewat Vercel (tanpa register email, karena tanpa database).
- File proyek tersimpan di browser (IndexedDB), tidak tersinkron antarperangkat.
- Maksimal 4 MB per file.
- Siapa pun yang bisa membuka aplikasi dapat login, tetapi hanya mengakses akun Vercel miliknya.
