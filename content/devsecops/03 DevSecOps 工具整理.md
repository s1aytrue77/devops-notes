---
title: DevSecOps 工具整理
date: 2026-12-14
tags:
  - DevSecOps
  - CICD
  - 工具
  - 網工班
draft: false
---

## 工具一覽

| 工具 | 用途 | 對應的 CI/CD 階段 |
|---|---|---|
| GitHub Codespaces | 雲端開發 | 開發環境 |
| GitHub | 儲存程式碼 | 版本儲存庫 |
| GitLab | 儲存程式碼、CI/CD | 版本儲存庫、建置＋測試、部署 |
| GitHub Actions | CI/CD 自動化 | 建置＋測試、部署 |
| CircleCI | CI/CD 自動化 | 建置＋測試、部署 |
| Jenkins | CI/CD 自動化 | 建置＋測試、部署 |
| Docker Hub | 儲存容器映像檔 | 部署產物 |
| Docker Registry | 容器映像檔儲存服務 | 部署產物 |
| Ansible | 自動化配置與部署 | 部署 |

## 依用途分類

- **寫程式**：GitHub Codespaces
- **存程式碼**：GitHub、GitLab
- **CI/CD 自動化**：GitHub Actions、CircleCI、Jenkins、GitLab
- **存容器映像檔**：Docker Hub、Docker Registry
- **設定與部署伺服器**：Ansible

## 相關

- [[devsecops/02 CICD 流程|CI／CD 流程：從開發到正式環境]]
- 我的部落格用的是 GitHub + GitHub Actions，見 [[關於/寫作流程|寫作流程]]
