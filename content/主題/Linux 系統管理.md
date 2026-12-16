---
title: Linux 系統管理
date: 2026-12-15
tags:
  - 主題
  - Linux
---

> 這是「主題頁」，用來把同一個主題的文章串起來。可以請 LLM 依照 `CLAUDE.md` 的規則自動更新。

- **課程**：Linux 系統管理
- **上課日期**：10/20～11/6（依課表推估，可能有誤）
- **狀態**：已整理 9 篇筆記（DAY 1 到 DAY 9，每篇包含當天的 x-1 和 x-2）

## 一句話整理

從裝好一台 Linux 開始，學會操作檔案、設定網路、安裝套件、管理權限和帳號、處理磁碟、看懂開機流程，最後架起 SSH、NFS 這些基本服務。

## 課程筆記（依上課順序）

1. [[Linux 系統管理/01 認識 Linux 與準備實驗環境|認識 Linux 與準備實驗環境]]：Linux 歷史、發行版、開源授權、虛擬機母機、開機自我檢測
2. [[Linux 系統管理/02 終端機、目錄與檔案操作|終端機、目錄與檔案操作]]：tty、man、目錄架構、cp／mv／rm、find、tar、轉向、管線
3. [[Linux 系統管理/03 vim、網路設定與套件安裝|vim、網路設定與套件安裝]]：vim、diff、ip、netplan、nmcli、dpkg／rpm、apt／dnf
4. [[Linux 系統管理/04 權限、延伸屬性與 ACL|權限、延伸屬性與 ACL]]：rwx、chmod、umask、chattr、SUID／SGID／SBIT、ACL、SELinux
5. [[Linux 系統管理/05 帳號、群組與 sudo|帳號、群組與 sudo]]：passwd／shadow、useradd、gpasswd、last、su、sudo、visudo
6. [[Linux 系統管理/06 磁碟、檔案系統與 LVM|磁碟、檔案系統與 LVM]]：MBR／GPT、fdisk、mkfs、mount、fstab、dd、LVM
7. [[Linux 系統管理/07 開機流程、系統設定與程序管理|開機流程、系統設定與程序管理]]：GRUB、Kernel、systemd、systemctl、swap、journalctl、ps、kill、jobs
8. [[Linux 系統管理/08 PAM、Shell、連結與網路工具|PAM、Shell、連結與網路工具]]：PAM、bashrc、alias、ln、screen、ssh／scp、ss、tcpdump、nmap
9. [[Linux 系統管理/09 排程、同步與網路服務|排程、同步與網路服務]]：at、cron、rsync、sshd、chrony、NFS

## 相關主題

- [[主題/VMware|VMware]]：課程的實驗環境
- [[主題/Shell Script|Shell Script]]：下一門課，把這裡學的指令寫成自動化 Script
- [[主題/Linux Server|Linux Server]]：之後架設更多伺服器服務
- [[主題/封包分析|封包分析]]：tcpdump 抓的封包可以用 Wireshark 分析

## 待寫

- 挑幾個實作寫成紀錄（例如 LVM 擴充、NFS 分享、sudo 授權）
