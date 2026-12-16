---
title: CI/CD 流程：從開發到正式環境
date: 2026-12-14
tags:
  - DevSecOps
  - CICD
  - 網工班
draft: false
---

## 流程圖

```mermaid
flowchart TB
    A["開發環境"] --> B["撰寫程式碼<br/>Code"]
    B --> C[("版本儲存庫<br/>Repository")]
    C --> D["建置＋測試<br/>Build + Test"]
    D --> E["產生部署產物<br/>Artifact"]
    E --> F["部署<br/>Deployment"]
    F --> G["正式環境<br/>PROD"]
```

## 各階段說明

| 階段 | 英文 | 說明 |
|---|---|---|
| 開發環境 | Development Environment | 寫程式的地方，可以是自己的電腦或雲端（如 GitHub Codespaces） |
| 撰寫程式碼 | Code | 開發功能、修正錯誤 |
| 版本儲存庫 | Repository | 用 Git 保存程式碼與每次修改的歷史，例如 GitHub、GitLab |
| 建置＋測試 | Build + Test | 自動編譯程式並跑測試，確認沒有壞掉（CI） |
| 產生部署產物 | Artifact | 建置完成、可以直接部署的成品，例如網站檔案、容器映像檔 |
| 部署 | Deployment | 把產物放到伺服器上（CD） |
| 正式環境 | PROD | 使用者實際使用的環境 |

## 對照我的部落格

我的部落格也是一條 CI/CD 流程：

| CI/CD 階段 | 部落格裡對應的是 |
|---|---|
| 開發環境 | 自己的電腦 + Obsidian |
| 撰寫程式碼 | 寫 Markdown 文章 |
| 版本儲存庫 | GitHub Repository |
| 建置＋測試 | GitHub Actions 執行 Quartz build |
| 產生部署產物 | `public/` 資料夾裡的 HTML |
| 部署 → 正式環境 | GitHub Pages 網站 |

## 相關

- 上一篇：[[devsecops/01 DevSecOps 架構（一）|DevSecOps 架構（一）]]
- 各階段用到的工具：[[devsecops/03 DevSecOps 工具整理|DevSecOps 工具整理]]
