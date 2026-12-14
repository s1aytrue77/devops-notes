---
title: Git 指令實作紀錄：把部落格推上 GitHub
date: 2026-12-14
tags:
  - DevSecOps
  - Git
  - 網工班
draft: false
---

照課堂白板「主題二：Git 使用指令概念」的步驟，把 DevOps 資料夾推到 GitHub。

## 日常發布速查（每次發新文章照這個做）

1. **在 Obsidian 寫完、自己審過後**，把文章上方屬性的 `draft` 取消勾選（等於 `draft: false`）。還沒寫完就保持勾選，網站不會顯示。
2. **（可選）本機先預覽**：開 PowerShell 執行下面兩行，再用瀏覽器開 http://localhost:8080 ，看完按 `Ctrl + C` 結束。

   ```powershell
   cd $HOME\Desktop\DevOps
   npx quartz build --serve
   ```

3. **上傳到 GitHub**：

   ```powershell
   cd $HOME\Desktop\DevOps
   git status
   git add .
   git commit -m "發布：文章名稱"
   git push
   ```

   | 指令 | 意思 |
   |---|---|
   | `git status` | 看有哪些檔案改了，確認沒有不該上傳的東西 |
   | `git add .` | 把所有變更放進這次要上傳的清單 |
   | `git commit -m "說明"` | 打包成一個版本，說明寫這次改了什麼 |
   | `git push` | 送到 GitHub，網站會自動重建 |

4. **確認網站更新**：到 https://github.com/s1aytrue77/devops-notes/actions 看最新一筆，綠色勾勾代表成功，大約 1～2 分鐘後網站就會更新：https://s1aytrue77.github.io/devops-notes/ 。紅色叉叉就點進去看錯誤訊息。

> 提醒：repo 是公開的，有名字、學號的繳交文件放在 `繳交文件` 資料夾，已被 `.gitignore` 排除，不會上傳。`git status` 時如果看到它出現，先不要 push。

## 步驟與指令

| 白板步驟 | 做什麼 | 實際指令／操作 |
|---|---|---|
| (1) 安裝 git 命令列 | 用 winget 安裝 Git | `winget install --id Git.Git -e` |
| 本地登入 GitHub 帳號 | 在瀏覽器登入 GitHub（s1aytrue77） | 網頁操作；第一次 push 時 Git 會跳出視窗，用瀏覽器授權 |
| ① 建立遠端儲存庫 | 在 GitHub 網頁建立 Public 的 `devops-notes` | https://github.com/new |
| ② 本地資料夾變成 git 專用資料夾 | 初始化，主分支叫 main | `git init -b main` |
| ③ 指定要上傳的檔案 | 全部加入（`.gitignore` 會排除 node_modules、public） | `git add .`　或指定單一檔案 `git add 檔名` |
| ⑤ 這一次上傳到此為止 | 建立一個 commit 並寫註解 | `git commit -m "第一次上傳：學習歷程部落格（Quartz + Obsidian）"` |
| ⑥ 把 commit 上傳到 Repository | 設定遠端網址並推送 | `git remote add origin https://github.com/s1aytrue77/devops-notes.git`<br>`git push -u origin main` |

## 完整指令（依執行順序）

```powershell
# (1) 安裝 Git
winget install --id Git.Git -e

# 設定這個資料夾 commit 時用的名字與信箱（用 GitHub 的 noreply 信箱，避免公開真實 email）
cd C:\Users\TMP-214\Desktop\DevOps
git config user.name "CKC102_林聖博"
git config user.email "s1aytrue77@users.noreply.github.com"

# ② 本地資料夾變成 git 專用資料夾
git init -b main

# ③ 指定要上傳的檔案
git add .
git status          # 確認加了哪些檔案

# ⑤ 這一次上傳到此為止
git commit -m "第一次上傳：學習歷程部落格（Quartz + Obsidian）"

# 修改網站網址後，再 add + commit 一次
git add quartz.config.ts
git commit -m "設定網站網址 baseUrl"
git log --oneline   # 看 commit 紀錄

# ⑥ 把 commit 上傳到 Repository
git remote add origin https://github.com/s1aytrue77/devops-notes.git
git remote -v       # 確認遠端網址
git push -u origin main
```

## 以後每次更新文章

```powershell
git add .
git commit -m "新增文章：標題"
git push
```

## 指令小抄

| 指令 | 意思 |
|---|---|
| `git init` | 讓資料夾開始被 Git 管理 |
| `git add` | 把檔案放進「準備上傳」的清單（暫存區） |
| `git commit -m` | 把暫存區存成一個版本，並寫註解 |
| `git remote add origin` | 設定 GitHub 上的 Repository 網址 |
| `git push` | 把本地的 commit 上傳到 GitHub |
| `git status` | 看哪些檔案有變動 |
| `git log --oneline` | 看歷史版本 |

## 相關

- [[devsecops/CICD 流程|CI／CD 流程]]：push 之後由 GitHub Actions 自動建置並部署到 GitHub Pages
- [[devsecops/DevSecOps 架構（一）|DevSecOps 架構（一）]]
