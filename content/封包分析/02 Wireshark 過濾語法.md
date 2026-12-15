---
title: Wireshark 過濾語法
date: 2026-12-15
tags:
  - 封包分析
  - Wireshark
  - 網工班
draft: false
---

> 網路封包分析實務課程 DAY 1-1 的重點整理。系列筆記：[[封包分析/01 Wireshark 入門|上一篇：Wireshark 入門]]｜[[封包分析/03 Ping 與 ARP|下一篇：Ping 與 ARP]]｜主題頁：[[主題/封包分析|封包分析]]

## 今天學了什麼

抓個三五分鐘，封包就有上千上萬個，裡面混著系統背景服務、各種廣播、軟體的狀態交換。一個一個找太慢，所以要學會**過濾**：把注意力放在要分析的封包上，而不是花時間找封包。

## 重點整理

### 1. 兩種過濾

| | 擷取過濾（Capture Filter） | 顯示過濾（Display Filter） |
| --- | --- | --- |
| 什麼時候用 | 開始擷取**之前**設定 | 擷取**之後**再篩選 |
| 優點 | 只存需要的封包，省 CPU、記憶體、硬碟 | 封包都抓下來了，條件下錯可以重來 |
| 缺點 | 條件下錯就沒抓到，沒有重來的機會 | 封包量大時對電腦負擔重 |
| 語法 | BPF 語法（和 tcpdump 相同） | Wireshark 自己的欄位語法 |

初學建議以**顯示過濾**為主。兩種語法不一樣，不要混用：

| 想找的 | 擷取過濾 | 顯示過濾 |
| --- | --- | --- |
| 某台主機 | `host 192.168.2.1` | `ip.addr == 192.168.2.1` |
| 某個 Port | `port 53` | `tcp.port == 53 or udp.port == 53` |
| 某個網段 | `net 192.168.2.0/24` | `ip.addr == 192.168.2.0/24` |
| 排除 ARP | `not arp` | `not arp` |

### 2. 顯示過濾列的顏色

- **白色**：還沒輸入條件
- **綠色**：語法正確，可以套用
- **紅色**：語法錯誤或沒打完，不能套用

綠色只代表「語法」對，「邏輯」錯的話一樣會篩出空白或不對的結果。

### 3. 語法結構

```
協定.欄位.子欄位  比較運算子  值   [邏輯運算子  下一個條件 ...]
ip.addr            ==         192.168.2.1
```

**比較運算子**（英文和符號兩種寫法都可以）：

| 意義 | 英文 | 符號 |
| --- | --- | --- |
| 等於 | `eq` | `==` |
| 不等於 | `ne` | `!=` |
| 大於 | `gt` | `>` |
| 小於 | `lt` | `<` |
| 大於等於 | `ge` | `>=` |
| 小於等於 | `le` | `<=` |

**邏輯運算子**：

- 且：`and` 或 `&&`
- 或：`or` 或 `||`
- 互斥或：`xor` 或 `^^`
- 非：`not` 或 `!`

### 4. 講義的 17 個範例

講義範例環境：本機 `192.168.2.86`，Gateway `192.168.2.1`，網段 `192.168.2.0/24`。MAC 位址這裡用 `aa:bb:cc:dd:ee:ff` 代替。

| # | 要找的 | 過濾條件 |
| --- | --- | --- |
| 1 | ARP 封包 | `arp` |
| 2 | 排除 ARP | `not arp` |
| 3 | 排除 ARP 與 NBNS | `not arp and not nbns`（或 `!arp && !nbns`） |
| 4 | 只看 TCP | `tcp` |
| 5 | TCP 與 UDP | `tcp or udp` |
| 6 | HTTP | `http` 或 `tcp.port == 80` |
| 7 | DNS | `dns` 或 `udp.port == 53` |
| 8 | 跟 Gateway 有關的 | `ip.addr == 192.168.2.1` |
| 9 | 本網段的 IP 廣播 | `ip.addr == 192.168.2.255` |
| 10 | 跟自己有關但不是 HTTP | `ip.addr == 192.168.2.86 and not tcp.port == 80` |
| 11 | 加密網頁與一般網頁 | `tcp.port == 443 or tcp.port == 80` |
| 12 | 疑似用網頁大量上傳（單包超過 554 bytes） | `tcp.dstport == 80 and tcp.len > 554` |
| 13 | 跟自己 MAC 有關的 | `eth.addr == aa:bb:cc:dd:ee:ff` |
| 14 | 排除自己 MAC | `not eth.addr == aa:bb:cc:dd:ee:ff` 或 `!(eth.addr == aa:bb:cc:dd:ee:ff)` |
| 15 | 區網所有廣播 | `eth.addr == ff:ff:ff:ff:ff:ff` |
| 16 | 排除區網廣播 | `not eth.addr == ff:ff:ff:ff:ff:ff` |
| 17 | 某品牌的設備（看 MAC 前 3 碼廠商編號） | `eth.addr[0:3] == 00:ee:bd` |

> 範例 17 的原理：MAC 位址前 3 個位元組是廠商編號（OUI），後 3 個是流水號。一家廠商可能申請好幾個編號。

### 5. 課後練習 28 題（附自己的檢查）

