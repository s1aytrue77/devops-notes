---
title: Ping 與 ARP：從封包看 ICMP
date: 2026-12-15
tags:
  - 網路
  - 封包分析
  - Wireshark
  - TCP-IP
  - 網工班
draft: false
---

> 網路封包分析實務課程 DAY 1-2 Part 1 的重點整理。系列筆記：[[封包分析/02 Wireshark 過濾語法|上一篇：Wireshark 過濾語法]]｜[[封包分析/04 DNS 與 UDP|下一篇：DNS 與 UDP]]｜主題頁：[[主題/封包分析|封包分析]]

## 今天學了什麼

`ping` 是大家最常用的網路指令，但通了、不通到底代表什麼？這堂用 Wireshark 邊 ping 邊抓封包，看 ICMP 的「問」與「答」，也發現在區網裡 ping 之前，電腦會先用 **ARP** 問「這個 IP 的 MAC 是誰」。

## 重點整理

### 1. Ping 是什麼

- 網路的基本診斷工具，用的是 **ICMP** 協定（IP 表頭裡 Protocol = 1）。
- 主要看兩個數字：**回應時間**（判斷速度、壅塞）和 **TTL**（推測對方系統、經過幾個路由器）。
- 各作業系統都有 ping，但參數和預設行為不同。例如 Windows 預設送 4 次、每次 32 bytes 資料，內容是固定的 `abcdefghijklmnopqrstuvw...`。

### 2. 一次 ping 的封包

| 方向 | ICMP Type | 意思 |
| --- | --- | --- |
| 本機 → 對方 | 8 | Echo Request（請回應） |
| 對方 → 本機 | 0 | Echo Reply（我在） |

用 `icmp` 過濾就能看到一問一答成對出現，兩個封包的時間差就是回應時間。

### 3. 封裝：一個 ping 封包長什麼樣

```
Ethernet II 表頭 { IP 表頭 ( ICMP 表頭 : 資料 ) }
      L2              L3        L3
```

ICMP 雖然有自己的表頭，但它是被裝在 IP 裡面的，一般把它歸在 L3。

**乙太網路訊框（Ethernet II）**

| 欄位 | 長度 | 說明 |
| --- | --- | --- |
| Preamble＋SFD | 7＋1 bytes | 同步訊號，Wireshark 看不到 |
| 目的 MAC | 6 bytes | |
| 來源 MAC | 6 bytes | |
| Type | 2 bytes | 上層協定：`0x0800` = IPv4、`0x0806` = ARP、`0x86DD` = IPv6 |
| Data | 46～1500 bytes | |
| FCS | 4 bytes | 錯誤檢查，網卡通常會先拿掉 |

**IP 表頭**常看的欄位：Version、Total Length、TTL、Protocol（1 = ICMP、6 = TCP、17 = UDP）、來源 IP、目的 IP。

**ICMP 表頭**：Type、Code、Checksum、Identifier、Sequence Number，後面接資料。同一次 ping 的 Request 和 Reply，Identifier 與 Sequence Number 會一樣，靠它配對。

### 4. Ping 同網段的電腦：多了 ARP

兩台電腦要溝通，要知道對方的位址：

- **跨網路靠 IP**（公有 IP／私有 IP）
- **區網內靠 MAC**（廠商編號＋流水號）

所以 ping 同網段的電腦前，電腦會先查 ARP 快取表。沒有的話就廣播 ARP 問一次。實驗步驟：

1. 用系統管理員開命令提示字元，`arp -a` 看快取表。
2. `arp -d` 清除快取。
3. 開始擷取，再 `ping` 同網段的電腦。
4. 過濾 `arp or icmp`，會看到：

| 順序 | 協定 | 內容 |
| --- | --- | --- |
| 1 | ARP Request（opcode 1） | 廣播：「誰是 192.168.2.9？請告訴 192.168.2.86」 |
| 2 | ARP Reply（opcode 2） | 單播：「192.168.2.9 在 xx:xx:xx:xx:xx:xx」 |
| 3 之後 | ICMP | Echo Request／Reply |

**ARP 表頭**：Hardware Type、Protocol Type、HAL（硬體位址長度，6）、PAL（協定位址長度，4）、Operation Code（1 查詢、2 回覆），以及傳送端和目標的 MAC、IP。ARP 直接裝在乙太網路訊框裡，沒有 IP 表頭。

### 5. 課後練習：四種 ping 的結果

講義範例環境：本機 `192.168.2.86/24`，Gateway `192.168.2.1`。

| 情境 | 指令畫面 | 封包裡看到什麼 |
| --- | --- | --- |
| Ping 同網段不存在的 IP（192.168.2.222） | 「回覆自 192.168.2.86：目的地主機無法連線」 | 只有一直沒人回的 **ARP 查詢**，沒有任何 ICMP 送出去。訊息是本機自己產生的，所以統計會顯示「已收到 4」，但其實沒通 |
| Ping 不同網段不存在的 IP（192.168.222.222） | 「要求等候逾時」 | 封包送給 Gateway 的 MAC，有 ICMP Request，但沒有 Reply |
| Ping 自己的 IP | 有回應，TTL=128 | 網卡上抓不到封包，因為作業系統在內部就處理掉了 |
| Ping 127.0.0.1 | 有回應，TTL=128 | 一樣抓不到。要看的話得用 Npcap 的 Loopback 介面擷取 |

> 結論：ping 有「回覆」不一定代表通了，要看是**誰**回的。ping 自己通了，只代表 TCP/IP 堆疊正常，不代表網卡或線路沒問題。

### 6. 從 TTL 推測對方

不同系統的 TTL 起始值不同，常見的是 Windows 128、Linux 和 macOS 64、很多網路設備 255。收到的 TTL 是起始值減掉經過的路由器數。例如收到 TTL=45，對方很可能是起始 64、經過了 19 個路由器（只是推測，不是絕對）。

## 遇到的問題與解法

- Ping 不存在的同網段 IP 時，統計顯示「0% 遺失」，一開始以為通了。抓封包才發現根本沒有 ICMP 出去，只有 ARP 問不到人。
- 講義的封裝圖把最後的 FCS 寫成 CFS，是筆誤。
- 講義在比較 Ethernet II 和 IEEE 802.3 時，802.3 的 Length 欄位舉例寫 `0x0600`。依 IEEE 802.3 規定，這兩個位元組小於等於 1500（`0x05DC`）才是長度，大於等於 1536（`0x0600`）就會被當成 Type。所以 `0x0600` 不是合法的長度值，現在網路上幾乎都是 Ethernet II，看 Type 欄位就好。

## 相關

- [[封包分析/04 DNS 與 UDP|DNS 與 UDP]]
- [[網路基礎/03 乙太網路|乙太網路]]（ARP、MAC 位址）
- [[網路基礎/04 IP TCP UDP|IP、TCP 與 UDP]]（Ping、TTL）
