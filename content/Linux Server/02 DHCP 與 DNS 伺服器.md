---
title: DHCP 與 DNS 伺服器
date: 2026-12-17
tags:
  - Linux
  - DHCP
  - DNS
  - 網工班
draft: false
---

> Linux Server 課程 DAY 2-1、2-2 的重點整理。系列筆記：[[Linux Server/01 課程架構與 pfSense 防火牆|上一篇]]｜[[Linux Server/03 Nginx 反向代理、fail2ban 與日誌分析|下一篇：Nginx 反向代理、fail2ban 與日誌分析]]｜主題頁：[[主題/Linux Server|Linux Server]]

## 今天學了什麼

DAY 2-1 用 isc-dhcp-server 架一台 DHCP 伺服器，取代 pfSense 內建的 DHCP，自動發 IP 給內網電腦，也練習幫特定電腦綁固定 IP。DAY 2-2 認識 DNS 的運作，用 BIND9 架一台 DNS 伺服器，管理自己的網域，最後讓 DHCP 把這台 DNS 發給 Client。

> 筆記裡的外網 IP 用文件範例專用的 `203.0.113.0/24`，網域用 `example.com`。

## 重點整理（DAY 2-1）

### 1. 為什麼需要 DHCP

沒有 DHCP 的話，使用者要自己知道 IP、遮罩、閘道、DNS 怎麼設，設錯還可能跟別人的 IP 撞在一起；管理者要跑到每台電腦去設，還要用表格記錄誰用了哪個 IP。

有了 DHCP：使用者**開機就能上網**；管理者可以**集中管理** IP，要改規劃時改伺服器就好。

演進：RARP（只能在同網段）→ BOOTP（可跨路由器，但不能動態分配）→ **DHCP**（1993，可以設租約時間、收回 IP）。

| | 伺服器 port | Client port |
| --- | --- | --- |
| DHCP（IPv4） | UDP 67 | UDP 68 |
| DHCPv6 | UDP 547 | UDP 546 |

### 2. DHCP 的運作：DORA

```mermaid
sequenceDiagram
  participant C as Client（還沒有 IP）
  participant S as DHCP Server
  C->>S: Discover（廣播：誰是 DHCP Server？）
  S->>C: Offer（要不要用 192.168.100.100？）
  C->>S: Request（好，我要這個 IP）
  S->>C: Ack（確認，給你，含遮罩、閘道、DNS）
```

### 3. 兩種分配方式

| 方式 | 說明 | 用在 |
| --- | --- | --- |
| **動態分配** | 從範圍裡借一個 IP，有租約時間，到期會收回 | 一般電腦、手機 |
| **固定分配（保留）** | 依照 MAC 位址，每次都給同一個 IP | 印表機、需要被連線的主機 |

> 同一個網段裡**只能有一台** DHCP 伺服器在發 IP，不然 Client 會拿到誰先回應的設定，可能是錯的。

### 4. 架設 DHCP 伺服器

先把主機設成固定 IP（192.168.100.11），netplan 寫法參考 [[Linux 系統管理/03 vim、網路設定與套件安裝|vim、網路設定與套件安裝]]。

```bash
apt install isc-dhcp-server
vim /etc/default/isc-dhcp-server   # 指定用哪張網卡：INTERFACESv4="ens33"
vim /etc/dhcp/dhcpd.conf
```

在 `dhcpd.conf` 最後加上：

```
subnet 192.168.100.0 netmask 255.255.255.0 {
  range 192.168.100.100 192.168.100.199;        # 發放範圍
  option domain-name-servers 8.8.4.4, 8.8.8.8;  # DNS
  option subnet-mask 255.255.255.0;
  option routers 192.168.100.254;               # 閘道（pfSense）
  option broadcast-address 192.168.100.255;
}
```

```bash
systemctl restart isc-dhcp-server
systemctl status isc-dhcp-server
ss -anulp | grep dhcp        # 確認在聽 UDP 67
```

