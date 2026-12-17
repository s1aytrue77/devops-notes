---
title: 巢狀虛擬化部署 ESXi＋vCenter
date: 2026-10-13
tags:
  - VMware
  - 虛擬化
  - ESXi
  - vCenter
  - 網工班
draft: false
---

> 這篇是整門課的實作核心：在一台 Windows 電腦裡，用 Workstation 當底層，**巢狀**地裝出 ESXi（第一層 VM），再在 ESXi 上部署 vCenter。重點不是「照著點一百張截圖」，而是**關鍵設定值**、**為什麼這樣設**，以及 Windows 11 上最容易卡死的那一關。設定值以課堂為準，這裡只列骨架與數字。

## 什麼是巢狀虛擬化（雙層虛擬化）

正常是「實體機 → Hypervisor → VM」一層。這裡要做的是**兩層**：

```mermaid
flowchart TB
  PC["實體電腦（Windows）"] --> WS["VMware Workstation（第 0 層）"]
  WS --> ESXi1["ESXi 主機<br/>（第一層 VM）"]
  WS --> VC["vCenter<br/>（第一層 VM）"]
  WS --> ADDNS["AD + DNS<br/>（第一層 VM）"]
  ESXi1 --> L2A["VM<br/>（第二層）"]
  ESXi1 --> L2B["VM<br/>（第二層）"]
```

要讓**第一層的 ESXi 還能再開第二層 VM**，第一層 VM 自己也必須能用到 CPU 的虛擬化指令（Intel VT-x／AMD-V）。這就是整件事的關鍵，也是卡關的來源。

## ⚠️ 第一關（Windows 11 必看）：把 VBS／Device Guard 關掉

Windows 10／11 內建的 **Hyper-V 型安全性（VBS、Device Guard、記憶體完整性）**會**搶走 CPU 的虛擬化主導權**，導致 VMware 無法把 VT-x 傳進 VM，第二層就建不起來。所以動手前要先：

1. **BIOS** 已開啟虛擬化（Intel VT／AMD-V），且**沒有啟用 Hyper-V 功能**。
2. 關 **Device Guard（記憶體完整性）**：設定 → 隱私權與安全性 → 裝置安全性 → 核心隔離 → 關閉「記憶體完整性」。
3. 關 **VBS**：開 PowerShell（系統管理員）輸入
   ```powershell
   bcdedit /set hypervisorlaunchtype off
   ```
   （需要時可用群組原則 `gpedit.msc` →「開啟虛擬化型安全性」設為**已停用**，或改機碼，再重開機。）
4. 重開機後，用「系統資訊（msinfo32）」確認「虛擬化型安全性」顯示**未執行**。

> 之後若要還原，把指令改成 `bcdedit /set hypervisorlaunchtype auto` 再重開即可。另外，建立 ESXi 這台 VM 時，記得在 VM 設定裡勾選 **Virtualize Intel VT-x/EPT**，第一層才有 VT 可用。

## 部署 ESXi（第一層 VM）

在 Workstation 以 **Custom** 新增一台 VM，重點設定：

| 設定項 | 值／選擇 | 為什麼 |
| --- | --- | --- |
| Guest 版本 | VMware ESXi 7.0 | 對應下載的 ISO |
| 安裝來源 | ESXi 7.0.3 的 ISO | 到 VMware 官網註冊、下載對應版本 |
| CPU 核心 | 預設即可 | 練習夠用 |
| 記憶體 | **16 GB** | 稍後要在它上面裝 vCenter |
| 網路 | **NAT** | 單純能上網即可（見 [[VMware/02 Workstation 網路模式\|網路模式]]） |
| 儲存控制器 | **Paravirtual SCSI** | 吞吐量高、省 CPU，適合高效能儲存 |
| 磁碟類型 | SCSI、新建虛擬磁碟 | — |
| 磁碟大小 | **≥ 142 GB** | ESXi 7.0 的最低需求 |

安裝流程骨架：開機進安裝程式 → `Enter` 繼續 → `F11` 接受授權 → 選到剛建的磁碟 → 選語言 → **設定 root 密碼**（帳號固定為 `root`）→ `F11` 開始裝 → 裝完 `Enter` 重開 → 開機後按 **F2** 可設定管理 IP 等。之後用瀏覽器連 `https://<ESXi-IP>`、輸入 `root` 帳密，就能進 ESXi 的管理介面。

## 部署 vCenter（VCSA）

vCenter Server Appliance 用官方安裝程式分兩階段：執行 `vcsa-ui-installer\win32\installer`。

**階段 1（部署 appliance）：**

| 設定項 | 值 | 備註 |
| --- | --- | --- |
| 目標 ESXi | 填上面那台 ESXi 的位址與 `root` 帳密 | 把 VC 裝到 ESXi 上 |
| vCenter 密碼 | 自訂 | — |
| 記憶體 | **≥ 12 GB**（最小部署） | 所以 ESXi 那台才要 16 GB |
| Datastore | 啟用**精簡（Thin）**佈建 | 較不浪費空間 |
| 網路 | 設定 VC 的 IP／遮罩／閘道 | — |

**階段 2（設定）：**

- 時間同步：選擇與 **ESXi 主機同步**；**SSH 設為 Enabled**（之後方便連線）。
- SSO 網域：用預設 **`vsphere.local`**，設定 SSO 密碼（日後有第二台 VC 加入時辨別用）。
- 確認後開始設定，完成就能用瀏覽器連 VC 的 IP、以設定的帳密登入，看到部署好的 vCenter。

## 常見卡關

- **第二層 VM 建不起來／VMware 說無法使用 VT**：九成是 Windows 的 **VBS／Device Guard／Hyper-V** 沒關乾淨（見上面第一關），或 BIOS 沒開虛擬化、ESXi 這台 VM 沒勾 Virtualize Intel VT-x/EPT。
- **ESXi 裝不下**：磁碟沒給到 142 GB。
- **裝完 vCenter 記憶體爆掉**：ESXi 那台只給 8 GB——VC 本身就要 12 GB，ESXi 這台至少 16 GB。
- **VC 連不到 ESXi**：兩台 IP 不同網段，或 ESXi 的管理網路沒設好（F2 設定）。

## 自我檢測

1. 為什麼要先關掉 Windows 的 VBS／Device Guard 才能做巢狀虛擬化？
2. ESXi 這台 VM 為什麼要給到 16 GB 記憶體？
3. vCenter 是裝在哪裡？（主機？還是 ESXi 上？）部署分哪兩個階段？
4. SSO 網域預設叫什麼？

## 相關

- [[VMware/01 虛擬化與 vSphere 概論|虛擬化與 vSphere 概論]]
- [[VMware/02 Workstation 網路模式|Workstation 網路模式]]
- [[VMware/04 vSphere 虛擬網路|vSphere 虛擬網路：vSwitch 與 Port Group]]
- [[VMware/05 vSphere 虛擬儲存|vSphere 虛擬儲存：Datastore 與 iSCSI]]
- [[主題/VMware|VMware 虛擬化主題頁]]
