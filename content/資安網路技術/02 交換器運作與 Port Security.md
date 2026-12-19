---
title: 交換器運作與 Port Security
date: 2026-12-18
tags:
  - 資安網路技術
  - Cisco
  - 網路
  - 網工班
draft: false
---

> 資安網路技術 Part 1 第 2 章。搞懂二層交換器怎麼靠 MAC 位址轉送封包，再幫交換器設網管 IP，最後用 Port Security 鎖住「這個孔只能插這台電腦」。

## 一、Hub、Bridge、Switch、Router 差在哪

| 設備 | 工作層 | 碰撞網域 | 廣播網域 | 頻寬 |
| --- | --- | --- | --- | --- |
| Hub | L1 | 全部共用 1 個 | 1 個 | 大家共享 |
| Bridge | L2 | 每個埠 1 個 | 1 個 | 每段獨立（軟體做） |
| Switch | L2 | 每個埠 1 個 | 1 個（沒切 VLAN 時） | 每埠獨享（ASIC 硬體做） |
| Router | L3 | 每個埠 1 個 | **每個埠 1 個** | — |

> 一句話：**交換器切碰撞網域，路由器（和 VLAN）才切廣播網域**。

## 二、乙太網路訊框與 MAC

- 乙太訊框長度 64～1518 bytes，MTU 一般是 1500。MTU 太小會一直切片重組，設備 CPU 會飆高。
- EtherType 告訴對方裡面裝什麼：`0x0800` IPv4、`0x0806` ARP、`0x8100` 802.1Q（VLAN 標籤）、`0x86DD` IPv6。
- MAC 前 24 bits 是廠商代碼（OUI），同一個位址各系統寫法不同：Cisco `0000.0c43.2e08`、Linux `00:00:0c:43:2e:08`、Windows `00-00-0C-43-2E-08`。

## 三、交換器怎麼學 MAC、怎麼轉送

```mermaid
flowchart TB
  IN["收到一個訊框"] --> L["看<b>來源 MAC</b><br/>記到 MAC 表：這台在哪個埠"]
  L --> Q{"<b>目的 MAC</b><br/>在表裡嗎？"}
  Q -->|"有"| F["只從那個埠送出去"]
  Q -->|"沒有（或廣播 ffff.ffff.ffff）"| FL["從其他所有埠洪泛出去<br/>（進來的埠除外）"]
```

1. 剛開機 MAC 表是空的。
2. PC A 傳給 PC B：交換器記下「A 在 e1」，但不知道 B 在哪，只好**洪泛**。
3. PC B 回覆：交換器記下「B 在 e2」，而且查得到 A 在 e1，這次**只送 e1**。

> 兩台電腦來回各送一個封包，沿路所有交換器就都學到雙方的位置了。動態學到的 MAC 預設 300 秒沒更新就會老化刪掉。

```text
S1# show mac-address-table
S1# clear mac-address-table dynamic
```

## 四、交換器的網管 IP

二層交換器本身不路由，但要讓網管能遠端連進來，需要一個**網管 IP**，設在 VLAN 介面上：

```text
S1(config)# interface vlan 1
S1(config-if)# ip address 10.1.1.101 255.255.255.0
S1(config-if)# no shutdown
S1(config)# ip default-gateway 10.1.1.254   ! 沒設的話：封包過得去，但回不來
```

> 二層交換器同時只能有**一個**網管 IP。切 VLAN 之後，網管 IP 會搬到網管專用的 VLAN 99。

### 速度與雙工

埠預設自動協商。實務上路由器接交換器、交換器接交換器，最好兩端都**固定**速度和雙工，不然容易出現 `%CDP-4-DUPLEX_MISMATCH`（雙工不匹配，一邊全雙工一邊半雙工，速度會變很慢）。要先設 `speed` 再設 `duplex`。

```text
S1(config)# interface fa0/5
S1(config-if)# speed 100
S1(config-if)# duplex full
```

## 五、Port Security：這個孔只能插這台

防止有人隨便拔掉公司電腦、接自己的筆電或 AP 上網。

```mermaid
flowchart LR
  P["有人插上埠"] --> C{"來源 MAC<br/>在允許清單？<br/>數量沒超過？"}
  C -->|"是"| OK["正常轉送"]
  C -->|"否：違規"| V{"violation 模式"}
  V -->|"protect"| A1["丟封包，不記錄"]
  V -->|"restrict"| A2["丟封包，計數＋記 log"]
  V -->|"shutdown（預設）"| A3["整個埠 err-disabled"]
```

### 設定（手動指定 MAC）

```text
S1(config)# interface fa0/21
S1(config-if)# switchport mode access              ! 只能設在 access 埠
S1(config-if)# switchport port-security
S1(config-if)# switchport port-security maximum 1  ! 預設就是 1
S1(config-if)# switchport port-security violation shutdown
S1(config-if)# switchport port-security mac-address 00E0.B0A7.2673
```

### 設定（自動黏住第一台）

把上面的 `mac-address <MAC>` 換成 `mac-address sticky`：交換器會把第一台學到的 MAC 自動寫進 running-config，記得存檔。

| 指令 | 看什麼 |
| --- | --- |
| `show port-security` | 每個埠允許幾台、現在幾台、違規次數 |
| `show port-security interface fa0/11` | 該埠狀態（例如 `Secure-shutdown`）、最後一個來源 MAC |
| `show mac-address-table` | 被鎖的 MAC 會顯示 `STATIC` |

### 違規後怎麼救回來

埠會變成 `err-disabled`，拔掉陌生設備後要**手動重啟**：

```text
S1(config)# interface fa0/11
S1(config-if)# shutdown
S1(config-if)# no shutdown
```

## 我的踩雷整理

- Port Security 指令打不進去：埠還是預設的動態模式，要先 `switchport mode access`。
- 交換器網管 IP ping 得到同網段，跨網段 ping 不到：沒設 `ip default-gateway`。
- 換了一台電腦插同一個孔，整個埠就掛了：這就是 Port Security 在作用，要 `shutdown`／`no shutdown` 才會恢復。
- 用 sticky 學到 MAC，重開機又不見：忘了 `copy run start`。

## 自我檢測

1. 一台有 4 個埠的 Hub、Switch、Router，各有幾個碰撞網域、幾個廣播網域？
2. 交換器收到一個目的 MAC 不在表裡的訊框，會怎麼處理？
3. 交換器的網管 IP 設在哪裡？沒設 default gateway 會怎樣？
4. Port Security 的三種 violation 模式差在哪？預設是哪一種？
5. 埠被 err-disabled 了要怎麼恢復？

<details>
<summary>參考答案</summary>

1. Hub：1 碰撞／1 廣播；Switch：4 碰撞／1 廣播；Router：4 碰撞／4 廣播。
2. 從進來的埠以外的所有埠洪泛出去。
3. 設在 VLAN 介面（例如 `interface vlan 1`）；跨網段的封包回不來。
4. protect 只丟封包；restrict 丟封包並記錄；shutdown 直接關埠（預設）。
5. 進該介面 `shutdown` 再 `no shutdown`。

</details>

## 相關

- [[資安網路技術/01 Cisco IOS 基本操作與管理|上一篇：Cisco IOS 基本操作與管理]]
- [[資安網路技術/03 VLAN、Trunk 與 Inter-VLAN 路由|下一篇：VLAN、Trunk 與 Inter-VLAN 路由]]
- [[網路基礎/03 乙太網路|乙太網路（網路概論）]]
- [[主題/資安網路技術|資安網路技術主題頁]]
