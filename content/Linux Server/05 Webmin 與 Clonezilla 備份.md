---
title: Webmin 與 Clonezilla 備份
date: 2026-12-17
tags:
  - Linux
  - 備份
  - 網工班
draft: false
---

> Linux Server 課程 DAY 5-1 的重點整理。系列筆記：[[Linux Server/04 NAS 儲存與 LibreNMS 監控|上一篇]]｜主題頁：[[主題/Linux Server|Linux Server]]

## 今天學了什麼

最後一天學兩個輔助工具：用網頁管理 Linux 的 **Webmin**（和給一般使用者的 Usermin），以及把整個分割區或硬碟做成映像檔備份的 **Clonezilla（再生龍）**。

## 重點整理

### 1. 為什麼需要管理工具

系統管理難的不是單一指令，而是**複雜**：不同功能用不同套件、每個套件設定方式不同、不同發行版又有差異。網頁管理工具把常用的設定集中在一起，比較不容易漏東漏西。

常見的工具：

| 工具 | 用途 |
| --- | --- |
| **Webmin** | 用網頁管理整台 Linux |
| Cockpit | RHEL 系常用的網頁管理介面 |
| cPanel | 虛擬主機商常用的網站管理面板 |
| phpMyAdmin、MySQL Workbench | 管理資料庫 |
| Zenmap | nmap 的圖形介面 |

### 2. Webmin

用瀏覽器管理 Linux，幾乎什麼都能設定：

- **系統**：帳號群組、檔案、掛載、程序、開關機、網路、排程
- **服務**：DNS（BIND）、DHCP、NFS、Web、SSH、資料庫…

安裝（照官方步驟，先加入 Webmin 的套件來源）：

```bash
curl -o webmin-setup-repo.sh https://raw.githubusercontent.com/webmin/webmin/master/webmin-setup-repo.sh
bash webmin-setup-repo.sh
apt install webmin --install-recommends
```

裝好後用瀏覽器開 `https://主機IP:10000/`，用 root 或有 sudo 權限的帳號登入。憑證是自己簽的，瀏覽器會跳警告。

**Usermin** 是 Webmin 的附加模組，給**一般使用者**用，只能管自己的檔案、郵件、帳號設定，網址是 `https://主機IP:20000/`。

```bash
apt install usermin --install-recommends
```

> Webmin 能做的事跟 root 一樣多，**不要開放到外網**，用防火牆限制只有內網或特定 IP 能連 10000 port。

### 3. 檔案備份 vs 映像檔備份

| | 檔案備份 | 映像檔備份 |
| --- | --- | --- |
| 單位 | 檔案、資料夾 | 整個分割區或整顆硬碟 |
| 還原後 | 拿回檔案 | 整台系統回到備份當下，可以直接開機 |
| 工具 | rsync、tar | dd、Clonezilla |

什麼時候做映像檔：

- **階段性**：作業系統裝好、服務設定好的時候（像這門課的母機）
- **定期**：整台系統定期備份
- **移機**：換電腦、換硬碟

### 4. Clonezilla（再生龍）

- 台灣國家高速網路與計算中心開發的免費軟體。
- 可以備份、還原分割區或整顆硬碟，存到外接硬碟或網路空間（SSH、SMB、NFS）。
- 支援 Linux（ext、xfs…）、Windows（FAT、NTFS）、Mac（HFS+）的檔案系統。
- 只複製**有用到的區塊**，所以比 `dd` 整顆複製快、映像檔也小。

使用方式：到官網下載 Clonezilla Live 的 ISO，放進虛擬機光碟機開機，依選單選「備份」或「還原」，再選來源和存放位置。

## 遇到的問題與解法

- 講義的 Clonezilla 實作目標是從 Webmin 那頁複製過來的，寫「安裝輔助管理套件」，實際上這部分是用光碟開機做備份和還原。
- 講義登入 Webmin、Usermin 用的是練習密碼，正式環境請用強密碼，並考慮關掉 root 直接登入、改用 sudo 帳號。

## 相關

- [[Linux 系統管理/06 磁碟、檔案系統與 LVM|磁碟、檔案系統與 LVM]]：dd 備份 MBR
- [[Linux Server/04 NAS 儲存與 LibreNMS 監控|NAS 儲存]]：備份要存到哪裡
- [[Linux Server/01 課程架構與 pfSense 防火牆|課程架構]]
