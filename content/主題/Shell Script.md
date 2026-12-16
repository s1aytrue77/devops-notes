---
title: Shell Script
date: 2026-12-15
tags:
  - 主題
  - Linux
---

> 這是「主題頁」，用來把同一個主題的文章串起來。可以請 LLM 依照 `CLAUDE.md` 的規則自動更新。

- **課程**：Shell Script
- **上課日期**：11/9～11/12（依課表推估，可能有誤）
- **狀態**：已整理 6 篇筆記（DAY 1-1 到 DAY 3-2）

## 一句話整理

Shell Script 就是把一連串 Linux 指令寫進檔案，加上變數、判斷和迴圈，讓重複或複雜的工作可以自動完成。

## 課程筆記（依上課順序）

1. [[Shell Script/01 bash 基礎與變數|bash 基礎、指令類型與變數]]：Shell 是什麼、快速鍵、組態檔、內部與外部指令、變數、工作控制
2. [[Shell Script/02 輸入輸出與第一支 Script|輸入輸出、引號與第一支 Script]]：轉向、三種引號、`&&` 與 `||`、read、exit code
3. [[Shell Script/03 條件判斷與 for 迴圈|條件判斷、for 迴圈與數值計算]]：test 與 `[ ]`、if、case、除錯模式、for、expr、let、`$(( ))`
4. [[Shell Script/04 變數處理、陣列與參數傳遞|變數處理、陣列與參數傳遞]]：取代與刪除、預設值、陣列、`$1`、`$@`、`$#`、export
5. [[Shell Script/05 while、until 與函式|while、until 迴圈與函式]]：while、until、continue、break、function、return、local
6. [[Shell Script/06 常用指令與排程|常用指令與排程]]：ping、ip、RANDOM、grep、cut、sort、uniq、date、cron、sed、awk

## 相關主題

- [[主題/Linux 系統管理|Linux 系統管理]]：Shell Script 的前一門課
- [[主題/Linux Server|Linux Server]]：之後架設服務時會用 Script 自動化
- [[主題/封包分析|封包分析]]：ping 背後的 ICMP 封包

## 待寫

- 挑幾題課堂作業寫成實作紀錄（例如九九乘法表、網段計算、1A2B）
