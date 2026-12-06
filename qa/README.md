# Brauzer QA skriptləri (Signal Studio 4.0)

`npm test`-dən ayrıdır: real Chrome + Python Playwright tələb edir. TEST-REPORT.md-dəki brauzer nəticələri bu skriptlərlə alınıb. Hamısını **layihənin kökündən** işə sal.

```bash
pip install playwright pillow       # Chrome yolu skriptlərdə: /usr/bin/google-chrome
npm i --no-save axe-core@4          # yalnız axe.py üçün

node qa/mockgroq.mjs &              # 127.0.0.1:4300 — OpenAI-uyğun saxta AI (real açar lazım deyil)
bash qa/run40.sh                    # test serveri :4200 (NODE_ENV=test, ayrıca DATA_FILE, real .env oxunmur)
python3 qa/seed40.py http://localhost:4200   # demo istifadəçilər (parol: validpassword1): aysel, brightagency, adminuser (super admin)

python3 qa/e2e40.py     http://localhost:4200                # 4.0 axınları, 17 yoxlama
python3 qa/mimo_e2e.py  http://localhost:4200                # Mimo + drawer, 33 yoxlama
python3 qa/qa_matrix.py http://localhost:4200 /tmp/qa.json /tmp/qa   # 11 viewport × 16 görünüş: overflow, gizli kəsilmə, sidebar üst-üstə düşməsi
python3 qa/compact2.py  http://localhost:4200                # kompakt sidebar 768/1024/1440 + 390 drawer
python3 qa/axe.py       http://localhost:4200 /tmp/axe.json  # WCAG 2 A/AA, light + dark, landing, bildirişlər, paylaşım dialoqu
python3 qa/edge.py      http://localhost:4200                # boş panel, uzun mətnlər, 50 plan elementi, 200% zoom, klaviatura
python3 qa/i18ncheck.py http://localhost:4200 az en          # lüğət əhatəsi (qalanlar istifadəçi datasıdır)
python3 qa/jsstrings.py && python3 qa/trcheck.py             # JS-dəki AZ mətnlərin tərcümə əhatəsi
python3 qa/final_shots.py                                    # screenshots/ (+ qa/shots_v4.py → screenshots/v4)
```

Qeydlər:
- `run40.sh`-dakı `GOOGLE_CLIENT_ID=qa-placeholder` real açar deyil — yalnız YouTube kartının “konfiqurasiya olunub” vəziyyətini göstərmək üçündür. Bütün provider çağırışları testlərdə lokal mock-a gedir.
- AI cavabları `mockgroq.mjs`-dəndir — skriptlər AI mətninin keyfiyyətini yox, UI davranışını yoxlayır.
- `final_shots.py` `screenshots/` qovluğunu silib yenidən yaradır.
