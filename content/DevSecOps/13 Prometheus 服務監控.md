---
title: Prometheus 服務監控：網站掛了、流量暴增，自己先知道
date: 2026-12-18
tags:
  - DevSecOps
  - Docker
  - Prometheus
  - 監控
  - 網工班
draft: false
---

> 服務監控課（1-1～3-2）。目標只有一句話：**網站掛掉或忽然變很忙時，要比客人先知道**。全程在 Codespace 裡用 compose 開三個容器：網站、翻譯員 exporter、記帳員 Prometheus，最後寫兩條告警規則，各自實際演練一次。

## 整條監控路線

```mermaid
flowchart TB
  V["訪客瀏覽器"] -->|"8080"| WEB
  subgraph NET["Codespace 主機"]
    WEB["web（nginx）<br/>8080 網站<br/>8081 只給內部"] -->|"數字"| EXP["exporter<br/>轉成 Prometheus 格式<br/>9113"] -->|"數字"| PROM["Prometheus 9090<br/>每 5 秒抓一次<br/>連同時間存下來"]
    PROM --> RULE["告警規則<br/>Inactive → Pending → Firing"]
  end
  PROM -->|"查詢・圖表・告警"| ENG["工程師瀏覽器"]
```

> 圖上的箭頭是**數字流動的方向**。實際上是反過來「去拿」：exporter 去讀網站的 8081，Prometheus 去抓 exporter 的 9113，工程師打開 9090 來查，彼此都用服務名字找到對方。

把它想成一家店：

| 角色 | 比喻 | 做什麼 |
| --- | --- | --- |
| 8081 狀態頁 | 店裡的內部帳本 | 現在幾個連線、開店到現在收過幾個請求，只給內部看 |
| exporter | 翻譯員 | Prometheus 看不懂 nginx 的帳本，exporter 翻成它的格式 |
| Prometheus | 記帳員＋警衛 | 每 5 秒抄一次數字、連同時間存起來，可以查、畫圖，數字不對就喊 |

## 單元一：讓網站交得出數字

### 1-1 先把網站開起來

compose 裡幾個設定，都跟「之後好監控」有關：

- `image` **鎖定版本**（例如 `nginx:1.x-alpine`）：出事時查得到是哪一版。
- `ports "8080:80"`：訪客從主機 8080 進來，接到容器的 80。
- `volumes ...:ro`：設定檔和網頁掛進容器（唯讀），改設定不用重做映像檔，重啟就生效。

```bash
docker compose up -d
docker compose ps        # STATUS Up、PORTS 有 8080->80
```

容器在跑，不代表訪客看得到，所以還要從「連接埠」分頁打開 8080 親眼確認。

### 1-2 開狀態頁，再找翻譯員

nginx 本身就能開狀態頁，但這些數字不該給訪客看，所以開在另一個埠 **8081**：

```nginx
server {
    listen 8081;
    location /stub_status {
        stub_status;
    }
}
```

compose 的 web 多開一個 `"8081:8081"`，再 `up -d`（**改了 ports 要用 `up -d` 重建，`restart` 不會生效**）。

接著加上官方的轉換工具 nginx-prometheus-exporter，用**環境變數**告訴它狀態頁在哪：

```yaml
  exporter:
    image: nginx/nginx-prometheus-exporter:1.5.1
    environment:
      SCRAPE_URI: http://web:8081/stub_status   # 用服務名字找網站
    ports:
      - "9113:9113"
    depends_on:
      - web                                     # 先有網站，才有狀態可讀
```

打開 `9113/metrics`，認得兩個之後一直會用到的數字：

| 指標 | 意思 |
| --- | --- |
| `nginx_up` | 1＝讀得到狀態頁（網站活著），0＝讀不到 |
| `nginx_http_requests_total` | 開到現在的累計請求數，只會往上加 |

> 沒人逛網站，請求數也會慢慢變大：exporter 每讀一次狀態頁也算一次請求。

## 單元二：讓 Prometheus 記下來、畫成圖

### 2-1 寫抓取設定

`prometheus/prometheus.yml`：

```yaml
global:
  scrape_interval: 5s        # 每 5 秒抓一次（實務常見 15 秒）
  evaluation_interval: 5s    # 每 5 秒檢查一次告警規則
scrape_configs:
  - job_name: web
    static_configs:
      - targets: ["exporter:9113"]   # 只寫到埠號，會自動補 /metrics
```

compose 加上 Prometheus，把資料夾掛到它預設讀設定的位置：

