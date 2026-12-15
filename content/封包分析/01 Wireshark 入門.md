---
title: Wireshark 入門：擷取封包前要知道的事
date: 2026-12-15
tags:
  - 網路
  - 封包分析
  - Wireshark
  - 網工班
draft: false
---

> 網路封包分析實務課程 DAY 1-1 的重點整理。系列筆記：[[封包分析/02 Wireshark 過濾語法|下一篇：Wireshark 過濾語法]]｜主題頁：[[主題/封包分析|封包分析]]

## 今天學了什麼

網路出問題時，訊號看不到也摸不到，只靠經驗猜很花時間。這門課用 **Wireshark** 把網路上真實流動的封包抓下來，對照 TCP/IP 的理論，看看實際運作和課本寫的差在哪裡，再用封包找出問題點。第一天先認識 Wireshark、能抓封包的網路架構，以及主畫面怎麼看。

## 重點整理

### 1. 課程目標

- 了解 TCP/IP 理論與實際運作的差異
- 會擷取封包，並能快速找到需要的封包
- 看懂封包裡的資訊，用來排除網路問題（Troubleshooting）

### 2. Wireshark 是什麼

- 前身是 **Ethereal**（1997～2006），2006 年改名為 Wireshark，是自由軟體（GPL 授權）。
- 能即時擷取乙太網路、Wi-Fi（802.11）、PPP、藍牙、USB 等介面的封包，可解析超過 3,000 種協定。
- 有圖形介面，也有指令工具：`tshark`（指令版 Wireshark）、`dumpcap`、`capinfos`、`editcap`、`mergecap` 等。
- 支援 Windows、Linux、macOS、BSD。Windows 上安裝時會一起裝 **Npcap**（抓封包的驅動），要抓 USB 才需要 **USBPcap**。

### 3. 其他封包工具

| 工具 | 特色 |
| --- | --- |
| tshark | Wireshark 的指令版，適合寫腳本、存檔 |
| tcpdump | Linux 伺服器上最常見的抓封包指令 |
| Microsoft Network Monitor／Message Analyzer | Windows 專用，已停止更新 |
| EtherApe | 圖形化顯示網路流量拓樸 |
| netsniff-ng | Linux 上的高效能封包工具組，直接從核心讀封包 |

### 4. 誰需要 Wireshark

- **網路學習者**：研究協定，印證 TCP/IP 理論
- **網路管理者**：查傳輸變慢、連不上等問題
- **資安工程師**：找不明連線、可疑的對內對外連線
- **程式開發者**：除錯 Client 和 Server 之間的資料交換

### 5. Wireshark 做不到的事

- **不是網管軟體**：不會幫你探測架構或修正設定。
- **不是破解軟體**：加密過的內容抓到還是亂碼。
- **不是入侵偵測系統**：不會主動警告資安問題。

這些都要靠自己的網路架構、TCP/IP、密碼學等知識去判斷。工具只是讓你「看得到」。

### 6. 在哪裡才抓得到封包

Wireshark 只抓得到「經過這張網卡」的封包。要分析別台電腦或整個網段，需要讓封包被複製到分析機：

| 方式 | 做法 | 優點 | 缺點 |
| --- | --- | --- | --- |
| 交換器鏡像埠（SPAN／Port Mirror） | 在交換器設定把指定 Port 或 VLAN 的封包複製一份 | 不用加設備、不用中斷被測端 | 交換器緩衝不足會掉封包；錯誤封包不會被複製 |
| 串接 Hub | 在被測端和交換器之間插一台 Hub | 簡單、不需要高階交換器 | 半雙工、速度低（10/100M）、接線時被測端會斷線 |
| 網路分流器（TAP） | 專用設備串在線路上，複製通過的封包 | 不改架構、不影響效能、可常態架設 | 要另外買設備；流量大時分析機要夠力 |

> 為什麼 Hub 抓得到？因為 Hub 是 L1 設備，會把訊號廣播給所有 Port；交換器會學 MAC 位址，只把封包送給目的地，所以一般情況下抓不到別人的封包。詳見 [[網路基礎/03 乙太網路|乙太網路]]。

### 7. 分析前要先會的基礎

- **網路設備**：Hub（L1）、Switch（L2 以上）、無線 AP、路由器、防火牆等。
- **OSI 與 TCP/IP 對照**：TCP/IP 四層是網路存取層（對應 OSI L1～L2）、網際網路層（L3）、傳輸層（L4）、應用層（L5～L7）。詳見 [[網路基礎/02 OSI 七層模型|OSI 七層模型]]。
- **兩種號碼別搞混**：
  - **Protocol Number** 在 IP 表頭，說明上層是誰：TCP = 6、UDP = 17、ICMP = 1。
  - **Port Number** 在 TCP／UDP 表頭，說明是哪個應用程式：DNS 53、DHCP 67／68、FTP 20／21、HTTP 80。
- **兩種位址別搞混**：IP 位址（L3，跨網路用）與 MAC 位址（L2，區網內用）。

### 8. Wireshark 主畫面

主畫面由上到下是：功能表、工具列、**顯示過濾列**、封包資訊區、狀態列。封包資訊區分成三塊：

1. **封包列表（Packet List）**：每列一個封包，欄位有 No.（順序）、Time（從開始擷取到這個封包的秒數）、Source、Destination、Protocol、Length、Info（摘要）。
2. **封包細節（Packet Details）**：點一個封包後，由下往上一層層拆開：
   - `Frame`：Wireshark 自己的紀錄（第幾個、多長、從哪張網卡抓的）
   - `Ethernet II`：來源與目的 MAC（L2）
   - `Internet Protocol Version 4`：來源與目的 IP（L3）
   - `Transmission Control Protocol`：Port、Seq、Ack、長度（L4）
   - `Hypertext Transfer Protocol` 等：應用層內容
3. **封包位元組（Packet Bytes）**：封包原始內容（16 進位）。在細節區點某個欄位，這裡會標出對應的位元組。

> Wireshark 會把 MAC 前 3 個位元組換成廠商名稱，例如 `HonHaiPr_1c:d8:c7`，一眼就能看出是哪家的網卡。

## 遇到的問題與解法

- 用 Wi-Fi 抓封包時，通常只看得到自己電腦的流量，別台手機的封包抓不到。這是正常的，要看別人的流量得用上面的鏡像埠、Hub 或 TAP 架構。
- 講義有幾處小筆誤：Microsoft Network Monitor 簡稱是 Netmon（不是 Metmon）；netsniff-ng 是指令列工具組，不是圖形介面工具。

## 相關

- [[封包分析/02 Wireshark 過濾語法|Wireshark 過濾語法]]
- [[網路基礎/02 OSI 七層模型|OSI 七層模型]]
- [[網路基礎/03 乙太網路|乙太網路]]