接著到 pfSense 把內建的 DHCP **關掉**，Client 執行 `netplan apply` 重新取得 IP。在伺服器上可以查誰借了哪個 IP：

```bash
dhcp-lease-list    # 資料來自 /var/lib/dhcp/dhcpd.leases
```

### 5. 綁定固定 IP

在 `dhcpd.conf` 加上：

```
host ubuntu-client2 {
  hardware ethernet 00:0c:29:0f:9c:91;   # client2 的 MAC
  fixed-address 192.168.100.201;
}
```

重啟服務後 client2 就會拿到 .201。固定分配的 IP 不會出現在 `dhcp-lease-list` 裡，因為它不是「借」的。

## 重點整理（DAY 2-2）

### 6. 為什麼需要 DNS

IP 很難記，而且伺服器換 IP 很正常。DNS 把**網址轉成 IP**，伺服器換 IP 時只要改 DNS 紀錄，使用者完全感覺不到。

最早是用一個 `HOSTS.TXT` 檔記錄所有主機，由專人維護、大家下載。主機越來越多就管不動了，1983 年發明了 DNS。現在電腦裡的 `/etc/hosts` 就是那時候留下來的。

| | Port |
| --- | --- |
| 一般查詢 | UDP 53 |
| 主從伺服器同步（zone transfer）、回應太大時 | TCP 53 |

### 7. 網域的階層

```mermaid
flowchart TB
  R["根 ."] --> COM[com]
  R --> TW[tw]
  R --> ORG[org]
  COM --> G[google]
  TW --> CTW[com.tw]
  G --> W["www → IP"]
  G --> M["mail → IP"]
```

| 層級 | 例子 | 負責的伺服器 |
| --- | --- | --- |
| 根網域 | `.` | Root DNS server |
| 頂級網域（TLD） | `.com`、`.org`（gTLD）、`.tw`、`.jp`（ccTLD） | TLD server |
| 第二層網域 | `google.com` | 權威伺服器（Authoritative） |
| 主機 | `www`、`mail` | |

查詢 `www.google.com` 時，DNS 伺服器會從根開始一層一層問：根說去問 `.com`，`.com` 說去問 `google.com` 的伺服器，最後由它回答 IP，然後把結果暫存起來。

### 8. 名詞

- **FQDN**（完整網域名稱）：主機名稱 + 網域，例如 `mail.google.com.`，最後的 `.` 代表根。
- **正解**：網址 → IP；**反解**：IP → 網址。
- 伺服器種類：Master（主要）、Slave（次要，從 Master 同步）、Cache Only（只負責查詢和暫存）、Forwarder（轉給別台查）。

**資源紀錄（RR）**：

| 紀錄 | 意思 |
| --- | --- |
| SOA | 這個網域的授權資訊（管理者信箱、序號、更新時間） |
| NS | 負責這個網域的 DNS 伺服器 |
| A／AAAA | 名稱對應 IPv4／IPv6 |
| CNAME | 別名 |
| PTR | IP 對應名稱（反解用） |
| MX | 郵件伺服器 |

### 9. 申請網域的流程

選註冊商（中華電信、GoDaddy…）→ 選網域類型（`.com`、`.tw`、`.com.tw`、`.idv.tw`…）→ 查詢名稱有沒有被用 → 繳資料審核 → 繳費 → 在註冊商後台設定 DNS（自己架或用代管）。

### 10. 架設 DNS 伺服器（BIND9）

DNS 主機有兩張網卡：外網 203.0.113.100、內網 192.168.100.21。

```bash
apt install bind9
```

四個設定檔的關係：

```mermaid
flowchart LR
  A["named.conf"] -->|include| B["named.conf.example.com<br>宣告 zone"]
  B -->|file| C["db.example.com<br>正解"]
  B -->|file| D["db.113.0.203<br>反解"]
```

**宣告 zone**（`/etc/bind/named.conf.example.com`）：

```
zone "example.com" {
    type master;
    file "/etc/bind/db.example.com";
};
zone "113.0.203.in-addr.arpa" {      # 反解的網段要倒過來寫
    type master;
    file "/etc/bind/db.113.0.203";
};
```

