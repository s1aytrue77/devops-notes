---
title: 虛擬化與 vSphere 概論：從雲端到 Hypervisor
date: 2026-10-12
tags:
  - VMware
  - 虛擬化
  - 網工班
draft: false
---

> VMware 課的第一堂：先搞懂「虛擬化到底在做什麼」、為什麼雲端都建在它上面，以及 VMware vSphere 這套產品的全貌。這篇是概念地基，後面幾篇（網路、儲存、部署）都建在這上面。

## 虛擬化與雲端的關聯

**雲端運算**就是把運算、儲存、網路當成水電一樣「可量化、隨取隨用」地透過網路提供。要做到這件事，底層一定要先**虛擬化**——把資料中心的伺服器、網路、儲存設備整合成**資源池（Resource Pool）**，再細切分配給不同租戶（tenant）。

三種雲端服務都以虛擬化為基礎：

| 服務 | 給誰用 | 例子 |
| --- | --- | --- |
| **SaaS**（軟體即服務） | 一般使用者，開瀏覽器就用 | Microsoft 365 |
| **PaaS**（平台即服務） | 開發者，拿來開發／部署 | 中介軟體、AI 開發工具 |
| **IaaS**（基礎設施即服務） | 要自己掌控機器的人 | AWS VPC |

## 什麼是 x86 虛擬化

把裝在 PC 硬體上的作業系統，轉換成一台**虛擬機器（VM）**，讓一台實體機同時跑很多個不同的 OS。關鍵角色是中間的 **Hypervisor（VMM，虛擬機器管理程式）**，由它統一掌控硬體資源（運算、記憶體、儲存三大資源池），而 VM 本身並不知道自己被虛擬化了。

```mermaid
flowchart TB
  subgraph T1["Type-1 裸機型"]
    direction TB
    hw1["實體硬體"] --> hyp1["Hypervisor（例：ESXi）<br/>直接裝在硬體上"]
    hyp1 --> a1["VM"]
    hyp1 --> a2["VM"]
    hyp1 --> a3["VM"]
  end
  subgraph T2["Type-2 寄居型"]
    direction TB
    hw2["實體硬體"] --> os2["主機作業系統（Windows）"]
    os2 --> hyp2["Hypervisor（例：Workstation）<br/>裝在 OS 上"]
    hyp2 --> b1["VM"]
    hyp2 --> b2["VM"]
  end
```

- **Type-1（裸機型）**：Hypervisor 直接跑在硬體上，效能好、是正式機房用的，例如 **ESXi**。
- **Type-2（寄居型）**：Hypervisor 裝在既有作業系統上，方便在自己電腦上練習，例如 **Workstation**。這堂課就是用 Workstation 在一台電腦裡模擬整個機房（俗稱 **vSphere in a box**）。

## 三種虛擬化技術怎麼克服 x86 的難題

x86 CPU 當初沒設計給虛擬化，指令分 Ring 0～3 四個特權等級，而 OS 有些關鍵指令非得在 **Ring 0** 執行。要虛擬化就得把 Ring 0 交給 Hypervisor，於是衍生三種做法：

| 技術 | 做法 | 代表 | 重點 |
| --- | --- | --- | --- |
| **全虛擬化** | 用 Binary Translation 攔截並轉譯不能虛擬化的指令 | VMware | OS 不用改，相容性佳，但較耗資源 |
| **半虛擬化** | 改 Guest OS 核心，用 Hypercall 直接向硬體請求 | Xen、Hyper-V | 效能好，但要改 OS，相容性差 |
| **硬體輔助虛擬化** | CPU 直接支援（Intel VT／AMD-V），多一層 Root Mode | 現代都用 | 不用轉譯也不用改核心，兩邊優點兼得 |

> 現在的 CPU 都內建 **Intel VT-x／AMD-V**，所以實作前一定要先到 **BIOS 開啟虛擬化功能**，否則裝不起來——這也是後面部署最常見的卡關點。

## 為什麼企業要做伺服器虛擬化

現代伺服器效能過剩，常常閒置。虛擬化後的好處：

- **伺服器統合**（Server consolidation）：一台實體機跑多台 VM，不再一台機器一個服務。
- **靈活調派資源**、**快速大量部署**、**降低維護**。
- **提高可用度與備份回復**（後面的 HA／FT／vMotion 都靠這個）。

## VMware vSphere 是什麼

**vSphere 不是單一軟體，而是 VMware 的企業級伺服器虛擬化「產品系列」**，核心是兩個角色：

```mermaid
flowchart TB
  VC["vCenter Server<br/>集中管理中心"]
  VC --> E1["ESXi 主機 1<br/>（Hypervisor）"]
  VC --> E2["ESXi 主機 2<br/>（Hypervisor）"]
  E1 --> v1["VM"]
  E1 --> v2["VM"]
  E2 --> v3["VM"]
  E2 --> v4["VM"]
```

- **ESXi**：裝在實體伺服器上的 Hypervisor，真正跑 VM 的地方。
- **vCenter Server**：把多台 ESXi 主機**集中管理**，vMotion／DRS／HA 這些跨主機的功能都要靠它。

（附帶一提：VMware 的桌面虛擬化產品線叫 **Horizon**，跟 vSphere 不同。）

## 這門課的實驗架構：vSphere in a box

為了讓每個人都能在一台電腦上練整套 vSphere，課程用 **Workstation 當底層**，在裡面「巢狀」地裝出 ESXi、vCenter、AD/DNS、iSCSI 等 VM。硬體需求大致是：

| 項目 | 建議 |
| --- | --- |
| CPU | 支援 Intel VT／AMD-V，四核心，且 BIOS 已開啟 |
| 記憶體 | 16 GB 以上（要同時跑 ESXi＋vCenter） |
| 主機 OS | 64 位元 Windows |
| 軟體 | VMware Workstation Pro、vSphere（評估版） |

## 自我檢測

1. Type-1 和 Type-2 Hypervisor 差在哪？ESXi 和 Workstation 各屬哪一種？
2. 全虛擬化、半虛擬化、硬體輔助虛擬化三者最大的差別是什麼？
3. vSphere 裡 **ESXi** 和 **vCenter** 各自負責什麼？少了 vCenter 會怎樣？
4. 為什麼實作前一定要先去 BIOS 開啟虛擬化功能？

## 相關

- [[VMware/02 Workstation 網路模式|Workstation 網路模式：bridged／NAT／host-only]]
- [[VMware/03 巢狀虛擬化部署 ESXi 與 vCenter|巢狀虛擬化部署 ESXi＋vCenter]]
- [[主題/VMware|VMware 虛擬化主題頁]]
