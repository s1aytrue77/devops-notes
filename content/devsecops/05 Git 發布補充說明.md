---
title: Git 發布補充說明：push 前後要檢查的事
date: 2026-12-14
tags:
  - DevSecOps
  - Git
  - 網工班
draft: false
---

> 這篇是 [[devsecops/04 Git 指令實作紀錄|Git 指令實作紀錄]] 的補充。基本的 add、commit、push 和指令意思請看原文，這裡只記原文沒寫到的三件事。

## 1. 先進到資料夾，再看 git status

打開 PowerShell 時，所在位置不一定是部落格資料夾，所以第一步先切換過去，再看一下有哪些檔案變動：

```powershell
cd $HOME\Desktop\DevOps
git status
```

確認列出來的都是自己要發布的文章，再接著做 `git add .`、`git commit -m "說明"`、`git push`。

## 2. push 之後確認網站有沒有更新成功

push 完會自動觸發 GitHub Actions 建置網站：

1. 打開 https://github.com/s1aytrue77/devops-notes/actions
2. 看最上面那一筆（就是剛剛的 commit）：
   - 黃色圓圈：還在跑，等一下
   - 綠色勾勾：成功，約 1～2 分鐘後 https://s1aytrue77.github.io/devops-notes/ 就會更新
   - 紅色叉叉：失敗，點進去看錯誤訊息，修好後再 commit、push 一次

## 3. 繳交文件不會被上傳

這個 repo 是公開的。有名字、學號的作業和報告放在 `繳交文件` 資料夾，已經寫在 `.gitignore` 裡，`git add .` 不會把它加進去。

如果哪天在 `git status` 看到 `繳交文件` 出現在清單裡，代表設定被改到了，**先不要 push**，確認 `.gitignore` 還有這一行再繼續。

## 相關

- [[devsecops/04 Git 指令實作紀錄|Git 指令實作紀錄：把部落格推上 GitHub]]
- [[devsecops/02 CICD 流程|CI／CD 流程]]
- [[關於/寫作流程|寫作流程]]
