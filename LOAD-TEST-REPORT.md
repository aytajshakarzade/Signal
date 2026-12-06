# k6 local read workload

Four reads per virtual user across readiness, HTML, JavaScript and CSS. Local SQLite server. No AI, remote requests or authenticated writes.

| VUs | Requests | Requests/s | p95 ms | Failure rate |
|---:|---:|---:|---:|---:|
| 10 | 40 | 159 | 46.5 | 0% |
| 50 | 200 | 856 | 9.6 | 0% |
| 100 | 400 | 1549 | 13.7 | 0% |
| 250 | 1000 | 3456 | 25.8 | 0% |
| 500 | 2000 | 3539 | 62.6 | 0% |
| 1000 | 4000 | 4882 | 307.0 | 0% |

Short runs include startup effects. No sustained capacity, CPU, RAM or queue-depth measurement. Raw values in qa/k6-results.jsonl.
