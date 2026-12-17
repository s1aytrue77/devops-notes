---
title: Workstation 網路模式：bridged／NAT／host-only
date: 2026-10-12
tags:
  - VMware
  - 虛擬化
  - 網路
  - 網工班
draft: false
---

> 在 Workstation 裡裝 VM，第一個要搞懂的就是「這台 VM 要怎麼連網路」。VMware 提供三種虛擬網路交換機：**Bridged、NAT、Host-Only**。選錯模式，VM 不是連不到外網、就是連不到其他 VM——後面裝 ESXi、vCenter 都會踩到，所以先把這篇弄懂。

## 三種虛擬交換機，先記規則

Workstation 會預設幾台虛擬交換機（VMnet），規則是：

- **Bridged**：每張實體網卡只能綁 **1 台** Bridged 交換機（通常是 VMnet0）。
- **NAT**：只能有 **1 台** NAT 交換機（通常是 VMnet8）。
- **Host-Only**：可以設 **多台**（VMnet1、VMnet2…）。

## Bridged（橋接）

VM 直接「橋接」到主機的實體網卡，就像在實體網路上多插一台機器——VM 會跟主機**平起平坐**，向同一個路由器要 IP，區網裡其他實體裝置也看得到它。

```mermaid
flowchart LR
  VM1["VM"] --> VSW["Bridged 交換機<br/>（VMnet0）"]
  HOST["主機作業系統"] --> VSW
  VSW --> NIC["主機實體網卡"] --> LAN["實體區域網路／路由器"]
```

- **像什麼**：VM 是區網裡的「正式一員」。
- **何時用**：要讓區網其他人直接連到這台 VM（例如架一台大家都能連的伺服器）。

## NAT（網路位址轉換）

VM 躲在主機後面，透過一台虛擬的 **NAT 路由器**共用主機的 IP 出去上網。VM **出得去**（能連外網），但外面**預設進不來**。

```mermaid
flowchart LR
  VM1["VM"] --> VSW["NAT 交換機<br/>（VMnet8）"]
  VSW --> NATR["虛擬 NAT 路由器"]
  NATR --> NIC["主機網卡"] --> NET["外部網路"]
```

- **像什麼**：VM 像家裡接在無線分享器後面的裝置。
- **何時用**：VM 只是要上網、不需要被外面主動連入時——**這堂課裝 ESXi 就用 NAT**，最單純。

## Host-Only（僅主機）

VM 接到一台**只通到主機**的虛擬交換機，連的是主機的「虛擬網卡」（不是實體網卡），所以 VM 之間、VM 與主機之間可以互通，但**連不到外網**。

```mermaid
flowchart LR
  VM1["VM A"] --> VSW["Host-Only 交換機<br/>（VMnet1）"]
  VM2["VM B"] --> VSW
  VSW --> VADP["主機虛擬網卡<br/>（非實體網卡）"]
  VSW -. 連不到 .-> NET["外部網路"]
```

- **像什麼**：一個與外界隔離的內部小網。
- **何時用**：做一個封閉實驗網（例如內部的儲存流量、兩台防火牆之間的測試網段）。

## 三種模式一次看懂

| 模式 | VM 連得到外網？ | 外面連得到 VM？ | 典型用途 |
| --- | --- | --- | --- |
| **Bridged** | ✅（自己要 IP） | ✅ | VM 要當區網一員、被人連入 |
| **NAT** | ✅（共用主機 IP） | ❌（預設） | 單純上網，最常用 |
| **Host-Only** | ❌ | ❌ | 封閉的內部實驗網 |

> 進階：課程還示範了**客製化網路組態**，例如用不同 VMnet 串出「兩個防火牆、三個網段」的拓撲，概念就是把上面三種交換機組合起來。

## 常見卡關

- **VM 連不到外網**：先確認不是接到 Host-Only；要上網用 NAT 或 Bridged。
- **Bridged 拿不到 IP**：確認 Bridged 綁到了「正在用的」那張實體網卡（有線／無線別綁錯），必要時在「虛擬網路編輯器」手動指定。
- **VM 之間要互通但不想碰外網**：用同一台 Host-Only 交換機。

## 自我檢測

1. NAT 和 Bridged 都能上網，差別在哪？哪一個外面主動連得進來？
2. 為什麼 Host-Only 連不到外網？它接的是實體網卡還是虛擬網卡？
3. 一張實體網卡可以綁幾台 Bridged 交換機？NAT 可以有幾台？

## 相關

- [[VMware/01 虛擬化與 vSphere 概論|虛擬化與 vSphere 概論]]
- [[VMware/03 巢狀虛擬化部署 ESXi 與 vCenter|巢狀虛擬化部署 ESXi＋vCenter]]（裝 ESXi 時就用 NAT）
- [[VMware/04 vSphere 虛擬網路|vSphere 虛擬網路：vSwitch 與 Port Group]]（ESXi 裡面的虛擬交換機，層次不同）
- [[主題/VMware|VMware 虛擬化主題頁]]
