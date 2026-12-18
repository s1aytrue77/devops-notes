---
title: 動態路由：RIP 與 OSPF
date: 2026-12-18
tags:
  - 資安網路技術
  - Cisco
  - 路由
  - OSPF
  - 網工班
draft: false
---

> 資安網路技術 Part 1 第 5 章（講義最厚的一章）。路由器一多，靜態路由寫不完，就讓路由器自己互相交換路由。先用 RIPv2 看懂「距離向量」，再用 OSPF 看懂「鏈路狀態」，OSPF 是重點，也是業界最常用的 IGP。

## 一、兩種想法：問鄰居 vs 畫地圖

| | 距離向量（RIP） | 鏈路狀態（OSPF） |
| --- | --- | --- |
| 比喻 | 問隔壁鄰居「你到那裡要幾站」 | 每台都拿到**整張地圖**，自己算最短路 |
| 交換什麼 | 整份路由表，定期送給鄰居 | 只送自己直連介面的狀態（LSA），有變才送 |
| 收斂速度 | 慢 | 快 |
| 資源 | 省 | 吃記憶體和 CPU（三張表＋SPF 演算法） |
| Metric | Hop 數 | Cost（看頻寬） |

## 二、RIPv2（距離向量的代表）

- Metric 是 hop 數，**最多 15 跳**，16 就算到不了，所以只適合小網路。
- 每 30 秒把整份路由表送給鄰居。
- RIPv1 用廣播、不帶遮罩（classful）；**RIPv2 用多播 224.0.0.9、帶遮罩（classless，支援 VLSM）**。

```text
R1(config)# router rip
R1(config-router)# version 2
R1(config-router)# no auto-summary           ! 不要自動彙總成主網段
R1(config-router)# network 192.168.123.0     ! 只能寫「主網段」（Class A/B/C）
R1(config-router)# network 10.0.0.0
R1(config-router)# passive-interface default  ! 先全部不送路由更新
R1(config-router)# no passive-interface s0/0/0
R1(config-router)# no passive-interface s0/0/1
```

> **passive-interface**：連電腦的那些介面（例如 VLAN 子介面）旁邊沒有路由器，送路由更新只是浪費頻寬，還會洩漏路由資訊。介面很多時，用 `passive-interface default` 再逐一打開比較快。

## 三、OSPF 怎麼運作（四個階段）

```mermaid
flowchart LR
  A["① 交換 hello<br/>建立<b>鄰居表</b><br/>show ip ospf neighbor"] --> B["② 交換 LSA<br/>建立<b>拓樸資料庫</b>（LSDB）<br/>show ip ospf database"]
  B --> C["③ 以自己為根<br/>跑 <b>SPF 演算法</b><br/>算出到每個網段的最小成本"]
  C --> D["④ 把最佳路徑寫進<br/><b>路由表</b><br/>show ip route"]
```

- 同一個 Area 裡，每台路由器的 **LSDB 一模一樣**（同一張地圖）。
- 但每台都把「自己」當根來算，所以**每台的路由表不一樣**。
- 鄰居要到 **FULL** 狀態才代表地圖同步完成；只停在 2-Way 表示只做完第一階段。

### 鄰居建不起來？先對這張表

| 兩邊必須**相同** | 兩邊必須**不同** |
| --- | --- |
| Area ID | Router ID |
| Hello／Dead timer | 介面 IP |
| 認證密碼 | |
| Stub area 旗標 | |
| 子網段與遮罩 | |

## 四、OSPF 設定

```text
R1(config)# router ospf 1                       ! process ID 只在本機有意義，兩邊可以不同
R1(config-router)# router-id 192.168.99.1
R1(config-router)# network 192.168.123.1 0.0.0.0 area 0
R1(config-router)# network 192.168.123.5 0.0.0.0 area 0
R1(config-router)# network 10.0.0.0 0.255.255.255 area 0
R1(config-router)# passive-interface default
R1(config-router)# no passive-interface s0/0/0
R1(config-router)# no passive-interface s0/0/1
```

`network` 指令的意思是「**IP 符合這個條件的直連介面，就啟動 OSPF**」，條件用萬用遮罩（wildcard，0＝要比對、1＝不管）來寫：

| 寫法 | 例子 | 比對幾 bits | 特色 |
| --- | --- | --- | --- |
| 主網段 | `network 10.0.0.0 0.255.255.255 area 0` | 前 8 | 一行開一大片 |
| 子網段 | `network 10.64.0.64 0.0.0.15 area 0` | 前 28 | 考試最常考（VLSM 要會算萬用遮罩） |
| 介面 IP | `network 10.64.0.65 0.0.0.0 area 0` | 全部 32 | **業界最常用**，最精確 |
| 全部 | `network 0.0.0.0 255.255.255.255 area 0` | 0 | 特例：所有介面都開 |

> 萬用遮罩＝ 255.255.255.255 減掉子網路遮罩。/28 是 255.255.255.240，萬用遮罩就是 0.0.0.15。

### Router ID