**正解檔**（`/etc/bind/db.example.com`）：

```
$TTL 600
@    IN  SOA  dns.example.com.  service.example.com. (
              1        ; 序號，每次修改都要加 1
              86400    ; Refresh
              3600     ; Retry
              2419200  ; Expire
              86400 )  ; Minimum
@    IN  NS   dns.example.com.
@    IN  A    203.0.113.150
dns  IN  A    203.0.113.100
www  IN  A    203.0.113.200
```

- `@` 代表網域本身（example.com）。
- 名稱最後的 `.` 很重要：`dns.example.com.` 是完整名稱，沒有 `.` 會被自動接上網域。
- SOA 的信箱 `service.example.com.` 代表 `service@example.com`（第一個 `.` 是 `@`）。

**反解檔**（`/etc/bind/db.113.0.203`）：

```
$TTL 600
@    IN  SOA  dns.example.com.  service.example.com. ( 1 86400 3600 2419200 86400 )
@    IN  NS   dns.example.com.
150  IN  PTR  example.com.
100  IN  PTR  dns.example.com.
200  IN  PTR  www.example.com.
```

最後在 `/etc/bind/named.conf` 加一行 `include "/etc/bind/named.conf.example.com";`，然後：

```bash
named-checkconf                                   # 檢查語法
named-checkzone example.com /etc/bind/db.example.com
systemctl reload bind9
ss -anulp | grep named

# 在 client 指定用這台 DNS 查
nslookup www.example.com 192.168.100.21
nslookup 203.0.113.200 192.168.100.21             # 反解
```

### 11. 讓 DHCP 發這台 DNS

回到 DHCP 伺服器的 `dhcpd.conf`：

```
option domain-name-servers 192.168.100.21, 8.8.4.4, 8.8.8.8;
option domain-name "example.com";
```

重啟 DHCP，Client 重新取得 IP 後，直接 `nslookup www.example.com` 就會用自己架的 DNS。Ubuntu 的 DNS 由 `systemd-resolved` 管理，`/etc/resolv.conf` 實際上連到 `/run/systemd/resolve/stub-resolv.conf`，用 `resolvectl status` 可以看到真正用的是哪台 DNS。

### 12. DNS 的安全問題

- 自己架 DNS 要注意不要變成**開放式遞迴查詢**，不然會被拿來做反射放大攻擊（DRDoS）。
- 常見攻擊：DoS／DDoS、洪水攻擊、反射攻擊、放大攻擊、快取汙染（Cache Poisoning）。

## 遇到的問題與解法

- 講義的舊版 netplan 範例寫 `gateway4: 192.18.100.254`，少了一個 `6`，應該是 `192.168.100.254`。而且 `gateway4` 在新版 netplan 已經不建議用，要改成 `routes: - to: default via: ...`。
- 講義的系統設定檔寫成 `/etc/default/isc-dhcpd-server`，但下一頁指令用的是 `isc-dhcp-server`，正確檔名是 **`/etc/default/isc-dhcp-server`**。
- 架構圖上的 DNS 寫成 `8.8.8.4.4`，應該是 `8.8.4.4`。
- 講義最後寫 `system-resolved`、`/etc/system/resolved.conf`，正確是 **`systemd-resolved`** 和 **`/etc/systemd/resolved.conf`**。
- 講義說網域「最長 63 個字元」，其實是**每一段**（兩個點之間）最長 63 個字元，整個 FQDN 最長 253 個字元。
- 修改 zone 檔後如果忘記把 SOA 的序號加 1，Slave 伺服器不會同步新的資料。

## 相關

- [[封包分析/04 DNS 與 UDP|DNS 與 UDP]]：用 Wireshark 看 DNS 查詢的封包
- [[網路基礎/04 IP TCP UDP|IP、TCP、UDP]]
- [[Linux Server/01 課程架構與 pfSense 防火牆|pfSense 防火牆]]：原本的 DHCP 由 pfSense 提供
