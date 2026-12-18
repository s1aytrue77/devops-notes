---
title: Kali Linux
date: 2026-12-15
tags:
  - 主題
  - 資安
---

> 這是「主題頁」，用來把同一個主題的文章串起來。可以請 LLM 依照 `CLAUDE.md` 的規則自動更新。

- **課程**：Kali Linux（課表上的「資訊安全實務」也是這門課，已合併）
- **上課日期**：11/30～12/4（依課表推估，可能有誤）
- **狀態**：已整理 4 篇筆記（DAY 1 到 DAY 4，每篇包含當天的 x-1 和 x-2）

> **這是一門資安課，所有工具只在自己的實驗室、對自己的機器練習。** 筆記的目的是「知道攻擊怎麼運作，才知道怎麼防」，掃描、攻擊、破解別人的系統在法律上是刑事責任。筆記裡的攻擊目標都換成內網練習機或 `example.com`。

## 一句話整理

從攻擊者的角度把入侵流程走一遍——資訊蒐集、封包製作、網路攻擊、後門與漏洞、中間人、密碼破解、弱點掃描——每個階段都對照「所以該怎麼防」，最後落在個人資安防護。

## 課程筆記（依上課順序）

1. [[Kali Linux/01 資安入門、Kali 安裝與資訊蒐集|資安入門、Kali 安裝與資訊蒐集]]：駭客帽子、滲透測試、Kali 安裝、被動／主動蒐集、DNS 查詢、Google Dorking、nmap
2. [[Kali Linux/02 Scapy 封包製作與網路攻擊|Scapy 封包製作與網路攻擊]]：Scapy 手工封包、主機／服務偵測原理、DoS／DDoS／反射放大／MitM 分類、阻斷服務原理、防禦三層面
3. [[Kali Linux/03 後門、漏洞與中間人攻擊|後門、漏洞與中間人攻擊]]：後門 vs 漏洞、Metasploitable 靶機、vsftpd／Samba、Metasploit、NAT、ARP 欺騙、Ettercap、MITM 防堵
4. [[Kali Linux/04 密碼破解、弱點掃描與個人防護|密碼破解、弱點掃描與個人防護]]：暴力破解與字典、Hydra／John／hashcat、資安通報平台、OpenVAS、2FA／TOTP／Passkey、VPN、Tor

## 相關主題

- [[主題/封包分析|封包分析]]：TCP 三向交握、ARP、ICMP、DNS 的封包細節
- [[主題/Linux Server|Linux Server]]：防火牆、fail2ban、IDS／IPS 等防禦面對照
- [[主題/Linux 系統管理|Linux 系統管理]]：`/etc/shadow`、帳號權限的基礎
- [[主題/VMware|VMware]]：實驗環境（Kali、Metasploitable 靶機）

## 待寫

- 挑一個實作寫成完整紀錄（例如用 nmap + OpenVAS 掃自己的靶機，產出報告）
