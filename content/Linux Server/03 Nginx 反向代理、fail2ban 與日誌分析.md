---
title: Nginx 反向代理、fail2ban 與日誌分析
date: 2026-12-17
tags:
  - Linux
  - Nginx
  - 資安
  - 網工班
draft: false
---

> Linux Server 課程 DAY 3-1、3-2 的重點整理。系列筆記：[[Linux Server/02 DHCP 與 DNS 伺服器|上一篇]]｜[[Linux Server/04 NAS 儲存與 LibreNMS 監控|下一篇：NAS 儲存與 LibreNMS 監控]]｜主題頁：[[主題/Linux Server|Linux Server]]

## 今天學了什麼

DAY 3-1 用 Nginx 架兩台內部網站，用 rsync 加 cron 讓兩台內容一致，再架一台對外的**反向代理**，把連線平均分給兩台。DAY 3-2 在反向代理上裝 **fail2ban**，自動封鎖短時間內大量連線的來源；接著學正規表示式，最後用 NFS 把網站日誌分享給另一台主機，用 **GoAccess** 做視覺化分析。

> 筆記裡的外網 IP 用文件範例專用的 `203.0.113.0/24`，網域用 `example.com`。

## 重點整理（DAY 3-1）

### 1. 網頁從哪裡來

| 組成 | 例子 |
| --- | --- |
| 網頁伺服器 | Nginx、Apache、IIS、Tomcat |
| 動態網頁語言 | PHP、Python、Java |
| 資料庫 | MariaDB、MySQL、PostgreSQL |
| 瀏覽器 | Chrome、Firefox、Edge |

常見組合：**LAMP**（Linux + Apache + MySQL／MariaDB + PHP）、**LNMP**（把 Apache 換成 Nginx）。

### 2. 代理與反向代理

| | 代理伺服器（Proxy） | 反向代理（Reverse Proxy） |
| --- | --- | --- |
| 代替誰 | 代替**使用者**去連網站 | 代替**後端伺服器**接待使用者 |
| 放在哪 | 使用者那一側 | 伺服器那一側 |
| 好處 | 暫存結果，加快瀏覽 | 負載平衡、隱藏後端、擋攻擊、統一做 HTTPS |
| 例子 | Squid | Nginx、HAProxy |

```mermaid
flowchart LR
  U[使用者] --> R["反向代理 web-server0<br>203.0.113.200"]
  R --> W1["web-server1<br>192.168.100.31"]
  R --> W2["web-server2<br>192.168.100.32"]
  W1 -. "rsync 每 10 分鐘同步" .-> W2
```

### 3. 名詞

- **URL**：資源在網路上的位置，例如 `https://www.example.com/logo.png`。
- **URN**：資源的名稱，跟位置無關，例如書的 `urn:isbn:9789571234567`。
- **URI**：識別資源的方式，URL 和 URN 都是 URI。
- **HTTP**（TCP 80）以明文傳送；**HTTPS**（TCP 443）加上 TLS 加密，現在網站都應該用 HTTPS。

### 4. Nginx

- 2004 年由 Igor Sysoev 開發，一開始是為了解決**同時 1 萬個連線**（C10K）的問題。
- 用事件驅動的架構，記憶體和 CPU 用得少、回應快，可以當網頁伺服器、反向代理、負載平衡器。
- 動態網頁（PHP）交給 PHP-FPM 處理，Nginx 用 FastCGI 跟它溝通。

| 位置 | 用途 |
| --- | --- |
| `/etc/nginx/nginx.conf` | 主設定檔 |
| `/etc/nginx/sites-enabled/default` | 預設網站 |
| `/etc/nginx/conf.d/*.conf` | 自己加的設定 |
| `/var/www/html/` | 網頁檔案 |
| `/var/log/nginx/access.log`、`error.log` | 存取紀錄、錯誤紀錄 |

設定檔的結構是一層包一層的區塊：`http { upstream {} server { location {} } }`。

### 5. 架設內部網站（web-server1、web-server2）

```bash
apt install nginx php8.5-fpm     # PHP 版本依系統而定
vim /etc/nginx/sites-enabled/default
```

在 `default` 裡讓 Nginx 認得 PHP：

```nginx
index index.php index.html index.htm;

location ~ \.php$ {
    include snippets/fastcgi-php.conf;
    fastcgi_pass unix:/run/php/php8.5-fpm.sock;
}
```

在 `/var/www/html/index.php` 寫一個會顯示主機名稱的網頁，方便之後看是哪台回應：

```php
<HTML><TITLE>nginx TEST</TITLE>
<BODY><H1>HELLO, I am <?php echo gethostname(); ?></H1></BODY>
</HTML>
```

```bash
nginx -t                    # 檢查設定語法
systemctl reload nginx
curl 192.168.100.31         # 在 client 測試
```

### 6. 讓兩台網站內容一致

用 **SSH 金鑰**讓 web-server2 不用密碼就能連到 web-server1，再用 rsync 同步，最後交給 cron 定時執行。

