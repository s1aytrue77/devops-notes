---
title: VLAN、Trunk 與 Inter-VLAN 路由
date: 2026-12-18
tags:
  - 資安網路技術
  - Cisco
  - VLAN
  - 網路
  - 網工班
draft: false
---

> 資安網路技術 Part 1 第 3 章，加上講義附件的 Lab 拓樸。把一台交換器「切」成好幾個部門的網路（VLAN），讓同部門跨交換器也能通（Trunk），再讓路由器幫不同部門互相轉送（單臂路由）。

## 一、為什麼要切 VLAN

不切的話，整間公司是一個大廣播網域：誰都看得到誰的廣播，一台中毒大家一起慢。VLAN 的好處：

- **安全**：不同部門預設互相看不到。
- **切割**：廣播只在自己的 VLAN 裡跑。
- **彈性**：同部門的人坐不同樓層，也能在同一個 VLAN。

> 記住這個等式：**一個 VLAN ＝ 一個廣播網域 ＝ 一個 IP 子網段**。

## 二、Lab 拓樸：公司總部

講義附件的拓樸，就是後面每一章一直在用的總部：

```mermaid
flowchart TB
  R1["R1 路由器（單臂路由）<br/>fa0/0.2 → VLAN 12<br/>fa0/0.3 → VLAN 13<br/>fa0/0.4 → VLAN 14<br/>fa0/0.99 → VLAN 99（native）"]
  R1 ---|"802.1Q Trunk"| S1
  S1["S1<br/>網管 10.1.99.101"] ===|"Trunk fa0/23-24"| S2["S2<br/>網管 10.1.99.102"]
  S1 --- A1["RD1（VLAN 12）"]
  S1 --- B1["Sales1（VLAN 13）"]
  S1 --- M["MgmtServer（VLAN 99）"]
  S2 --- A2["RD2（VLAN 12）"]
  S2 --- B2["Sales2（VLAN 13）"]
  S2 --- IT["IT（VLAN 14）"]
```

| VLAN | 部門 | 子網段 | 可用主機 | 閘道 | 接在哪些埠 |
| --- | --- | --- | --- | --- | --- |
| 12 | RD | 10.1.12.16/28 | .17～.30 | 10.1.12.30 | fa0/11-14 |
| 13 | Sales | 10.1.13.24/29 | .25～.30 | 10.1.13.30 | fa0/15-18 |
| 14 | IT | 10.1.14.64/27 | .65～.94 | 10.1.14.94 | fa0/19-20 |
| 99 | 網管 | 10.1.99.0/24 | .1～.254 | 10.1.99.254 | 交換器網管 IP、MgmtServer |

> 每個部門大小不同，所以子網段遮罩也不同（/28、/29、/27），這就是 [[網路基礎/05 VLAN 與子網路切割|VLSM]] 的實際用法。閘道習慣用該網段**最後一個可用位址**。

## 三、Trunk：一條線載很多個 VLAN

同一個 VLAN 跨兩台交換器時，交換器之間的線要能分辨「這個封包屬於哪個 VLAN」，所以在封包上加標籤（tag）：

| | ISL | 802.1Q |
| --- | --- | --- |
| 誰定的 | Cisco 私有 | IEEE 標準（現在都用這個） |
| 做法 | 整個訊框再包一層（26＋4 bytes） | 在訊框中間**插入 4 bytes 標籤** |
| VLAN 數 | 1024 | 12 bits → 4096 |

802.1Q 標籤裡有 TPID（`0x8100`）、優先權（PCP）和 12 bits 的 VLAN ID。

### Native VLAN

Trunk 上有一個 VLAN 的封包**不加標籤**，叫 native VLAN，預設是 VLAN 1。

- 兩端的 native VLAN **一定要一樣**，不一樣會出現 `%CDP-4-NATIVE_VLAN_MISMATCH`，兩個 VLAN 會被混成同一個廣播網域。
- 資安上，攻擊者可以利用「不加標籤」的特性跳到別的 VLAN（VLAN hopping），所以建議把 native VLAN 改成一個沒人用的 VLAN（這個 Lab 改成 99）。

## 四、VTP：自動同步 VLAN 清單

每台交換器的 VLAN 資料庫都要有那個 VLAN，才收得了那個 VLAN 的封包。交換器一多，手動建很麻煩，VTP 可以從一台同步到全部：

| 模式 | 能建立／修改 VLAN | 轉送通告 | 會被同步 | 存到 NVRAM |
| --- | --- | --- | --- | --- |
| Server（預設） | ✅（整個網域） | ✅ | ✅ | ✅ |
| Client | ❌ | ✅ | ✅ | ❌ |
| Transparent | ✅（只有自己） | ✅ | ❌ | ✅ |

- 通告只走 Trunk，每 5 分鐘或有變動時送出，用 revision 編號判斷誰比較新。
- **VTP Pruning**：沒有該 VLAN 成員的交換器，就不洪泛那個 VLAN 的廣播，省頻寬。

> VTP 很方便也很危險：一台 revision 比較大的交換器接進來，可能把整個網域的 VLAN 清掉。小型 Lab 常直接用 transparent。

## 五、設定 VLAN 四步驟

```mermaid
flowchart LR
  S1["① VTP<br/>（大型網路才需要）"] --> S2["② 開 Trunk 埠"] --> S3["③ 建立 VLAN"] --> S4["④ 把 access 埠<br/>指派給 VLAN"]
```

