---
title: HTTP：看懂網頁的要求與回應
date: 2026-12-15
tags:
  - 網路
  - 封包分析
  - Wireshark
  - TCP-IP
  - 網工班
draft: false
---

> 網路封包分析實務課程 DAY 2-1 Part 2 的重點整理。系列筆記：[[封包分析/05 FTP 與 TCP|上一篇：FTP 與 TCP]]｜[[封包分析/07 封包實作與網路倫理|下一篇：封包實作與網路倫理]]｜主題頁：[[主題/封包分析|封包分析]]

## 今天學了什麼

打開一個網頁，背後其實串起了前面學過的所有東西：ARP 找 Gateway、DNS 查網址、TCP 三次交握，最後才是 **HTTP** 的要求與回應。這堂用瀏覽器開一個沒有加密的測試網站，在 Wireshark 裡看完整流程，也比較了 HTTP 和 HTTPS。

## 重點整理

### 1. HTTP 是什麼

- HyperText Transfer Protocol，1990 年由歐洲核子研究組織（CERN）公開，是現在最普遍的資料交換方式。
- 一種「要求（Request）→ 回覆（Response）」的方式，主從架構。
- 伺服器預設 **TCP 80**，用戶端用 1024 以上的隨機 Port。

**特性**：

- **明文**傳輸，沒有加密
- 本身沒有存取驗證機制
- **無狀態（Stateless）**：伺服器不記得你是誰，所以才需要 Cookie、Session
- 靠 TCP 確保資料完整
- 可搭配 PHP、ASP、Java 等做動態網頁
- 可搭配 TLS 加密，變成 HTTPS

### 2. 實驗流程

1. `ipconfig /flushdns` 清除 DNS 快取。
2. 開始擷取，用瀏覽器（建議無痕模式，減少外掛干擾）開測試網站。
3. 看到網頁後關掉分頁，停止擷取。
4. 過濾 `dns or http or tcp.port == 80`，依序會看到：DNS 查詢 → TCP 三次交握 → HTTP GET → HTTP 200 OK → TCP 結束。

在封包上按右鍵選 **Follow → HTTP Stream**，可以把整段要求和回應組回文字來看，非常好用。

### 3. HTTP 版本

| 版本 | 年份 | 重點 |
| --- | --- | --- |
| HTTP/0.9 | 1991 | 只有 GET，只能傳 HTML |
| HTTP/1.0 | 1996 | 加入表頭、MIME、狀態碼，方法有 GET、HEAD、POST |
| HTTP/1.1 | 1997／1999 | 持久連線（Keep-alive）、快取控制、管線化，方法擴充到 8 種 |
| HTTP/2 | 2015 | 源自 Google SPDY，二進位格式、表頭壓縮（HPACK）、一條連線多工 |
| HTTP/3 | 2022 | 改用 **QUIC**，跑在 **UDP 443** 上，內建 TLS 1.3 |

### 4. 請求方法（Methods）

| 方法 | 用途 |
| --- | --- |
| GET | 取得資源（最常用） |
| HEAD | 跟 GET 一樣，但只回表頭不回內容 |
| POST | 送出資料、新增資料（例如表單） |
| PUT | 上傳或取代指定資源 |
| DELETE | 刪除資源 |
| OPTIONS | 詢問伺服器支援哪些方法 |
| TRACE | 回傳收到的要求，用於測試 |
| CONNECT | 透過 Proxy 建立通道（例如 HTTPS 走 Proxy） |
| PATCH | 修改資源的一部分（2010 年 RFC 5789 才加入） |

### 5. 狀態碼

| 開頭 | 意思 | 常見例子 |
| --- | --- | --- |
| 1xx | 訊息 | 100 Continue |
| 2xx | 成功 | 200 OK |
| 3xx | 重新導向 | 301 永久搬家、302 暫時搬家、304 沒有修改（用快取） |
| 4xx | 用戶端錯誤 | 400 要求格式錯、401 需要登入、403 禁止存取、404 找不到 |
| 5xx | 伺服器錯誤 | 500 伺服器內部錯誤、502 閘道錯誤、503 服務暫停、504 閘道逾時 |

### 6. HTTP 訊息的格式

不管要求或回應，都是四個部分：**起始行 → 表頭欄位 → 空行 → 訊息本體（可有可無）**。

**要求範例**：

```http
GET / HTTP/1.1
Host: www.example.com
Connection: keep-alive
User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) ...
Accept: text/html,application/xhtml+xml,...
Accept-Encoding: gzip, deflate
Accept-Language: zh-TW,zh;q=0.9

```

**回應範例**：

```http
HTTP/1.1 302 Found
Location: http://www.example.com.tw/
Content-Type: text/html; charset=UTF-8
Content-Length: 272

<HTML>...The document has moved...</HTML>
```

常見表頭：`Host`（要哪個網站，一台伺服器可放很多網站）、`User-Agent`（瀏覽器與系統）、`Content-Type`（內容格式）、`Content-Length`（內容長度）、`Connection`（要不要保持連線）。

### 7. 課後練習

| 情境 | 觀察 |
| --- | --- |
| 短時間內按 F5 重新整理 | 瀏覽器會帶 `If-Modified-Since` 或 `If-None-Match`，伺服器若沒變就回 **304 Not Modified**，不重傳內容；也可能完全沒有 DNS 封包（快取） |
| GET 與 POST 比較 | GET 的參數在網址上（`?name=value`），POST 的資料在訊息本體。兩者在 HTTP 下**都是明文**，POST 只是不顯示在網址列而已 |
| 連 HTTPS 網站 | 封包只看得到 TLS 交握，內容是加密的 `Application Data`。但從 Client Hello 的 **SNI** 欄位還是看得到要連哪個網址 |
| 故意用 http:// 連 HTTPS 網站 | 伺服器回 301 或 307，把你導向 https:// |

### 8. 實用過濾

- `http.request.method == "GET"`：只看 GET
- `http.response.code == 404`：找不到的頁面
- `http.host contains "example"`：連到某網站的要求
- `tls.handshake.extensions_server_name`：看 HTTPS 連到哪些網站

## 遇到的問題與解法

- 講義寫 HTTP 用「TCP 80、UDP 80」。HTTP/1.1 和 HTTP/2 都是 TCP；HTTP/3 才用 UDP，而且一般是 **UDP 443**，不是 80。
- 講義寫 HTTP/3 是「2013、2018」，這是 QUIC 開發和改名為 HTTP/3 的時間，正式標準是 2022 年的 RFC 9114。

## 相關

- [[封包分析/05 FTP 與 TCP|FTP 與 TCP]]（TCP 交握）
- [[封包分析/04 DNS 與 UDP|DNS 與 UDP]]
- [[網路基礎/04 IP TCP UDP|IP、TCP 與 UDP]]
