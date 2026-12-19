---
title: 認識 Linux 與準備實驗環境
date: 2026-12-16
tags:
  - Linux
  - 虛擬化
  - 網工班
draft: false
---

> Linux 系統管理課程 DAY 1-1、1-2 的重點整理。系列筆記：[[Linux 系統管理/02 終端機、目錄與檔案操作|下一篇：終端機、目錄與檔案操作]]｜主題頁：[[主題/Linux 系統管理|Linux 系統管理]]

## 今天學了什麼

第一天先認識 Linux 是怎麼來的、有哪些發行版、開源授權在說什麼，然後在 VMware 裡裝好 Ubuntu Server 和 CentOS Server 兩台母機，之後整門課都在虛擬機上練習。

## 重點整理

### 1. Linux 的由來

| 年份 | 事件 |
| --- | --- |
| 1964 | 貝爾實驗室、MIT、奇異電器合作開發 Multics（分時多工系統） |
| 1969 | 貝爾實驗室退出 Multics，Ken Thompson 在 PDP-7 上寫出 Unics |
| 1971 | Thompson 和 Dennis Ritchie 開發 Unix，之後用 C 語言改寫 |
| 1978 | 柏克萊大學推出 BSD，後來衍生出 FreeBSD、NetBSD、OpenBSD |
| 1983 | Richard Stallman 發起 GNU 計畫，目標是完全自由的 Unix 相容系統，但一直缺核心 |
| 1987 | Andrew Tanenbaum 教授為教學寫出 MINIX |
| 1991 | 芬蘭大學生 Linus Torvalds 在 MINIX 上開發出 Linux 0.01 |
| 1994 | Linux 1.0 改用 GNU GPL 授權，GNU 的工具加上 Linux 核心，才成為完整的作業系統 |

- **Linux 嚴格來說是指「核心（kernel）」**，用 Linux 核心的作業系統都可以叫 Linux，所以也有人稱 GNU/Linux。
- 名字的由來：Linus 原本取名 Freax，上傳 FTP 時管理員覺得不好聽，自己把目錄改成 Linux。
- 現在核心版本到 6.x、7.x，可以到 kernel.org 查。

### 2. 常見的發行版

| 發行版 | 特色 | 套件管理 |
| --- | --- | --- |
| **Ubuntu** | 基於 Debian，簡單好用；每兩年 4 月出 LTS 版，支援 5 年 | dpkg、apt |
| **Debian** | 社群經營、不帶商業色彩，極度重視穩定 | dpkg、apt |
| **Red Hat（RHEL）** | 商業版，賣的是技術支援和更新訂閱 | rpm、yum／dnf |
| **CentOS** | RHEL 的社群複製版；2020 年起只維護 Stream 版 | rpm、yum／dnf |
| **Fedora** | Red Hat 贊助，新技術先在這裡試，好用的再進 RHEL | rpm、dnf |
| **SUSE／openSUSE** | 德國發行版，專注伺服器 | zypper、YaST |
| **Linux Mint** | 最接近 Windows 的操作習慣，適合桌面使用 | dpkg、apt |

CentOS 改成 Stream 後，想要穩定版 RHEL 相容系統的人多改用 Rocky Linux 或 AlmaLinux。

### 3. 開源授權

開放原始碼的精神是：原始碼公開，大家可以自由取得、修改、散佈，一起把軟體變好。授權條款決定「改完之後要不要也開放」。

| 授權 | 重點 | 例子 |
| --- | --- | --- |
| **GPL** | 改過或衍生的軟體**也必須用 GPL 公開原始碼**（俗稱有感染性） | Linux 核心、Git、Wireshark |
| **LGPL** | 給函式庫用，別人引用不會被感染，只要說明用了哪些 | FFmpeg、Qt、7-zip |
| **AGPL** | 補 GPL 的漏洞：拿來做網路服務也要公開原始碼 | Nextcloud |
| **BSD** | 寬鬆，保留版權聲明即可，可以閉源商用 | FreeBSD、OpenSSH |
| **MIT** | 最簡短寬鬆，幾乎什麼都能做，作者不負責任 | PuTTY、X Window |
| **Apache 2.0** | 類似 BSD，另外處理專利和商標，要標註修改處 | Android、Docker |
| **創用 CC** | 用在文章、圖片等創作，可選擇要不要標示姓名、禁止商用、禁止改作 | 維基百科內容 |

### 4. 準備實驗環境

上課全部在虛擬機上做，好處是：主機保持乾淨、硬體環境大家都一樣、做壞了可以馬上重來。

| 項目 | 設定 |
| --- | --- |
| 虛擬化軟體 | VMware Workstation Pro（或 VirtualBox） |
| 母機 | Ubuntu Server 26.04 LTS、CentOS Stream 10 |
| CPU／記憶體 | 2 核以上、2GB 以上 |
| 硬碟 | 200GB（動態配置，不會真的佔滿） |
| 網路 | NAT |

- 母機裝好之後，之後需要的機器都用 **Clone（複製）** 產生：Linked Clone 省空間但依賴母機；Full Clone 是完整獨立的一台。
- 主機關機前，虛擬機要先**正常關機或暫停**，不要直接斷電。
- 練習用的帳號密碼只用在虛擬機裡，不要拿去用在真正的系統上。

### 5. 電腦開機時發生什麼事

1. 按下電源，電源供應器送電給主機板。
2. CPU 開始執行 BIOS／UEFI 的程式。
3. **POST（開機自我檢測）**：檢查 CPU、記憶體、顯示卡、鍵盤、硬碟等硬體。
4. 依照開機順序找可以開機的裝置（光碟、硬碟、USB）。
5. 讀取硬碟的第一個磁區 **MBR**，把控制權交給裡面的開機程式。
6. 開機程式再去載入作業系統（DAY 7-1 會細講）。

### 6. 操作 Linux 前的觀念

- 系統資源由 **核心（Kernel）** 掌控。
- 管理者透過 **Shell（通常是 bash）** 下指令，要求核心做事。
- 最大的管理者叫 **root**，什麼都能做，所以也最需要小心。

### 7. 補充：雙系統安裝

要在同一台電腦裝 Windows 和 Linux，順序是**先裝 Windows、再裝 Linux**。因為 Windows 安裝時會覆蓋開機程式，而 Linux 的 GRUB 可以把 Windows 加進開機選單。

## 遇到的問題與解法

- 講義的 Linux 指令範例多以 Ubuntu 為主，CentOS 有些指令或套件名稱不同（例如 SSH 服務 Ubuntu 叫 `ssh`、CentOS 叫 `sshd`），練習時要注意自己在哪一台。

## 相關

- [[主題/Linux 系統管理|Linux 系統管理]]
- [[主題/VMware|VMware]]：實驗環境用的虛擬化軟體