```yaml
  prometheus:
    image: prom/prometheus:v3.5.0
    ports:
      - "9090:9090"
    volumes:
      - ./prometheus:/etc/prometheus:ro
```

開起來後到 **Status → Target health**，看到 `1 / 1 up`、State `UP` 才算真的抓到。DOWN 的話先查 yml 縮排和 targets。

### 2-2 問帳本：里程表 vs 時速表

| 查詢 | 回答的問題 |
| --- | --- |
| `nginx_up` | 網站現在活著嗎？ |
| `nginx_http_requests_total` | 總共來過多少請求？（里程表，只會加） |
| `rate(nginx_http_requests_total[1m])` | **現在多忙？**最近一分鐘平均每秒幾個請求（時速表） |

- 背景值大約 **0.2**：Prometheus 每 5 秒抓一次，一分鐘 12 次 ÷ 60 秒 ＝ 0.2，是監控自己產生的請求。
- 切到 Graph、時間調 15m：連按重新整理十幾次，曲線跳起來，**大約一分鐘**才降回來（rate 是一分鐘平均）。

## 單元三：異常時自己喊出來

### 告警規則（alert-rules.yml）

```yaml
groups:
  - name: web
    rules:
      - alert: WebDown                 # 網站掛了
        expr: nginx_up == 0
        for: 30s                       # 持續 30 秒才算數
        annotations:
          summary: 網站沒有回應
      - alert: TrafficSpike            # 流量暴增
        expr: rate(nginx_http_requests_total[1m]) > 5
        for: 30s
        annotations:
          summary: 每秒請求數超過 5
```

再到 `prometheus.yml` 告訴它規則檔在哪，然後 `docker compose restart prometheus` 讓它重讀：

```yaml
rule_files:
  - alert-rules.yml
```

- `expr` 跟 Query 頁的寫法一樣：**查得出來的，就能拿來寫告警**。
- `for` 防止「狼來了」：只閃一下就喊，大家很快就不理告警。
- 門檻看平常的數字來訂：平常 0.2，門檻 5，平常不會誤觸，真的暴增一定超過。

### 告警的三個狀態

```mermaid
flowchart LR
  I["Inactive<br/>規則在、沒事"] -->|"條件成立"| P["Pending 🟡<br/>觀察中，等滿 for"]
  P -->|"持續 30 秒"| F["Firing 🔴<br/>正式喊出來"]
  P -->|"條件消失"| I
  F -->|"恢復正常"| I
```

像煙霧偵測器：先觀察一下，確定真的有煙才響，煙散了就自己停。

### 實際演練

| 演練 | 怎麼做 | 看到什麼 |
| --- | --- | --- |
| 網站掛掉 | `docker compose stop web` | 約 15 秒 Pending、約 40 秒 Firing；`start web` 後約 10 秒回 Inactive |
| 流量暴增 | `while true; do curl -s -o /dev/null localhost:8080; done` | 曲線從 0.2 衝到每秒一百多，約 40 秒 Firing；`Ctrl+C` 後約一分鐘回 Inactive |

> 告警喊了，網站不會自己回來，還是要有人去處理。收工用 `docker compose down`，設定檔都留著，下次 `up -d` 一模一樣開回來；Codespace 不用時記得停掉。

## 我實際踩到的雷

- **規則縮排錯，Prometheus 直接停掉**：第二條規則寫到跟 `- name` 同一層，Prometheus 報 `yaml: line 13: could not find expected ':'` 後就停了，`ps` 也看不到它。重寫整份 `alert-rules.yml`，讓 `- alert` 和第一條對齊，再 `docker compose up -d` 開回來。**規則檔一錯，整個監控都會停**，改完一定要回 Alerts 頁確認。
- **服務名稱打錯**：`restart` 後面打成錯字，得到 `no such service`。名字要跟 compose.yaml 一字不差。
- **改了 ports 用 restart 沒效**：新增埠要 `up -d` 重建容器。
- **for 不能太短**：太短會一閃就喊，變成狼來了。

## 一句話

網站（交出數字）→ exporter（翻譯）→ Prometheus（每 5 秒記下來）→ 查詢／圖表（看現在多忙）→ 告警規則（掛了、暴增就自己喊）。

## 相關

- [[DevSecOps/12 自己寫 Dockerfile 打造網站服務|自己打造網站服務：Dockerfile 與 compose]]：服務名字互找、checker 每 10 秒檢查的雛形
- [[DevSecOps/09 Docker 容器應用封裝|Docker 容器應用封裝]]
- [[主題/DevSecOps|DevSecOps 主題頁]]
