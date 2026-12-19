---
title: Cisco IOS 基本操作與管理
date: 2026-12-18
tags:
  - 資安網路技術
  - Cisco
  - 網路
  - 網工班
draft: false
---

> 資安網路技術 Part 1 第 1 章。這門課用 Cisco 的路由器和交換器（實機＋Packet Tracer）把一間公司的網路從零蓋起來。第一步是學會「跟設備講話」：IOS 的操作模式、基本設定、存檔，還有設備壞了、密碼忘了怎麼救。

## 整門課在蓋什麼

整門課都圍繞同一張公司拓樸，一章加一層功能：

```mermaid
flowchart TB
  subgraph P1["Part 1 路由交換"]
    direction LR
    C1["Ch1 IOS"] --> C2["Ch2 Switch"] --> C3["Ch3 VLAN"] --> C4["Ch4 路由"] --> C5["Ch5 OSPF"]
  end
  subgraph P2["Part 2 網路資安"]
    direction LR
    A1["ACL 過濾"] --> A2["NAT 上網"] --> A3["IPSec VPN"]
  end
  P1 --> P2
```

## 一、操作模式

IOS 是 Cisco 設備的作業系統，所有設定都靠指令。最重要的是分清楚**現在在哪個模式**，看提示符號就知道：

```mermaid
flowchart TB
  U["User 模式<br/>Router&gt;<br/>只能看一點點"] -->|"enable"| P["特權模式<br/>Router#<br/>可以看全部、存檔"]
  P -->|"disable"| U
  P -->|"configure terminal"| G["全域設定模式<br/>Router(config)#"]
  G -->|"interface fa0/0"| I["介面設定<br/>(config-if)#"]
  G -->|"line vty 0 4"| L["線路設定<br/>(config-line)#"]
  G -->|"router ospf 1"| R["路由設定<br/>(config-router)#"]
  I -->|"exit 退一層"| G
  G -->|"end 或 Ctrl+Z"| P
```

| 提示符號 | 模式 | 能做什麼 |
| --- | --- | --- |
| `Router>` | User EXEC（privilege 1） | 有限的查看、ping |
| `Router#` | Privileged EXEC（privilege 15） | 看所有設定、存檔、debug |
| `Router(config)#` | 全域設定 | 改主機名稱、密碼、路由 |
| `(config-if)#`、`(config-subif)#`、`(config-line)#`、`(config-router)#` | 各子模式 | 設介面、子介面、連線、路由協定 |

> `show` 指令要在特權模式下打。在 `(config)#` 底下打 `show running-config` 會出現 `% Invalid input`。

## 二、操作技巧與錯誤訊息

- **`?` 隨時求助**：`Router#?` 列出可用指令；`clock set ?` 告訴你下一個參數要填什麼。
- **縮寫＋Tab**：`conf t` 就是 `configure terminal`；但不能縮到有歧義，`e` 會回 `% Ambiguous command`。
- **歷史指令**：`Ctrl+P`／上方向鍵叫出上一個指令。

| 錯誤訊息 | 意思 |
| --- | --- |
| `% Unknown command`（還跑去查 DNS） | 打錯字，IOS 以為是主機名稱 |
| `% Incomplete command` | 參數不夠，用 `?` 看還缺什麼 |
| `% Invalid input detected at '^' marker` | `^` 指的位置打錯 |
| `% Ambiguous command` | 縮寫太短，對到不只一個指令 |

> 打錯字時 IOS 會去查 DNS 卡很久，練習時先下 `no ip domain-lookup`。

## 三、基本設定

```text
Router(config)# hostname R1
R1(config)# no ip domain-lookup            ! 打錯字不要去查 DNS
R1(config)# line console 0
R1(config-line)# password <密碼>
R1(config-line)# login
R1(config-line)# logging synchronous       ! 系統訊息不要打斷正在打的指令
R1(config-line)# exec-timeout 0 0          ! 練習時不要自動登出
R1(config)# line vty 0 4                   ! 遠端 Telnet／SSH 用的線路
R1(config-line)# password <密碼>
R1(config-line)# login
R1(config)# enable secret <密碼>          ! 進特權模式的密碼（雜湊保存）
R1(config)# service password-encryption    ! 把其他明文密碼也打亂
```

| 密碼 | 保護什麼 |
| --- | --- |
| console | 用 console 線直接接設備 |
| vty | 遠端 Telnet／SSH 登入 |
| `enable password` | 進特權模式（明文，舊做法） |
| `enable secret` | 進特權模式（MD5 雜湊），**兩個同時存在時 secret 優先** |

> 考古題：要用 Telnet 連進交換器**並且改設定**，至少要有 **vty 密碼**和 **enable secret** 兩個。

## 四、running-config 與 startup-config

```mermaid
flowchart LR
  CMD["你打的指令"] --> RUN["running-config<br/>在 RAM，馬上生效<br/>斷電就消失"]
  RUN -->|"copy running-config startup-config<br/>（或 write memory）"| ST["startup-config<br/>在 NVRAM，開機時載入"]
  ST -->|"開機"| RUN
```

**改完一定要存檔**，不然重開機就回到上次存的樣子。

| 想做的事 | 指令 |
| --- | --- |
| 看現在的設定 | `show running-config` |
| 看開機用的設定 | `show startup-config` |
| 存檔 | `copy running-config startup-config` |
| 清空路由器設定 | `erase startup-config` → `reload`（問要不要存選 no） |
| 清空交換器設定 | 再加 `delete flash:vlan.dat`（VLAN 存在另一個檔） |

