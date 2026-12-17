---
title: VMware 虛擬化
date: 2026-12-15
tags:
  - 主題
  - VMware
---

> 這是「主題頁」，用來把同一個主題的文章串起來。可以請 LLM 依照 `CLAUDE.md` 的規則自動更新。

- **課程**：VMware 虛擬化
- **上課日期**：10/12～10/16、11/16（依課表推估，可能有誤）
- **狀態**：✅ 已整理 5 篇

## 一句話整理

用 Workstation 在一台電腦裡模擬整座機房（vSphere in a box）：先懂虛擬化與 ESXi／vCenter 的角色，再把**網路**（vSwitch）和**儲存**（iSCSI Datastore）兩座資源池建起來。

## 課程筆記（依上課順序）

- [[VMware/01 虛擬化與 vSphere 概論|虛擬化與 vSphere 概論：從雲端到 Hypervisor]]
- [[VMware/02 Workstation 網路模式|Workstation 網路模式：bridged／NAT／host-only]]
- [[VMware/03 巢狀虛擬化部署 ESXi 與 vCenter|巢狀虛擬化部署 ESXi＋vCenter]]
- [[VMware/04 vSphere 虛擬網路|vSphere 虛擬網路：vSwitch 與 Port Group]]
- [[VMware/05 vSphere 虛擬儲存|vSphere 虛擬儲存：Datastore 與 iSCSI]]

## 相關主題

- [[主題/網路基礎|網路基礎]]（VLAN、交換機概念）
- [[主題/DevSecOps|DevSecOps]]（虛擬化之上就是雲端與自動化）

## 待寫

- Ch6 虛擬機器部署與範本大量部署、Ch7 運算資源池（CPU／記憶體）
- Ch8 vMotion 與 DRS、Ch9 vSphere HA／FT（講義未提供，之後補）
