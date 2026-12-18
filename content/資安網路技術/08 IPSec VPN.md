---
title: IPSec VPN：總公司和分公司的加密隧道
date: 2026-12-18
tags:
  - 資安網路技術
  - Cisco
  - VPN
  - 資安
  - 網工班
draft: false
---

> 資安網路技術 Part 2 第 3 章，也是整門課的最後一塊。總公司和分公司都上得了網了，但兩邊之間的資料走在公開的網際網路上。IPSec VPN 在兩台路由器之間拉一條**加密隧道**，讓兩邊的私有網段像接在同一個內網一樣，而且路上的人看不懂、改不了、也冒充不了。

## 一、VPN 是什麼

VPN（Virtual Private Network）＝ 透過公開網路（網際網路或 MPLS），在私有網路之間建立的**加密連線**。

| 分類方式 | 種類 | 例子 |
| --- | --- | --- |
| 依 OSI 層 | Layer 2 VPN | 舊的 Frame Relay |
| | Layer 3 VPN | **IPSec VPN**、MPLS VPN |
| | Layer 7 VPN | SSL VPN（用瀏覽器就能連） |
| 依部署 | Site-to-Site（定點式） | 總公司 ↔ 分公司，路由器對路由器，**這門課的 Lab** |
| | Remote Access（移動式） | 員工在家用筆電連回公司（IPSec 或 SSL） |

## 二、IPSec 的三大資安特色

| 特色 | 保護什麼 | 用什麼做 |
| --- | --- | --- |
| **機密性**（Confidentiality） | 別人看不懂內容 | 對稱式加密：DES、3DES、**AES** |
| **完整性**（Integrity） | 內容沒被改過 | HMAC：MD5、SHA-1、**SHA-2** |
| **來源驗證**（Authentication） | 對方真的是對方 | 預先共用金鑰（PSK）或 RSA 數位憑證 |

再加上兩把關鍵工具：

- **對稱 vs 非對稱加密**：對稱（同一把鑰匙加解密，快，用來加密資料）；非對稱（公鑰／私鑰兩把，慢，用來做憑證和金鑰管理，例如 RSA）。
- **Diffie-Hellman 金鑰交換**：兩邊各自拿「自己的私鑰＋對方的公鑰」算出**同一把共用金鑰**，而這把金鑰本身從來沒在網路上傳過。

### HMAC 怎麼確認沒被改過

```mermaid
flowchart TB
  S["傳送端：訊息＋共用金鑰<br/>算出雜湊值（digest）"] -->|"訊息＋digest 一起送"| R["接收端：用同一把金鑰<br/>重新算一次 digest"]
  R --> C{"兩個 digest 一樣？"}
  C -->|"一樣"| OK["沒被竄改"]
  C -->|"不一樣"| NG["被竄改了，丟掉"]
```

## 三、AH 與 ESP

| | AH（IP 協定 51） | ESP（IP 協定 50） |
| --- | --- | --- |
| 加密 | ❌ | ✅ |
| 完整性 | ✅（連外層 IP 標頭一起保護） | ✅ |
| 來源驗證 | ✅ | ✅ |
| 實務 | 少用（而且跟 NAT 合不來） | **主流** |

**Tunnel mode**（Site-to-Site 用這個）：整個原始封包被加密包起來，外面再加一個**新的 IP 標頭**，來源和目的是隧道兩端路由器的公有 IP。路上的人只看得到「兩台路由器在傳東西」，看不到裡面是誰傳給誰。

```text
原始封包：  [ IP 標頭（私有 IP） | 資料 ]
ESP 隧道後：[ 新 IP 標頭（公有 IP） | ESP 標頭 | ███ 加密的原始封包 ███ | ESP 尾 | ESP 驗證 ]
```

## 四、建立隧道的五個步驟

```mermaid
flowchart TB
  S1["① 感興趣的流量<br/>crypto ACL 挑出<br/>要走 VPN 的封包"] --> S2["② IKE Phase 1<br/>驗證對方身分<br/>建立管理用的安全通道<br/>（ISAKMP SA）"]
  S2 --> S3["③ IKE Phase 2<br/>協商怎麼保護資料<br/>（transform set）<br/>建立 IPSec SA"]
  S3 --> S4["④ 加密傳輸<br/>資料走隧道"] --> S5["⑤ 隧道結束<br/>SA 時間或流量到期"]
```

- **IKE**（UDP 500）負責自動協商與交換金鑰。IKEv1 分兩個階段（Phase 1 有 main／aggressive mode，Phase 2 是 quick mode）；IKEv2 訊息更少、一次就建好。
- **SA**（Security Association，安全關係）是兩邊談好的約定：用什麼演算法、什麼金鑰、有效多久。有效期可以用**時間**或**傳輸量**計算，到期就重新協商。
- 封包**沒有**對到 crypto ACL 的，不走 VPN，就照一般方式（例如經過 NAT）明碼送去網際網路。

## 五、Lab 拓樸與設定