## 五、介面

介面名稱是「種類＋編號」，例如 `fa0/0`、`s0/0/1`、`g0/1`。新款模組化路由器是 `slot/hwic/port`。路由器介面**預設是關的**，要 `no shutdown`。

```text
R1(config)# interface fa0/0
R1(config-if)# ip address 10.1.99.254 255.255.255.0
R1(config-if)# no shutdown
R1# show ip interface brief        ! 一行看完所有介面的 IP 和狀態
```

| `show ip int brief` 的狀態 | 意思 | 先查什麼 |
| --- | --- | --- |
| up / up | 正常 | — |
| up / down | 線路通了但協定沒起來 | Serial 的 clock rate、兩端封裝 |
| down / down | 實體層有問題 | 線沒接、對方沒開機 |
| administratively down / down | 被 `shutdown` | 打 `no shutdown` |

### Serial 專線（實驗室模擬）

教室用 back-to-back 的 V.35 線模擬向電信業者租的專線。接 **DCE** 那端要負責提供時脈：

```text
R2(config)# interface s0/0/0
R2(config-if)# clock rate 128000    ! 只有 DCE 端要設，模擬 128K 專線
R2(config-if)# bandwidth 128        ! 兩端都設，單位 kbps，OSPF 算成本會用到
R2(config-if)# no shutdown
R2# show controllers serial 0/0/0   ! 看自己是 DCE 還是 DTE
```

> DCE 端忘了設 clock rate，介面就會卡在 **up/down**。

## 六、認識鄰居與遠端管理

- **CDP**（Cisco 私有協定）：自動發現直接相連的 Cisco 設備。`show cdp neighbors` 看鄰居名稱、型號、從哪個介面接過來；`show cdp neighbors detail` 還看得到對方 IP。
- **Telnet**：`telnet <IP>` 遠端登入；`Ctrl+Shift+6` 再按 `x` 暫時跳回來，`show sessions` 看自己連出去的、`show users` 看誰連進來，`resume`／`disconnect` 回去或關掉。
- **ping／traceroute**：連不上時先用 ping 測通不通，再用 trace 看斷在哪一跳。

> Telnet 是明文，正式環境要改用 SSH，Part 2 的 ACL 章會限制只有網管網段能連。

## 七、開機流程、備份與密碼復原

```mermaid
flowchart LR
  POST["POST 硬體自檢"] --> BOOT["ROM 載入 bootstrap"] --> IOS["從 Flash 載入 IOS<br/>（看 config register）"] --> CFG["從 NVRAM 載入 startup-config<br/>沒有就進 Setup 模式"]
```

| 元件 | 放什麼 |
| --- | --- |
| ROM | POST、bootstrap、ROMMON |
| Flash | IOS 映像檔（`show flash`） |
| NVRAM | startup-config、config register |
| RAM | 執行中的 IOS、running-config、路由表 |

- **config register** 預設 `0x2102`（正常開機讀 NVRAM），`show version` 最後一行看得到。
- **備份到 TFTP**：`copy running-config tftp`、`copy flash tftp`（備份 IOS）；升級 IOS 用 `copy tftp flash`，先 `show flash` 確認空間夠。

### 密碼忘了怎麼辦（路由器）

```mermaid
flowchart TB
  A["開機 60 秒內<br/>Ctrl+Break 進 ROMMON"] --> B["confreg 0x2142<br/>reset（開機略過 NVRAM）"] --> C["copy startup-config<br/>running-config 取回設定"] --> D["設新的 enable secret"] --> E["config-register 0x2102<br/>存檔、reload"]
```

> 密碼復原其實是**設一個新密碼**，不是找回舊的。最後一定要把 config register 改回 `0x2102`，不然每次開機都會略過設定。交換器（2950）則是按住 Mode 鍵開機，把 `config.text` 改名再改回來。

## 我的踩雷整理

- 在 `(config)#` 底下打 `show`，出現 `Invalid input`：要先 `end` 回特權模式（或在前面加 `do`）。
- 打錯指令卡住十幾秒：IOS 在查 DNS，加 `no ip domain-lookup`。
- 介面設好 IP 還是不通：忘了 `no shutdown`。
- Serial 一直 up/down：DCE 端沒設 `clock rate`。
- 重開機設定全不見：沒有 `copy run start`。

## 自我檢測

1. `Router>`、`Router#`、`Router(config-if)#` 各是什麼模式？怎麼從第一個走到第三個？
2. `enable password` 和 `enable secret` 同時設了，哪一個生效？
3. running-config 和 startup-config 各存在哪裡？哪個斷電會消失？
4. 介面顯示 `up / down` 和 `administratively down` 分別要先查什麼？
5. 密碼復原時 config register 要改成多少？做完為什麼要改回 `0x2102`？

<details>
<summary>參考答案</summary>

1. User EXEC、特權 EXEC、介面設定模式；`enable` → `configure terminal` → `interface ...`。
2. `enable secret`。
3. running-config 在 RAM（斷電消失），startup-config 在 NVRAM。
4. up/down 先查 clock rate、封裝等第二層設定；administratively down 是被關掉，下 `no shutdown`。
5. `0x2142`（開機略過 NVRAM 的設定）；不改回來的話，每次開機都會忽略存好的設定。

</details>

## 相關

- [[資安網路技術/02 交換器運作與 Port Security|下一篇：交換器運作與 Port Security]]
- [[主題/資安網路技術|資安網路技術主題頁]]
