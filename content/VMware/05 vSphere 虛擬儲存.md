---
title: vSphere 虛擬儲存：Datastore 與 iSCSI
date: 2026-10-16
tags:
  - VMware
  - 虛擬化
  - 儲存
  - 網工班
draft: false
---

> vSphere 的**儲存資源池**。這篇的核心只有一句話：**VM 的檔案要放在「共享儲存」上，vMotion／HA／DRS／FT 這些高級功能才玩得起來**。其餘的 SAN／NAS／iSCSI／Datastore 都是在回答「共享儲存怎麼做出來」。

## 關鍵觀念：為什麼要共享儲存

ESXi 和 VM 檔案可以放在不同地方，組合出不同結果。重點不是 ESXi 裝哪，而是 **VM 檔案在不在「多台 ESXi 都存取得到」的共享儲存上**：

| VM 檔案放哪 | vMotion／HA／DRS／FT |
| --- | --- |
| 本機 SCSI 硬碟（非共享） | ❌ 只能綁在這台 ESXi |
| **SAN／共享儲存** | ✅ 多台 ESXi 都能接手 |

> 課堂用「六種情況」反覆演示這件事：ESXi 可以裝在本機硬碟、SAN、USB/SD 卡，甚至用 Auto Deploy 載進記憶體（Diskless）；但只要 **VM 檔案落在共享儲存**，高級功能就成立。（註：vSphere 5.1 之後，單純 vMotion 已免除共享儲存的硬條件。）

## SAN vs NAS vs DAS

```mermaid
flowchart LR
  subgraph BLK["區塊層級 Block-level"]
    SAN["SAN<br/>給「硬碟區塊」"]
  end
  subgraph FIL["檔案層級 File-level"]
    NAS["NAS<br/>給「共用資料夾」"]
  end
  SAN -->|"FC / iSCSI"| ESXi["ESXi"]
  NAS -->|"NFS / CIFS"| ESXi
  DAS["DAS 直接接在機器上"] --> ESXi
```

| 類型 | 協定 | 提供的東西 | 傳輸單位 |
| --- | --- | --- | --- |
| **SAN** | FC SAN（光纖）／iSCSI SAN | 網路硬碟（LUN） | 區塊（Block-level） |
| **NAS** | NFS、CIFS | 共用資料夾（`\\server\share`） | 檔案（File-level） |
| **DAS** | 直接接線 | 本機硬碟 | — |

三種在 vSphere 的應用重點：

- **FC SAN**：最強，什麼都能做（VMFS、RDM、SAN boot、vMotion/HA/DRS），但貴。
- **iSCSI SAN**：**SCSI over IP**，用一般乙太網卡＋交換器＋軟體 Target 就能架，便宜，這堂課的實作主角。
- **NFS**：File-level，自帶檔案系統，不能做成 VMFS/RDM、不能 SAN boot，但 vMotion/DRS/HA 都能跑。

## iSCSI 是什麼

**iSCSI（IP-SAN）**把原本只用在本機的 SCSI 指令，封裝進 TCP/IP 封包在乙太網路上傳，等於「用網路線當 SCSI 排線」。好處：距離無限延伸、連接的伺服器數量不受 SCSI-3 的 15 台上限限制。

```mermaid
flowchart LR
  INIT["iSCSI Initiator<br/>（ESXi 這端發起）"] -->|"SCSI 指令封進 TCP/IP<br/>port 3260"| NET["IP 網路"]
  NET --> TGT["iSCSI Target<br/>（儲存這端，課堂用 StarWind 軟體模擬）"]
  TGT --> LUN["LUN（網路硬碟）"]
```

- **Initiator**：發起連線的一端（ESXi）。**Target**：提供儲存的一端。
- **IQN**（iSCSI Qualified Name）：iSCSI 的唯一識別名稱，格式 `iqn.YYYY-MM.反轉網域[:字串]`，例如 `iqn.1998-01.com.vmware:esxi01`。
- 走 **TCP port 3260**。

## Datastore 三種類型

VM 檔案（還有範本、ISO）實際存放的格式：

| 類型 | 說明 |
| --- | --- |
| **VMFS** | VMware 的叢集檔案系統，把一個 LUN 格式化成 VMFS，**允許多台 ESXi 同時存取**多個 VM（共享儲存的主力） |
| **RDM**（Raw Device Mapping） | 不格式化成 VMFS，讓 VM 直接存取 Raw LUN，VMFS 上只留一個指向它的 mapping file |
| **NFS** | 直接掛 NAS 的 NFS 匯出，本身已是檔案系統 |

## 實作重點（Lab：iSCSI Datastore）

1. 在 DNS VM 上安裝 **StarWind**（iSCSI Target 軟體），設定一個 iSCSI Target 與 LUN。
2. ESXi 啟用 **iSCSI initiator**，透過 VMkernel Port（見 [[VMware/04 vSphere 虛擬網路|vSphere 虛擬網路]]）連到 Target。
3. 把 LUN 格式化成 **VMFS Datastore**；需要時可線上 **Increase Volume** 擴容。

## 常見卡關

- **做不了 vMotion/HA**：VM 檔案還放在本機硬碟，不是共享儲存。
- **ESXi 找不到 iSCSI LUN**：沒建 VMkernel Port、或 initiator 沒指到 Target 的 IP、或 port 3260 被擋。
- **NFS 想做 SAN boot**：做不到，NFS 是 File-level，沒有 LUN。

## 自我檢測

1. 為什麼 VM 檔案一定要放共享儲存，vMotion/HA/DRS 才能用？
2. SAN 和 NAS 最大的差別是什麼（傳的是區塊還是檔案）？iSCSI 屬於哪一種？
3. iSCSI 走哪個 TCP port？Initiator 和 Target 分別是哪一端？
4. VMFS、RDM、NFS 三種 Datastore 差在哪？

## 相關

- [[VMware/01 虛擬化與 vSphere 概論|虛擬化與 vSphere 概論]]
- [[VMware/04 vSphere 虛擬網路|vSphere 虛擬網路：vSwitch 與 Port Group]]（iSCSI 要靠 VMkernel Port）
- [[主題/VMware|VMware 虛擬化主題頁]]