每台 OSPF 路由器都要有一個獨一無二的 Router ID，選法優先順序：

1. 手動設定 `router-id`（最優先，Lab 用 `192.168.99.X`）
2. loopback 介面中最大的 IP
3. 實體介面中最大的 IP

> Router ID 是在 OSPF 啟動那一刻選的。之後改了要 `clear ip ospf process`（或重開機）才會生效，鄰居會先斷再重新建立。

### Cost 與頻寬

```text
OSPF Cost ＝ 參考頻寬（預設 100 Mbps）÷ 介面頻寬
```

| 介面 | 頻寬 | Cost |
| --- | --- | --- |
| FastEthernet | 100 Mbps | 1 |
| Ethernet | 10 Mbps | 10 |
| Serial 128K | 128 kbps | 781 |
| Serial 64K | 64 kbps | 1562 |

- Serial 介面要記得 `bandwidth 128`（單位 kbps），OSPF 才算得出正確的 Cost；否則它用預設值，選出來的路會不對。
- 現在有 Gigabit 以上的介面，預設參考頻寬 100M 會讓它們 Cost 都是 1，可以用 `auto-cost reference-bandwidth` 調大，**每台都要調成一樣**。

## 五、DR／BDR 與多區域

- **點對點**（Serial）：不選 DR，鄰居直接建立。
- **多路存取**（乙太網路）：先選一個 **DR**（代表）和 **BDR**（備援），其他路由器只跟 DR／BDR 交換 LSA，避免兩兩互傳。優先權（priority）最高的當 DR，平手就比 Router ID。

```mermaid
flowchart LR
  subgraph A0["Area 0（骨幹）"]
    R1["R1"] --- R2["R2"]
    R1 --- R3["R3"]
  end
  R2 --- A2["Area 2"]
  R3 --- A3["Area 3"]
```

- 網路大了切成多個 Area，**所有 Area 都要接到 Area 0**。
- 跨在兩個 Area 之間的路由器叫 **ABR**；接到外部（例如另一種路由協定或網際網路）的叫 **ASBR**。
- Cisco 建議一個 Area 不要超過約 50 台路由器。好處是地圖變小、某區有變動不會影響全部。

## 六、常用檢查指令

| 指令 | 看什麼 |
| --- | --- |
| `show ip protocols` | 跑哪些路由協定、Router ID、哪些介面 passive |
| `show ip ospf neighbor` | 鄰居是誰、狀態（要 FULL） |
| `show ip ospf database` | LSDB（整張地圖） |
| `show ip ospf interface s0/0/0` | 介面的 Area、Cost、網路類型、DR／BDR |
| `show ip route ospf` | 只看 OSPF 學到的路（`O`、跨區是 `O IA`） |
| `debug ip ospf adj` | 看鄰居建立過程（用完記得 `undebug all`） |

> debug 只適合短時間除錯，不要拿來長期監控，會吃 CPU。

## 我的踩雷整理

- 鄰居一直建不起來：兩邊 Area 不同、或某一邊介面被 passive 掉了。
- 改了 router-id 沒變：要 `clear ip ospf process`。
- 明明 128K 比 64K 快，OSPF 卻走 64K：Serial 沒設 `bandwidth`，Cost 算錯。
- RIP 的 `network` 寫成子網段（例如 10.1.12.0）：RIP 只吃主網段。
- 以為設成 passive 的介面網段就不會被宣告：其實會照樣宣告，passive 只是不從那個介面送 hello 和路由更新。

## 自我檢測

1. 距離向量和鏈路狀態最大的差別是什麼？
2. RIP 最多幾跳？RIPv1 和 v2 差在哪？
3. OSPF 運作的四個階段依序是什麼？各看哪個 show 指令？
4. 為什麼同一個 Area 的 LSDB 一樣，路由表卻不一樣？
5. `network 10.1.12.16 0.0.0.15 area 0` 會比對到哪些 IP？
6. Router ID 的選擇優先順序？

<details>
<summary>參考答案</summary>

1. 距離向量只聽鄰居轉述（交換路由表）；鏈路狀態每台都有完整拓樸，自己算最短路。
2. 15 跳；v1 廣播、不帶遮罩，v2 多播 224.0.0.9、帶遮罩支援 VLSM。
3. hello 建鄰居（`show ip ospf neighbor`）→ 交換 LSA 建 LSDB（`show ip ospf database`）→ SPF 計算 → 寫進路由表（`show ip route`）。
4. 地圖相同，但每台都以自己為根計算，起點不同。
5. 10.1.12.16～10.1.12.31（前 28 bits 相同）。
6. 手動 router-id ＞ 最大的 loopback IP ＞ 最大的實體介面 IP。

</details>

## 相關

- [[資安網路技術/04 路由基礎與靜態路由|上一篇：路由基礎與靜態路由]]
- [[資安網路技術/06 ACL 存取控制清單|下一篇（Part 2）：ACL 存取控制清單]]
- [[主題/資安網路技術|資安網路技術主題頁]]