```text
! ① VTP（選用）
S1(config)# vtp domain <網域名稱>
S1(config)# vtp mode transparent

! ② Trunk（2960 只支援 802.1Q，不用指定封裝；3560 要先 encapsulation dot1q）
S1(config)# interface range fa0/23-24
S1(config-if-range)# switchport mode trunk
S1(config-if-range)# switchport trunk native vlan 99
S1(config-if-range)# switchport trunk allowed vlan 12,13,14,99

! ③ 建 VLAN
S1(config)# vlan 12
S1(config-vlan)# name RD
S1(config)# vlan 13
S1(config-vlan)# name Sales

! ④ 指派 access 埠
S1(config)# interface range fa0/11-14
S1(config-if-range)# switchport mode access
S1(config-if-range)# switchport access vlan 12
```

| 檢查 | 指令 |
| --- | --- |
| VLAN 清單和成員埠 | `show vlan brief` |
| 所有 Trunk 埠、native VLAN、允許的 VLAN | `show interfaces trunk` |
| 單一埠的模式 | `show interfaces fa0/24 switchport` |
| VTP 狀態 | `show vtp status` |

> 開成 Trunk 的埠會從 `show vlan brief` 消失，要用 `show interfaces trunk` 才看得到。VLAN 資料庫存在 `flash:vlan.dat`，要清乾淨得刪掉這個檔再 reload。

## 六、Inter-VLAN 路由：單臂路由

VLAN 之間是不同網段，一定要經過路由器。單臂路由（Router on a stick）只用路由器的**一個實體埠**，切成好幾個**子介面**，一個子介面對應一個 VLAN：

```mermaid
flowchart TB
  PC12["RD 電腦<br/>10.1.12.17<br/>GW 10.1.12.30"] -->|"VLAN 12"| SW["交換器"]
  SW ==>|"Trunk：封包帶著 tag 12"| R["R1 fa0/0.2<br/>收 tag 12"]
  R -->|"查路由表<br/>換成 tag 13"| R2["R1 fa0/0.3"]
  R2 ==>|"Trunk"| SW2["交換器"]
  SW2 -->|"VLAN 13"| PC13["Sales 電腦<br/>10.1.13.25"]
```

```text
R1(config)# interface fa0/0
R1(config-if)# no ip address           ! 實體埠本身不處理 IP
R1(config-if)# no shutdown
R1(config)# interface fa0/0.2
R1(config-subif)# encapsulation dot1q 12
R1(config-subif)# ip address 10.1.12.30 255.255.255.240
R1(config)# interface fa0/0.3
R1(config-subif)# encapsulation dot1q 13
R1(config-subif)# ip address 10.1.13.30 255.255.255.248
R1(config)# interface fa0/0.4
R1(config-subif)# encapsulation dot1q 14
R1(config-subif)# ip address 10.1.14.94 255.255.255.224
R1(config)# interface fa0/0.99
R1(config-subif)# encapsulation dot1q 99 native   ! 處理沒有 tag 的封包
R1(config-subif)# ip address 10.1.99.254 255.255.255.0
```

> 子介面編號（.2、.3）只是名字，真正決定處理哪個 VLAN 的是 `encapsulation dot1q <VLAN>`。交換器接路由器那個埠也要設成 Trunk。

## 我的踩雷整理

- `switchport access vlan 3` 被拒絕：那台交換器的 VLAN 資料庫裡還沒有 VLAN 3，要先建。
- 同 VLAN 跨交換器 ping 不通：中間的線沒設成 Trunk，或 Trunk 的 allowed vlan 沒包含它。
- 出現 native VLAN mismatch：兩端 `switchport trunk native vlan` 沒設成一樣。
- 不同 VLAN 互 ping 不通：電腦的 Gateway 沒設、或設錯；路由器子介面的 VLAN 編號打錯。
- 清了設定 VLAN 還在：VLAN 存在 `vlan.dat`，不在 startup-config。

## 自我檢測

1. 為什麼說一個 VLAN 等於一個廣播網域、也等於一個子網段？
2. 802.1Q 在訊框裡加了什麼？native VLAN 的封包有沒有加？
3. VTP 的 server、client、transparent 哪一個不會被別人同步？
4. VLAN 13 用 10.1.13.24/29，可用主機是哪幾個？閘道設多少？
5. 單臂路由的子介面上，哪一行指令決定它處理哪個 VLAN？

<details>
<summary>參考答案</summary>

1. 廣播只在同 VLAN 內傳；要到別的 VLAN 必須經過路由器，所以一個 VLAN 就是一個獨立網段。
2. 插入 4 bytes 標籤（TPID 0x8100、優先權、12 bits VLAN ID）；native VLAN 不加標籤。
3. Transparent。
4. 10.1.13.25～10.1.13.30；閘道 10.1.13.30。
5. `encapsulation dot1q <VLAN 編號>`。

</details>

## 相關

- [[資安網路技術/02 交換器運作與 Port Security|上一篇：交換器運作與 Port Security]]
- [[資安網路技術/04 路由基礎與靜態路由|下一篇：路由基礎與靜態路由]]
- [[網路基礎/05 VLAN 與子網路切割|VLAN 與子網路切割（網路概論）]]
- [[主題/資安網路技術|資安網路技術主題頁]]
