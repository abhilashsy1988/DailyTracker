# DailyTrack – Daily Services, Consumption & Expense Management App

DailyTrack is a Household & Office utility management web app built with **React**, **Vite**, **Tailwind CSS**, **Lucide Icons**, and **Recharts**. All data persists locally in `localStorage`.

## Features
- **Household Mode & Office Mode** switching with Light/Dark themes
- **Milk Delivery Tracker** with WhatsApp & SMS vendor intimation
- **Clothes Ironing / Press Tracker** with pending clothes count and WhatsApp/SMS intimation
- **Other Household Daily Services** (Maid attendance, Water can, Newspaper, etc.)
- **Office Tea & Coffee Order Tracker** with quick-entry bar
- **Utility Bills Tracker**
- **Unified Payments Ledger** (no duplicate accounting) with **BHIM / UPI deep link** payment + WhatsApp/SMS confirmation
- **Reports & Analytics** with Recharts visualizations and CSV export

## Getting Started

```bash
npm install
npm run dev
```

## Build for Production

```bash
npm run build
npm run preview
```

## Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit: DailyTrack app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/dailytrack.git
git push -u origin main
```


## Download Android APK (Built Automatically by GitHub Actions)

Every push to `main` (or manual run in **Actions → Build Android APK → Run workflow**) compiles a ready-to-install Android APK:

1. Open your repository on **GitHub**.
2. Go to the **Actions** tab and click the latest **Build Android APK** run.
3. Under **Artifacts**, download **`DailyTrack-debug-apk`**.
4. Unzip it on your phone/computer and install **`app-debug.apk`**.
