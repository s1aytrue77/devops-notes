---
title: vSphere 虛擬網路：vSwitch 與 Port Group
date: 2026-10-15
tags:
  - VMware
  - 虛擬化
  - 網路
  - 網工班
draft: false
---

> 注意這篇講的是 **ESXi 裡面的**虛擬交換機，和前面 [[VMware/02 Workstation 網路模式|Workstation 的 bridged／NAT／host-only]] 是**不同層次**：那是在自己電腦上，這是在 ESXi 主機裡，把網路切成一座座「虛擬交換機」，讓一堆 VM 共用實體網卡出外界。這就是 vSphere 的**網路資源池**，概念上相當於 AWS 的 VPC。

## vSwitch 是什麼

**Virtual Switch（vSwitch）**是 ESXi 虛擬出來的軟體交換器，功能像一台實體的 **Layer 2 交換器**。兩種：

| 種類 | 說明 |
| --- | --- |
| **vNetwork Standard Switch（vSS）** | 標準交換機，單台 ESXi 各自設定（這堂課的實作對象） |
| **vNetwork Distributed Switch（vDS）** | 分散式交換機，跨多台 ESXi 統一管理 |

**最關鍵的觀念**：ESXi 主機的**實體網卡（vmnic）會被虛化成 vSwitch 上的一個 uplink port（上行端口）**。實體網卡不是拿來綁 IP 的，而是當 VM 通往外界的「路」。

```mermaid
flowchart TB
  VM1["VM 1<br/>vNIC"] --> PG["Port Group<br/>（端口群組）"]
  VM2["VM 2<br/>vNIC"] --> PG
  PG --> VSW["vSwitch<br/>（虛擬 L2 交換機）"]
  VSW --> UP["uplink port<br/>= vmnic（實體網卡）"]
  UP --> PSW["實體交換機"] --> EXT["外界網路"]
```

> 若實體網卡**沒有**指定給 vSwitch，這台 vSwitch 就只能做 VM 之間的內部交換，連不到外界。

## vmnic 不是 vNIC，別搞混

- **vmnic**：ESXi 主機的**實體**網卡，編號 `vmnic0`、`vmnic1`…（6 張就是 vmnic0～vmnic5）。
- **vNIC（Virtual NIC）**：**虛擬機器**的虛擬網卡，VM 的 IP 綁在這上面；一台 VM 最多可虛擬 10 張，各有自己的 MAC。

## NIC Teaming（頻寬聚合）

把**多張 vmnic** 指派給同一台 vSwitch，就會自動啟用 **NIC Teaming**——等於給 VM 多條「備援路線」，一條線壞了還能走另一條（相當於 Cisco 的 EtherChannel）。負載平衡方式有：Originating virtual port ID、Source MAC hash、IP-based hash。

## vSwitch 的兩種下行連接

```mermaid
flowchart LR
  subgraph VSW["一台 vSwitch"]
    PG["① VM Port Group<br/>給用戶 VM 連"]
    VK["② VMkernel Port<br/>給系統重要服務"]
  end
  PG --> VMs["虛擬機器"]
  VK --> SVC["Management / vMotion / FT / iSCSI"]
```

| 連接類型 | 給誰用 | 說明 |
| --- | --- | --- |
| **Virtual Machine Port Group** | 用戶 VM | VM 先連到 port group，再經 vmnic 出外界；一台 vSwitch 可有多個 port group |
| **VMkernel Port** | 系統服務 | 跑 Hypervisor／TCPIP 堆疊與重要服務，需要自己的 IP |

**Port Group** 的精神：把有共同網路特性的 VM 群組起來，整組套用網路原則（network profile）、流量控管（Traffic Shaping）。對照——實體交換機以「個別端口」配置，虛擬交換機以「端口群組」配置。

**VMkernel Port** 在三種情況必須建立：

1. **Management Network**：設管理 IP，用 vSphere Client／vCenter 管理 ESXi（ESXi 沒有 Service Console，改由 VMkernel 擔任）。
2. **vMotion／FT**：vMotion 是把 VM 的記憶體狀態透過 IP 從一台 ESXi 傳到另一台，所以兩邊 VMkernel 都要有 IP。
3. **iSCSI／NFS 儲存**：用 IP SAN 存取儲存時，要有 VMkernel Port 讓 VMkernel 認得 IP 儲存設備。

> 建議：把 vMotion、iSCSI/NFS 等重要流量**分到不同 vSwitch**，避免擠在同一張 vmnic 上影響效能與安全。

## 在虛擬環境配 VLAN 的三種方式

| 方式 | 誰負責打 VLAN tag |
| --- | --- |
| **VST**（Virtual Switch Tagging） | 在 **vSwitch**（Port Group）上設 VLAN，最常用 |
| **EST**（External Switch Tagging） | 由**實體交換機**打，vSwitch 不動作 |
| **VGT**（Virtual Guest Tagging） | 由 **Guest OS** 自己處理 |

## 實作重點（Lab：設定 vSS）

- 新增 vSwitch 與 VM Port Group。
- 設定 Network Policy（安全性、流量控管、teaming）。
- 為 **vMotion**、**iSCSI 存取**各建 VMkernel Port，並分別給 IP。

## 自我檢測

1. ESXi 的實體網卡（vmnic）在 vSwitch 上扮演什麼角色？可以直接綁 IP 嗎？
2. `vmnic` 和 `vNIC` 差在哪？VM 的 IP 綁在哪一個上面？
3. VM Port Group 和 VMkernel Port 各給誰用？哪三種情況一定要建 VMkernel Port？
4. VST、EST、VGT 三種 VLAN 配置，tag 分別是誰打的？

## 相關

- [[VMware/01 虛擬化與 vSphere 概論|虛擬化與 vSphere 概論]]
- [[VMware/05 vSphere 虛擬儲存|vSphere 虛擬儲存：Datastore 與 iSCSI]]（VMkernel Port 也用在 iSCSI）
- [[VMware/02 Workstation 網路模式|Workstation 網路模式]]（別和這篇搞混）
- [[主題/VMware|VMware 虛擬化主題頁]]