```bash
# 在 web-server2 產生金鑰，並把公鑰交給 web-server1
ssh-keygen -t rsa
ssh-copy-id root@192.168.100.31     # 等於把公鑰加到對方的 ~/.ssh/authorized_keys
ssh root@192.168.100.31             # 測試，不用輸入密碼就成功

# 同步網頁目錄
rsync -av root@192.168.100.31:/var/www/html/ /var/www/html/
```

在 web-server2 的 `/etc/crontab` 加一行，每 10 分鐘同步一次：

```
*/10 * * * * root rsync -a root@192.168.100.31:/var/www/html/ /var/www/html/
```

rsync 和 cron 的細節見 [[Linux 系統管理/09 排程、同步與網路服務|排程、同步與網路服務]]。

### 7. 架設反向代理（web-server0）

web-server0 有兩張網卡：外網 203.0.113.200、內網 192.168.100.30。只裝 Nginx，不用 PHP。

`/etc/nginx/conf.d/reverse.www.conf`：

```nginx
upstream go2web {                # 後端伺服器群組
    server 192.168.100.31:80;
    server 192.168.100.32:80;
}

server {
    listen 80;
    server_name www.example.com;
    location / {
        proxy_set_header Host $host;
        proxy_pass http://go2web;
    }
}
```

重啟 Nginx 後，從 client 一直 `curl www.example.com`，會看到 web-server1 和 web-server2 輪流回應。

### 8. 負載平衡的方式

| 寫法 | 方式 |
| --- | --- |
| （預設） | 輪流分配（Round-robin） |
| `server ADDRESS weight=3;` | 加權，數字越大分到越多 |
| `least_conn;` | 給目前連線數最少的 |
| `ip_hash;` | 同一個來源 IP 固定給同一台（登入狀態才不會跑掉） |
| `random;` | 隨機 |
| `server ADDRESS max_conns=100;` | 限制這台最多同時幾個連線 |
| `server ADDRESS down;` | 暫時不參與 |
| `server ADDRESS backup;` | 備援，其他台都掛了才用 |

## 重點整理（DAY 3-2）

### 9. 入侵偵測與入侵防禦

- **IDS（入侵偵測）**：看**行為**判斷是不是攻擊，例如短時間被 ping 一千次、登入失敗超過 8 次、半夜有人遠端登入。分成看單機的 HIDS、看網路的 NIDS、集中管理多個偵測點的 DIDS。
- **IPS（入侵防禦）**：收到通知後**封鎖**來源 IP 或 port。封鎖之外，什麼時候解除也很重要，不能影響正常使用者。

| | 看什麼 |
| --- | --- |
| 防火牆 | 已知的 IP、Port、來源和目的 |
| 防毒牆 | 黑白名單、封包內容特徵 |
| 防毒軟體 | 檔案特徵、程式行為 |
| IDS／IPS | 連線的**行為模式** |

### 10. fail2ban

輕量的 IDS + IPS：**讀服務的日誌**，用正規表示式找出可疑的紀錄，超過次數就用 iptables 封鎖來源。

| 位置 | 用途 |
| --- | --- |
| `/etc/fail2ban/jail.d/` | 規則（看哪個日誌、幾秒內幾次、封多久） |
| `/etc/fail2ban/filter.d/` | 過濾條件（正規表示式） |
| `/etc/fail2ban/action.d/` | 封鎖的動作 |

**實作：30 秒內連線超過 60 次，封鎖 10 分鐘**

`/etc/fail2ban/jail.d/nginx200.conf`：

```ini
[nginx-200]
enabled  = true
port     = http
filter   = nginx200filter
action   = iptables[name=nginx200, port=http, protocol=tcp]
logpath  = /var/log/nginx/access.log
findtime = 30      # 觀察幾秒
maxretry = 60      # 超過幾次
bantime  = 600     # 封鎖幾秒
```

`/etc/fail2ban/filter.d/nginx200filter.conf`：

```ini
[Definition]
failregex = <HOST> .*(200|304)
ignoreregex =
```

`<HOST>` 是 fail2ban 用來抓來源 IP 的位置，這條規則會把每一筆成功的連線（狀態碼 200 或 304）都算進去。

Ubuntu 24.04 起 fail2ban 預設用 nftables，課堂上改回 iptables：在 `/etc/fail2ban/jail.d/defaults-debian.conf` 設 `banaction = iptables`。

```bash
systemctl restart fail2ban
fail2ban-client status                  # 列出所有規則
fail2ban-client status nginx-200        # 看這條規則封了誰
fail2ban-client set nginx-200 unbanip 203.0.113.50   # 手動解除
```

另一條規則用 `failregex = <HOST> .*404`，可以擋**大量連到不存在頁面**的掃描行為。

**用 iptables 擋大量 ping**（不需要 fail2ban）：

```bash
iptables -N ICMP_CHECK
# 已經在黑名單裡的，600 秒內直接丟掉
iptables -A ICMP_CHECK -m recent --name ICMPBAN --rcheck --seconds 600 -j DROP
# 同一個來源每秒超過 100 個，加入黑名單並丟掉
iptables -A ICMP_CHECK -m hashlimit --hashlimit-above 100/sec \
  --hashlimit-mode srcip --hashlimit-name ICMPFLOOD \
  -m recent --name ICMPBAN --set -j DROP
iptables -A ICMP_CHECK -j ACCEPT
iptables -A INPUT -p icmp --icmp-type echo-request -j ICMP_CHECK
```