```mermaid
flowchart LR
  HQ["總公司內網<br/>10.1.0.0/16"] --- R1["R1<br/>公有 IP 203.0.113.2"]
  R1 ===|"IPSec 隧道（ESP）<br/>經過網際網路"| R6["R6 分公司<br/>公有 IP 198.51.100.2"]
  R6 --- BR["分公司內網<br/>10.6.0.0/24"]
```

（公有 IP 我換成文件用的範例位址。）設定六步：

```text
! 1. IKE Phase 1 政策
R1(config)# crypto isakmp policy 10
R1(config-isakmp)# encryption aes 256
R1(config-isakmp)# hash sha256
R1(config-isakmp)# authentication pre-share
R1(config-isakmp)# group 14                         ! Diffie-Hellman 群組
R1(config)# crypto isakmp key <預先共用金鑰> address 198.51.100.2

! 2. IKE Phase 2：transform set
R1(config)# crypto ipsec transform-set TS esp-aes 256 esp-sha256-hmac

! 3. crypto ACL：總公司 → 分公司的流量才走 VPN
R1(config)# access-list 110 permit ip 10.1.0.0 0.0.255.255 10.6.0.0 0.0.0.255

! 4. crypto map 把上面串起來
R1(config)# crypto map VPNMAP 10 ipsec-isakmp
R1(config-crypto-map)# set peer 198.51.100.2
R1(config-crypto-map)# set transform-set TS
R1(config-crypto-map)# match address 110

! 5. 套到對外介面
R1(config)# interface s0/1/1
R1(config-if)# crypto map VPNMAP
```

6. **介面 ACL 要放行 VPN 需要的流量**：UDP 500（IKE）、IP 協定 50（ESP）、51（AH）；中間有 NAT 時還要 UDP 4500（NAT-T）。

> R6 要做一份**鏡像**設定：peer 指向 R1，crypto ACL 的來源和目的對調，兩邊的 Phase 1 政策、transform set、預先共用金鑰都要一樣。另外，走 VPN 的流量要從 NAT 排除，不然會先被 NAT 換掉來源 IP，就對不到 crypto ACL 了。

## 六、檢查

| 指令 | 看什麼 |
| --- | --- |
| `show crypto isakmp policy` | Phase 1 政策 |
| `show crypto ipsec transform-set` | Phase 2 的 transform set |
| `show crypto map` | crypto map 內容、peer、套在哪個介面 |
| `show crypto isakmp sa` | Phase 1 有沒有建好（狀態 QM_IDLE 代表成功） |
| `show crypto ipsec sa` | Phase 2 的 SA，**加密／解密封包數**有沒有在增加 |

> 隧道是「有感興趣的流量才建立」的。測試時要從**內網對內網** ping（或在路由器上指定來源介面 ping），光從路由器本身 ping 對方公有 IP 不會觸發 VPN。

## 七、延伸：DMVPN

分公司一多，每兩點都要手動拉一條隧道會爆炸。**DMVPN** 用 hub-and-spoke（總部當中心）加上動態的 spoke-to-spoke 隧道解決：

- **mGRE**：一個 GRE 介面就能承載多條隧道。
- **NHRP**：總部當伺服器，記住每個分公司的公有 IP；分公司之間要直連時來問總部。
- **IPSec**：保護這些 GRE 隧道。

## 我的踩雷整理

- 隧道一直建不起來：兩邊 Phase 1 政策、預先共用金鑰或 transform set 不一致。
- `show crypto isakmp sa` 是空的：沒有感興趣的流量觸發，要從內網 ping 內網。
- Phase 1 成功、資料還是不通：crypto ACL 兩邊沒有鏡像對調，或 VPN 流量先被 NAT 換掉了。
- 中間的 ACL 把 UDP 500、ESP 擋掉，隧道永遠起不來。

## 自我檢測

1. Site-to-Site 和 Remote Access VPN 差在哪？
2. IPSec 的三大資安特色各靠什麼技術做到？
3. AH 和 ESP 哪個能加密？各是 IP 協定幾號？
4. IKE Phase 1 和 Phase 2 各在談什麼？
5. 防火牆要放行哪些流量，IPSec 才建得起來？
6. 為什麼只從路由器 ping 對方的公有 IP，不會啟動 VPN 隧道？

<details>
<summary>參考答案</summary>

1. Site-to-Site 是兩個固定地點的路由器之間；Remote Access 是個人裝置從任何地方連回公司。
2. 機密性靠對稱式加密（AES 等）；完整性靠 HMAC（SHA 等）；來源驗證靠預先共用金鑰或 RSA 憑證。
3. ESP 能加密；ESP 是 50、AH 是 51。
4. Phase 1 驗證對方身分、建立管理用的安全通道；Phase 2 協商怎麼保護資料、建立 IPSec SA。
5. UDP 500、IP 協定 50（和 51），有 NAT 時加 UDP 4500。
6. 那個封包對不到 crypto ACL（不是內網對內網），所以不算感興趣的流量。

</details>

## 相關

- [[資安網路技術/07 NAT 網路位址轉換|上一篇：NAT 網路位址轉換]]
- [[Kali Linux/04 密碼破解、弱點掃描與個人防護|Kali Linux：VPN 與個人防護]]
- [[主題/資安網路技術|資安網路技術主題頁]]
