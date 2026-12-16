---
title: Git branch 與 PR 觀念：草稿紙與正本
date: 2026-12-16
tags:
  - DevSecOps
  - Git
  - 網工班
draft: false
---

> 這篇是 [[devsecops/04 Git 指令實作紀錄|Git 指令實作紀錄]] 的延伸。實際操作步驟整理在 [[關於/寫作流程|寫作流程]] 的 ⑥，這裡只講觀念。

## 今天學了什麼

用 branch 和 PR（Pull Request）修改部落格：不直接改 main，先在分支上改，確認沒問題再合併回 main。實際做了三個 PR，分別是「合併」「改到一半不要了」「自己獨立做一次」。

## 重點整理

### 1. 一張圖看懂

![[devsecops/images/branch-pr-flow.svg|branch 與 PR 流程圖]]

- 上面那條是 **main**，網站就是從它產生的。
- 我第一個 PR 的真實紀錄：原本是 `951a886`，兩個 commit 是 `590d95a`、`748e249`，合併點是 `3ec13aa`（用 `git log --oneline --graph` 看得到）。
- 岔出去的是 **branch**，我在上面存了兩次（兩個 commit），這段時間 main 和網站都沒有變。
- 最後 **PR 合併**，兩條線合回一條，main 更新，GitHub Actions 自動重做網站。

### 2. 用「草稿紙」來記

| 名詞 | 比喻 | 指令或操作 |
| --- | --- | --- |
| main | 正本 | 網站就是它 |
| branch | 另外拿一張草稿紙 | `git switch -c 分支名` |
| commit | 在草稿紙上存檔 | `git add`、`git commit` |
| push | 把草稿紙上傳到 GitHub（還只是草稿） | `git push -u origin 分支名` |
| PR | 申請「把草稿謄到正本」，可以先檢查改了什麼 | GitHub 的 Create pull request |
| merge | 真的謄到正本上 | Merge pull request |
| pull | 把更新後的正本拉回自己電腦 | `git pull` |

> 一句話：branch 是草稿紙，commit 是存檔，push 是上傳草稿，PR 是申請謄到正本，merge 是真的謄上去。

### 3. 為什麼切換 branch，字會「消失」又「出現」

DevOps 資料夾就像一張桌子，同一時間只能攤開一份。`git switch main` 是把正本攤開，正本上沒有新加的那句話；`git switch 分支名` 是把草稿攤開，草稿上有。兩份都好好存在 Git 裡，只是桌上看到的換了。

### 4. 三個 PR，三種結局

| PR | 做了什麼 | 結局 |
| --- | --- | --- |
| #1 | 開 branch → 改 → 推 → 開 PR → 合併 | 修改進入 main，網站更新 |
| #2 | 開了 PR 後再修改（PR 自動更新），最後決定不要 | Close pull request，不合併；本機用 `git branch -D` 強制刪除。main 完全沒被影響 |
| #3 | 自己從頭到尾獨立做一次 | 合併成功 |

PR #2 最能看出 branch 的好處：草稿寫到一半不要了，整張丟掉就好，正本一個字都沒被動到。

## 遇到的問題與解法

- **不知道 Merge 按鈕在哪**：GitHub 新版面把合併按鈕放在 PR 頁面上方「Ready to merge」框的右邊，不在最下面。
- **`git branch -d` 刪不掉沒合併的分支**：這是 Git 的保護，提醒你裡面還有沒合併的修改。確定不要了才用大寫 `-D` 強制刪除。
- **打 git 指令出現 `not a git repository`**：還沒 `cd` 到部落格資料夾，提示字元要是 `...\DevOps>` 才對。

## 相關

- [[devsecops/04 Git 指令實作紀錄|Git 指令實作紀錄]]
- [[devsecops/05 Git 發布補充說明|Git 發布補充說明]]
- [[關於/寫作流程|寫作流程]]（⑥ 用 branch 與 PR 修改文章）
- [[devsecops/07 不小心推出敏感檔的補救|下一篇：不小心推出敏感檔的補救]]
- [[主題/DevSecOps|DevSecOps]]