### 11. 正規表示式

用簡短的規則描述「一種字串」，用在搜尋、取代、驗證。`grep -E`、`sed`、`awk`、vim 和各種程式語言都支援。

| 寫法 | 意思 | 例子 |
| --- | --- | --- |
| `.` | 任意一個字元 | `w.n` 符合 win、wan |
| `[abc]`、`[a-z]` | 其中一個字元 | `[0-9]` |
| `[^a-z]` | 不是這些字元 | |
| `\d`、`\w`、`\s` | 數字、英數字和底線、空白字元（空格、Tab、換行） | `\d\d` |
| `\D`、`\W`、`\S` | 上面三個的相反 | |
| `*`、`+`、`?` | 0 次以上、1 次以上、0 或 1 次 | `ap+le` |
| `{n}`、`{n,m}`、`{n,}` | 剛好 n 次、n 到 m 次、至少 n 次 | `\d{4}` |
| `^`、`$` | 行首、行尾 | `^H` |
| `(a\|b)` | a 或 b | `(apple\|banana)` |
| `\b` | 字的邊界 | `\ban\b` 只符合單獨的 an |
| `\.` | 特殊字元前加 `\` 變成一般字元 | |

```
日期 2026/11/04    \d{4}\D\d{1,2}\D\d{1,2}
時間 18:44         \d{1,2}:\d{2}
IP 位址            \d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}
```

### 12. 日誌分析：GoAccess

服務「看起來正常」不代表沒事：可能快滿載、有人一直嘗試登入、很多人連到不存在的頁面、備份早就失敗了。所以要**定期分析日誌**。

做法：web-server0 用 NFS 把 `/var/log/nginx` **唯讀**分享出去，另一台 analysis-server 掛載後用 GoAccess 分析，這樣分析工作不會拖慢對外的網站。

```bash
# web-server0：/etc/exports
/var/log/nginx  192.168.100.61(ro,root_squash)

# analysis-server：/etc/fstab
192.168.100.30:/var/log/nginx  /var/log/nginx0  nfs  defaults  0  0
```

```bash
apt install goaccess
goaccess -f /var/log/nginx0/access.log --log-format=COMBINED            # 終端機介面
goaccess -f /var/log/nginx0/access.log --log-format=COMBINED \
  -o /var/www/html/index.html --real-time-html --daemon                 # 產生即時網頁報表
```

報表裡可以看到每日訪客數、最常被看的網址、404 清單、來源 IP、作業系統、瀏覽器和時段分布。NFS 的設定方式見 [[Linux 系統管理/09 排程、同步與網路服務|排程、同步與網路服務]]。

## 遇到的問題與解法

- 講義的負載平衡寫 `least-conn`、`max-conns`，Nginx 正確的寫法是底線：**`least_conn`、`max_conns`**，寫成減號 Nginx 會報錯。
- 講義說 URN 的例子是 `http://www.google.com/logo.png`（下載位置），那其實還是 URL。URN 是跟位置無關的名稱，例如 `urn:isbn:...`。
- 講義寫 `\s = [\n\r\t]`，少了最常見的**空格**；`[:space:]` 也不是只有空白，還包含 Tab 和換行。
- 講義 fail2ban 的兩條規則都用 `iptables[name=nginx, ...]`，名字一樣會用到同一條 iptables 鏈，互相干擾，筆記裡改成 `nginx200`、`nginx404`。過濾檔的 `Ignoreregex` 應為小寫 `ignoreregex`；另一個檔名 `defaults-debain.conf` 應為 `defaults-debian.conf`。
- 講義 404 規則的標題寫「10 秒、封鎖 10 分鐘」，設定卻是 `findtime = 15`、`bantime = 1800`（30 分鐘），以設定為準。
- 講義測試的指令有幾個打錯：第一個 curl 的網址拼錯、`curl www.example.com/$scanq.html)`（多一個括號）、`iiptables`（多一個 i）。
- 講義 ping 規則的目標是「10 秒內 1,000 次」，但寫成 `1000/sec`（每秒一千次），要換算成 `100/sec` 才對得上。測試那一頁也誤貼成 404 的測試，應該用 `ping -i 0.002` 這類快速 ping 來測。
- 講義 rsync 排程只用 `-r`，不會保留權限和時間，同步網站建議用 `-a`。另外 SSH 開放 root 登入只適合練習環境。
- 講義列的日誌套件 `LEK` 應為 **ELK**（Elasticsearch + Logstash + Kibana）。

## 相關

- [[封包分析/06 HTTP|HTTP]]：用 Wireshark 看 HTTP 封包
- [[Shell Script/06 常用指令與排程|常用指令與排程]]：grep、sed、awk 也會用到正規表示式
- [[主題/Kali Linux|Kali Linux（資訊安全實務）]]
