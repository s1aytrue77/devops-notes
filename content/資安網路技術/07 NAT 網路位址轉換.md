---
title: NAT 網路位址轉換
date: 2026-12-18
tags:
  - 資安網路技術
  - Cisco
  - NAT
  - 網路
  - 網工班
draft: false
---

> 資安網路技術 Part 2 第 2 章。公司內部用的是私有 IP，網際網路上不認得。NAT 在出口路由器上把私有 IP 換成公有 IP，讓員工上得了網，也讓外面的人連得到公司的網站伺服器。

## 一、為什麼需要 NAT

私有 IP（RFC 1918）可以在每個組織內重複使用，但**不能直接出現在網際網路上**：

| Class | 私有 IP 範圍 |
| --- | --- |
| A | 10.0.0.0～10.255.255.255 |
| B | 172.16.0.0～172.31.255.255 |
| C | 192.168.0.0～192.168.255.255 |

NAT 就是負責「私有 ↔ 公有」的翻譯，順便讓外面看不到內部真正的位址。

## 二、四個名詞

站在出口路由器上看：

| 名詞 | 意思 | 例子 |
| --- | --- | --- |
| Inside Local | 內部主機**原本的**私有 IP | 10.1.12.17 |
| Inside Global | 內部主機**轉換後**在外面看到的公有 IP | 203.0.113.2 |
| Outside Global | 外部主機真正的公有 IP | 網站伺服器的 IP |
| Outside Local | 從內部看外部主機的位址（一般跟 Outside Global 相同） | 同上 |

```mermaid
flowchart LR
  PC["內部電腦<br/>來源：10.1.12.17<br/>（Inside Local）"] -->|"ip nat inside"| R["R1 出口路由器<br/>查 NAT 表、換來源 IP"]
  R -->|"ip nat outside<br/>來源變成 203.0.113.2<br/>（Inside Global）"| NET["網際網路上的網站"]
  NET -->|"回覆給 203.0.113.2"| R
  R -->|"換回 10.1.12.17"| PC
```

## 三、三種轉換方式（＋業界第四種）

| 方式 | 對應 | 用在哪 | 實用度 |
| --- | --- | --- | --- |
| **Static NAT** | 固定 1 對 1 | 伺服器（讓外面連得進來） | 實用的伺服器端轉址 |
| **Dynamic NAT** | 自動多對多（從公有 IP 池借） | 用戶端上網 | 不實用，公有 IP 不夠借 |
| **PAT**（NAT Overload） | 自動多對 1，靠**埠號**區分 | 用戶端上網 | **最常用**，家用路由器就是這個 |
| Port Forwarding | 公有 IP 的某個埠 → 內部某台的某個埠 | 伺服器 | 業界最常用的伺服器端轉址 |

> Linux 上把 PAT 叫做 **Masquerade**。[[Linux Server/01 課程架構與 pfSense 防火牆|pfSense 的 Port Forward]] 就是第四種。

## 四、設定步驟

不管哪一種，第一步都一樣：**標出哪邊是內、哪邊是外**。

```text
R1(config)# interface fa0/0.2
R1(config-subif)# ip nat inside          ! 內部 VLAN 子介面都要標
R1(config)# interface s0/1/1
R1(config-if)# ip nat outside            ! 接 ISP 的介面
```

### PAT（員工上網，最常用）

```mermaid
flowchart LR
  A["① 標 inside／outside"] --> B["② ACL 挑出<br/>要轉換的內部網段"] --> C["③ ip nat inside source<br/>list … interface … overload"]
```

```text
R1(config)# access-list 1 permit 10.1.0.0 0.0.255.255
R1(config)# ip nat inside source list 1 interface s0/1/1 overload
```

`overload` 就是 PAT：大家共用出口介面那一個公有 IP，路由器用不同的**來源埠號**記住每一條連線是誰的。

### Dynamic NAT（從 IP 池借）

```text
R1(config)# ip nat pool PUBPOOL 203.0.113.65 203.0.113.70 netmask 255.255.255.248
R1(config)# access-list 1 permit 10.1.0.0 0.0.255.255
R1(config)# ip nat inside source list 1 pool PUBPOOL
```

池子裡的 IP 借完了，後面的人就上不了網，這就是它「不實用」的原因。

### Static NAT（讓外面連到 DMZ 的網站）

```text
R1(config)# ip nat inside source static 172.16.100.102 203.0.113.80
```

外面的使用者打 `http://203.0.113.80` 可以連到 DMZ 的網站；直接打私有 IP `172.16.100.102` 則連不到（網際網路不認得私有 IP）。

## 五、檢查與除錯

| 指令 | 看什麼 |
| --- | --- |
| `show ip nat translations` | NAT 表：Inside Local ↔ Inside Global 的對應（PAT 會帶埠號） |
| `show ip nat statistics` | 轉換次數、哪些介面是 inside／outside |
| `clear ip nat translation *` | 清掉動態轉換紀錄 |
| `debug ip nat` | 即時看每個封包怎麼被轉換 |

## 我的踩雷整理

- 設好了還是上不了網：漏標 `ip nat inside` 或 `ip nat outside`，或兩個標反了。
- 只有某個部門上不了網：ACL 沒包含那個網段，或那個子介面沒標 inside。
- 用 Dynamic NAT 時，人一多後面的人就上不了網：池子的 IP 不夠，改用 PAT。
- 改了 NAT 設定但沒效果：舊的轉換紀錄還在，先 `clear ip nat translation *`。

## 自我檢測

1. Inside Local 和 Inside Global 各是什麼？
2. Static NAT、Dynamic NAT、PAT 分別是幾對幾？各用在哪？
3. PAT 只有一個公有 IP，怎麼分辨回來的封包是誰的？
4. 設定 NAT 一定要做的第一步是什麼？
5. 想讓外面連到公司 DMZ 的網站伺服器，該用哪一種？

<details>
<summary>參考答案</summary>

1. 內部主機原本的私有 IP；轉換後在外面看到的公有 IP。
2. Static 1 對 1（伺服器）；Dynamic 多對多（用戶端，不實用）；PAT 多對 1（用戶端上網，最常用）。
3. 用來源埠號，每條連線分配不同的埠。
4. 在介面上標 `ip nat inside`／`ip nat outside`。
5. Static NAT（或 Port Forwarding）。

</details>

## 相關

- [[資安網路技術/06 ACL 存取控制清單|上一篇：ACL 存取控制清單]]
- [[資安網路技術/08 IPSec VPN|下一篇：IPSec VPN]]
- [[Kali Linux/03 後門、漏洞與中間人攻擊|Kali Linux：NAT 觀念]]
- [[主題/資安網路技術|資安網路技術主題頁]]
