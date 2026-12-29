DAILYTRACK (SUPABASE OTP VERSION) - NO-CODING UPLOAD STEPS

1. Extract this ZIP file on your computer.
2. Open your GitHub repository: https://github.com/abhilashsy1988/DailyTrack
3. Click "Add file" -> "Upload files" and drag ALL extracted files and folders in.
   (If GitHub asks about replacing existing files, click Commit changes.)
4. Open your Supabase Dashboard -> SQL Editor -> New Query.
   Copy everything inside supabase/schema.sql, paste it there, and click Run.
5. In GitHub repository -> Settings -> Secrets and variables -> Actions -> New repository secret:
   - Add VITE_SUPABASE_URL (your Supabase Project URL)
   - Add VITE_SUPABASE_ANON_KEY (your Supabase public anon key)
6. In Supabase Dashboard -> Authentication -> URL Configuration:
   - Add https://abhilashsy1988.github.io/DailyTrack/ to Site URL and Redirect URLs.
7. In GitHub repository -> Settings -> Pages:
   - Make sure Source is set to "GitHub Actions".
8. Go to the "Actions" tab in GitHub and wait for the green checkmark.
