---
title: Linux Server
date: 2026-12-15
tags:
  - 主題
  - Linux
---

> 這是「主題頁」，用來把同一個主題的文章串起來。可以請 LLM 依照 `CLAUDE.md` 的規則自動更新。

- **課程**：Linux Server
- **上課日期**：11/13～11/27（依課表推估，可能有誤）
- **狀態**：已整理 5 篇筆記（DAY 1 到 DAY 5，每篇包含當天的 x-1 和 x-2）

## 一句話整理

用 Linux 從零蓋出一個小型企業網路：防火牆、DHCP、DNS、有負載平衡的網站、入侵防禦、日誌分析、NAS 儲存、監控和備份。

## 課程筆記（依上課順序）

1. [[Linux Server/01 課程架構與 pfSense 防火牆|課程架構與 pfSense 防火牆]]：系統管理重點、課程網路架構、伺服器母機、pfSense、Port Forward、封鎖網站
2. [[Linux Server/02 DHCP 與 DNS 伺服器|DHCP 與 DNS 伺服器]]：DORA、isc-dhcp-server、固定 IP、DNS 階層、BIND9 正反解
3. [[Linux Server/03 Nginx 反向代理、fail2ban 與日誌分析|Nginx 反向代理、fail2ban 與日誌分析]]：Nginx、PHP、rsync 同步、反向代理與負載平衡、fail2ban、正規表示式、GoAccess
4. [[Linux Server/04 NAS 儲存與 LibreNMS 監控|NAS 儲存與 LibreNMS 監控]]：DAS／NAS／SAN、RAID、備份種類、XigmaNAS、SMB、FTP、SNMP、LibreNMS
5. [[Linux Server/05 Webmin 與 Clonezilla 備份|Webmin 與 Clonezilla 備份]]：Webmin、Usermin、映像檔備份、再生龍

## 相關主題

- [[主題/Linux 系統管理|Linux 系統管理]]：上一門課的基礎（netplan、ssh、cron、rsync、NFS）
- [[主題/封包分析|封包分析]]：DNS、HTTP、FTP 的封包
- [[主題/Kali Linux|Kali Linux（資訊安全實務）]]：防火牆、IDS／IPS
- [[主題/VMware|VMware]]：實驗環境

## 待寫

- 挑幾個實作寫成紀錄（例如反向代理負載平衡、fail2ban 封鎖測試）