| # | 題目 | 過濾條件 |
| --- | --- | --- |
| 1 | DNS 與 ICMP | `dns or icmp` |
| 2 | 過濾掉 IPv6 | `not ipv6` |
| 3 | 第 2000 個之前的 ICMP | `frame.number <= 2000 and icmp` |
| 4 | 沒有使用 IP 的封包 | `not ip and not ipv6` ✏️ |
| 5 | TCP Port 小於等於 100 | `tcp.port <= 100` |
| 6 | 來源 Port 大於等於 55555 | `tcp.srcport >= 55555` |
| 7 | ARP 查詢（排除回覆） | `arp.opcode == 1` |
| 8 | 跟自己 IP 無關的 UDP | `udp and not ip.addr == 192.168.2.86` |
| 9 | 自己網段發出的 | `ip.src == 192.168.2.0/24` |
| 10 | 自己發出的所有廣播 | `eth.src == aa:bb:cc:dd:ee:ff and (eth.dst == ff:ff:ff:ff:ff:ff or ip.dst == 192.168.2.255)` |
| 11 | 內部與外部之間的封包 | `ip and not (ip.src == 192.168.2.0/24 and ip.dst == 192.168.2.0/24)` ✏️ |
| 12 | 本機對外發出的 | `ip.src == 192.168.2.86 and not ip.dst == 192.168.2.0/24` |
| 13 | 本機送往 168.95.1.1 的 | `ip.src == 192.168.2.86 and ip.dst == 168.95.1.1` |
| 14 | UPnP（SSDP） | `udp.port == 1900` |
| 15 | 不是本機也不是 Gateway 發出的 | `not (eth.src == 本機MAC or eth.src == GatewayMAC)` |
| 16 | 非本網段機器發出的 ARP 查詢 | `arp.opcode == 1 and not arp.src.proto_ipv4 == 192.168.2.0/24` |
| 17 | 別人對我發起的 TCP 連線 | `ip.dst == 192.168.2.86 and tcp.flags.syn == 1 and tcp.flags.ack == 0` ✏️ |
| 18 | 對我中斷連線（RST） | `ip.dst == 192.168.2.86 and tcp.flags.reset == 1` |
| 19 | TTL 小於 2 | `ip.ttl < 2` |
| 20 | TCP 資料長度超過 1000 bytes | `tcp.len > 1000` ✏️ |
| 21 | TCP Window Size 介於 100 到 300 | `tcp.window_size >= 100 and tcp.window_size <= 300` |
| 22 | 送給本機且長度小於 64 bytes | `ip.dst == 192.168.2.86 and frame.len < 64` |
| 23 | 查詢 www.yahoo.com.tw 的 DNS | `dns.qry.name == "www.yahoo.com.tw"` |
| 24 | 本機有沒有開 TCP 服務 | `ip.src == 192.168.2.86 and tcp.flags.syn == 1 and tcp.flags.ack == 1` ✏️ |
| 25 | 網段內正在查詢的網址 | `ip.addr == 192.168.2.0/24 and dns.flags.response == 0` |
| 26 | 本機 DNS 查詢失敗 | `ip.addr == 192.168.2.86 and dns.flags.rcode != 0` ✏️ |
| 27 | 正在建立加密連線 | `tls.handshake.type == 1`（Client Hello） ✏️ |
| 28 | 網路芳鄰（NetBIOS／SMB） | `ip.addr == 192.168.2.0/24 and (tcp.port in {139 445} or udp.port in {137 138})` ✏️ |

✏️ 標記的是我跟講義參考答案不一樣的地方，理由寫在下面。

## 遇到的問題與解法

對照講義的參考答案時，發現幾題的條件和題目意思對不上，查過 Wireshark 欄位說明後更正：

- **第 4 題**：講義寫 `not eth.type == 0x0800`，這只排除了 IPv4，IPv6 封包還會出現。題目要「沒有使用 IP」，所以 IPv4、IPv6 都要排除。
- **第 11 題**：講義寫 `not (ip.dst == 192.168.2.86/24)`，只會留下「目的地在外面」的封包，外面傳進來的封包會被漏掉。正確做法是排除「來源和目的都在內網」的封包。
- **第 17 題**：講義寫 `ip.src == 本機`，方向反了。「別人對我發起」連線，SYN 封包的目的地才是我，而且只有 SYN、沒有 ACK。
- **第 20 題**：講義寫 `tcp.len > 1020 (header + data)`，但 `tcp.len` 本身就是**不含表頭**的資料長度，所以直接寫 `tcp.len > 1000`。
- **第 24 題**：講義用 `tcp.srcport < 1024`。只看 Port 號不夠準，因為服務也可能開在 1024 以上。本機回 SYN+ACK 才代表「真的有服務在聽、而且接受連線」。
- **第 26 題**：講義寫 `dns.flags == 0x8183`，這只會抓到「找不到網域（NXDOMAIN）」且旗標剛好是這個組合的回應。用 `dns.flags.rcode != 0` 可以抓到所有失敗的回應；只要找不存在的網域就用 `dns.flags.rcode == 3`。
- **第 27 題**：講義寫 `tcp.port == 443 and tcp.flags == 0x002`，只抓到 TCP 的 SYN，看不出是不是真的在加密。用 TLS 的 Client Hello 比較準。注意 HTTP/3 走 UDP 443（QUIC），要另外用 `quic` 過濾。
- **第 28 題**：講義的網段寫成 `192.168.0.0/24`，跟範例環境的 `192.168.2.0/24` 不一致。網路芳鄰除了 TCP 139／445，也會用 UDP 137／138。
- **範例 9** 的說明文字寫「列出與 Gateway 有關的封包」，應該是「列出本網段的廣播封包」，是複製上一題時留下的筆誤。

## 相關

- [[封包分析/01 Wireshark 入門|Wireshark 入門]]
- [[封包分析/03 Ping 與 ARP|Ping 與 ARP]]
- [[網路基礎/04 IP TCP UDP|IP、TCP 與 UDP]]
