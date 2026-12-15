---
title: DNS 與 UDP：網址怎麼變成 IP
date: 2026-12-15
tags:
  - 網路
  - 封包分析
  - Wireshark
  - TCP-IP
  - 網工班
draft: false
---

> 網路封包分析實務課程 DAY 1-2 Part 2 的重點整理。系列筆記：[[封包分析/03 Ping 與 ARP|上一篇：Ping 與 ARP]]｜[[封包分析/05 FTP 與 TCP|下一篇：FTP 與 TCP]]｜主題頁：[[主題/封包分析|封包分析]]

## 今天學了什麼

上網時我們輸入的是網址，但網路上真正用來辨識的是 IP。中間負責翻譯的就是 **DNS**。這堂用 `ping 網址` 觸發 DNS 查詢，在 Wireshark 裡看 DNS 怎麼問、怎麼答，也順便認識 DNS 底下用的 **UDP**。

## 重點整理

### 1. DNS 是什麼

- Domain Name System，把有意義的名稱（`www.wireshark.org`）轉成數字的 IP 位址。
- 網站換 IP 時，只要改 DNS 紀錄，使用者不會察覺。
- 一般查詢用 **UDP 53**；回應太大或 DNS 伺服器之間同步資料（Zone Transfer）時用 **TCP 53**。

### 2. 實驗流程

1. `ipconfig /all` 確認自己的 IP、Gateway、DNS 伺服器（講義範例用中華電信 `168.95.1.1`）。
2. `ipconfig /flushdns` 清除 DNS 快取。
3. 開始擷取，執行 `ping www.wireshark.org`。
4. 過濾 `dns or icmp`，會看到：

| 順序 | 協定 | 內容 |
| --- | --- | --- |
| 1 | DNS Query | 本機問 DNS 伺服器：「www.wireshark.org 是誰？」 |
| 2 | DNS Response | DNS 伺服器回答 IP |
| 3 之後 | ICMP | 拿到 IP 後才開始 ping |

### 3. 封裝

```
Ethernet II { IP ( UDP < DNS > ) }
    L2         L3    L4    L7
```

### 4. UDP 表頭：只有 8 bytes

| 欄位 | 長度 |
| --- | --- |
| Source Port | 2 bytes |
| Destination Port | 2 bytes |
| Length | 2 bytes |
| Checksum | 2 bytes |

UDP 的特性：**不建立連線、不確認對方收到、不排順序**。送出去就不管了，所以表頭很小、速度快。DNS 查詢就一問一答，掉了重問一次就好，很適合用 UDP。

講義用「HELLO」舉例：用 UDP 把 H、E、L、L、O 分開送，對方收到的順序可能亂掉，也可能少一個字，UDP 本身不會發現。可靠性要靠應用程式自己處理。

### 5. DNS 表頭

**固定表頭（12 bytes）**：

- **ID**：查詢編號，回應會帶同一個 ID，用來配對。
- **旗標**：
  - QR：0 是查詢、1 是回應
  - Opcode：查詢種類，0 是一般查詢
  - AA：是不是權威伺服器的答案
  - TC：被截斷（回應太大）
  - RD：希望遞迴查詢；RA：伺服器支援遞迴
  - RCODE：回應碼，0 成功、3 找不到網域（NXDOMAIN）
- **四個計數**：Question、Answer、Authority RRs、Additional RRs 各有幾筆。

**Question 區**：要查的名稱、Type（A 是 IPv4、AAAA 是 IPv6、CNAME 是別名等）、Class（IN 網際網路）。

**Answer／Authority／Additional 區**：每筆紀錄有名稱、Type、Class、**TTL**（這筆答案可以快取多久）、資料長度與資料（例如 IP 位址）。

> 名稱在封包裡不是用點分隔，而是「長度＋文字」：`3www9wireshark3org0`。

### 6. 課後練習

| 情境 | 結果 |
| --- | --- |
| 馬上再 ping 一次同一個網址 | **沒有 DNS 封包**，因為答案還在快取裡（看 Answer 的 TTL） |
| Ping 不存在的網址 | DNS 回應 RCODE = 3（No such name），ping 顯示找不到主機。Windows 可能還會再用 LLMNR、NBNS 在區網問一次 |
| 換一台 DNS 伺服器查同一個網址 | 回應時間不同，回答的 IP 也可能不同（大網站會依地區給不同 IP） |

常見公用 DNS：中華電信 `168.95.1.1`、Google `8.8.8.8`、Cloudflare `1.1.1.1`、Quad9 `9.9.9.9`、TWNIC Quad101 `101.101.101.101`。

### 7. 實用過濾

- `dns.qry.name == "www.wireshark.org"`：查某個網址的封包
- `dns.flags.response == 0`：只看查詢
- `dns.flags.rcode == 3`：找不到網域的回應
- `dns.time > 0.5`：回應超過 0.5 秒的慢查詢

## 遇到的問題與解法

- 第二次 ping 同一個網址時抓不到 DNS 封包，以為擷取出問題。其實是 Windows 有 DNS 快取，要先 `ipconfig /flushdns` 才看得到。

## 相關

- [[封包分析/03 Ping 與 ARP|Ping 與 ARP]]
- [[封包分析/05 FTP 與 TCP|FTP 與 TCP]]（對照 TCP 的可靠傳輸）
- [[網路基礎/04 IP TCP UDP|IP、TCP 與 UDP]]
