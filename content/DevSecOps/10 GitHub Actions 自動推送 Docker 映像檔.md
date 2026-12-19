---
title: GitHub Actions 自動推送 Docker 映像檔：按一次 push，流水線自己跑
date: 2026-12-17
tags:
  - DevSecOps
  - CI-CD
  - Docker
  - GitHub
  - 網工班
draft: false
---

> 這是接在 [[DevSecOps/09 Docker 容器應用封裝|Docker 容器應用封裝]] 後面的加碼題（老師白板出題、沒有講義）。前一篇是「自己手動」`docker build`、`docker push`；這篇把它**自動化**：只要 `git push`，GitHub 就自己幫你測試、打包成映像檔、推上 Docker Hub。這就是常聽到的 **CI/CD**。全程一樣在 **GitHub Codespaces** 裡做。

## 從寫程式到上線（總覽）

先看整條線：程式碼放 **GitHub**、映像檔放 **Docker Hub**，中間由 **GitHub Actions** 自動接起來；伺服器把映像檔拉下來、**啟動成容器**，網站才真的在提供服務。

```mermaid
flowchart TB
  DEV["開發者"] --> CODE["本機程式碼"]
  CODE -->|"git push"| GH[("GitHub")]
  GH -.->|"git pull"| CODE
  GH -->|"觸發"| ACT(["GitHub Actions"])
  ACT --> TEST(["自動測試"])
  TEST -->|"失敗，回去修正"| CODE
  TEST -->|"通過"| BUILD["建置映像檔<br/>（照 Dockerfile）"]
  BUILD -->|"push"| HUB[("Docker Hub")]
  HUB -->|"pull"| RUN
  subgraph SRV["伺服器"]
    RUN["執行中的容器"]
  end
  USER["使用者"] --> BR["瀏覽器"]
  BR -->|"HTTP"| RUN
```

> 重點兩句：**GitHub 存程式碼，Docker Hub 存建好的映像檔**；測試沒過就停、回去改，不會把壞掉的東西打包出去。

## 一句話

把「做 Docker 映像檔」這件重複的事交給機器人：你只管寫程式、`git push`，剩下的 **測試 → 打包 → 上傳 → 部署驗證** 由 GitHub Actions 自動跑完。

## 今天的大圖

```mermaid
flowchart LR
  DEV["你<br/>寫 index.html<br/>+ Dockerfile"] -->|"git push"| GH["GitHub<br/>Repo"]
  GH -->|"觸發<br/>paths: web/**"| ACT
  subgraph ACT["GitHub Actions"]
    direction TB
    T["① test<br/>檢查檔案"] --> B["② build<br/>做映像檔"] --> DP["③ deploy<br/>拉回啟動驗證"]
  end
  B -->|"push"| HUB["Docker Hub<br/>study-html"]
  HUB -->|"pull / run"| SRV["主機<br/>容器 nginx:80"]
  SRV -->|"瀏覽器"| USER["使用者<br/>看到網頁"]
```

左邊你只做一個動作（`git push`），右邊整條線都是自動的。想複習「手動」那一段怎麼打，看 [[DevSecOps/09 Docker 容器應用封裝|Docker 容器應用封裝]]；想看 CI/CD 的概念全貌，看 [[DevSecOps/02 CICD 流程|CI／CD 流程]]。

## 為什麼要這樣做

- **省事又不出錯**：打包、上傳每次步驟都一樣，交給機器人，不會手殘打錯。
- **每次都有版本**：映像檔會貼上一個版本編號（`github.sha`），每次 build 都能追溯、能回退。
- **別人／伺服器隨時能拿**：映像檔上了 Docker Hub，正式機器只要一行 `docker pull` 就能部署，環境完全一致（不再「在我電腦跑得起來」）。

## 這次要做的三件事（對照影片版）

| | 內容 |
| --- | --- |
| 網站內容 | 一個 **`web/` 資料夾**，裡面一支 `index.html`（要有 `<title>`） |
| Dockerfile | **兩行**、用 `nginx:alpine`（網頁伺服器，容器內聽 **80** 埠） |
| workflow | 拆成 **test／build／deploy 三個 job**，只在 `web/**` 有變動時觸發 |

## 步驟一：準備網站（web 資料夾）

`web/index.html`：

```html
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8">
  <title>我的 CI/CD Lab</title>
</head>
<body>
  <h1>Hello Docker CI/CD</h1>
  <p>這頁是 GitHub Actions 自動 build 成 nginx 映像檔、推上 Docker Hub 的。</p>
</body>
</html>
```

`web/Dockerfile`（就兩行）：

```dockerfile
FROM nginx:alpine
COPY index.html /usr/share/nginx/html/index.html
```

> `nginx:alpine` 是很小的網頁伺服器映像檔，**預設聽 80 埠**。這和前一篇用 quartz（聽 8080）不同，等一下驗證的埠也會不一樣——這正是「要對準容器內真正的埠」的好例子。

## 步驟二：準備機密（Docker Hub token＋GitHub secrets）

Actions 要能幫你 push 到 Docker Hub，就得先「登入」。但帳密不能寫死在檔案裡（會被看到），所以用 **Secret** 保管：Actions 跑的時候拿得到，但不會顯示在畫面或紀錄裡。

1. 到 **Docker Hub** → Account settings → Security，建一把 **Access Token**（權限選 **Read & Write**）。這串 `dckr_pat_...` 只會出現一次，先複製保管好。
2. 到 GitHub 的 repo → **Settings → Secrets and variables → Actions**，建兩個：
   - `DOCKERHUB_USERNAME`：你的 Docker Hub 帳號
   - `DOCKERHUB_TOKEN`：剛剛那串 token

> ⚠️ token 等於密碼：只貼進 Docker Hub／GitHub 的欄位，**別貼進聊天室或程式碼**。外洩就到 Docker Hub 把它刪掉重建。

## 步驟三：寫 workflow（三個 job）

在 `.github/workflows/docker.yml`（**一定要放這個資料夾**，GitHub 才看得到）：

```yaml
name: web CI/CD（test build deploy）

on:
  push:
    branches: [ main ]
    paths:
      - 'web/**'

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: 檢查 index.html 存在且有 title
        run: |
          test -f web/index.html
          grep -q "<title>" web/index.html && echo "OK：index.html 有 title"

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: 登入 Docker Hub
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKERHUB_USERNAME }}
          password: ${{ secrets.DOCKERHUB_TOKEN }}
      - name: build 並 push（從 web 資料夾）
        uses: docker/build-push-action@v6
        with:
          context: ./web
          push: true
          tags: |
            ${{ secrets.DOCKERHUB_USERNAME }}/study-html:latest
            ${{ secrets.DOCKERHUB_USERNAME }}/study-html:${{ github.sha }}

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: 登入 Docker Hub
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKERHUB_USERNAME }}
          password: ${{ secrets.DOCKERHUB_TOKEN }}
      - name: 拉映像檔啟動容器，證明能運作
        run: |
          docker pull ${{ secrets.DOCKERHUB_USERNAME }}/study-html:latest
          docker run -d --name web -p 8080:80 ${{ secrets.DOCKERHUB_USERNAME }}/study-html:latest
          sleep 3
          curl -I http://localhost:8080
```

兩個關鍵字要懂：

```mermaid
flowchart LR
  T["test<br/>不過就停"] -->|"needs"| B["build<br/>登入 → build → push"] -->|"needs"| D["deploy<br/>pull → run → curl"]
```

- **`needs`**：排隊。**test 過了才 build，build 過了才 deploy**；任何一關失敗就停，壞東西不會被打包、部署出去。
- **`paths: web/**`**：篩選。只有動到 `web/` 裡的檔案才觸發，改到不相關的東西不會白跑一次流水線。
- `${{ secrets.DOCKERHUB_USERNAME }}` 會自動換成**你自己的**帳號——這段原封不動照打，不要填別人的帳號。

## 步驟四：push，看 Actions 自動跑

```bash
git add web .github/workflows/docker.yml
git commit -m "web + nginx + 三個 job 的 CI/CD"
git push
```

到 repo 的 **Actions** 分頁，點進這次的執行，會看到 **test → build → deploy** 三個方塊串起來跑。綠勾＝成功，映像檔已經在 Docker Hub 上了。

## 步驟五：驗證映像檔真的能用

本機存的可能還是舊映像檔，**先 `docker pull` 抓新版**：

```bash
docker pull <你的帳號>/study-html:latest
docker rm -f web                                  # 清掉舊容器（沒有會唸一下、沒關係）
docker run -d --name web -p 8082:80 <你的帳號>/study-html:latest
curl -I localhost:8082                             # 回 HTTP/1.1 200 OK 就成功
```

`curl` 看到 `Content-Type: text/html`、`200` 這些就是 nginx 正常回應。再到 Codespaces 下方「連接埠」分頁點 **8082** 開網頁，就看到 `Hello Docker CI/CD` 了。

> 冒號右邊是 **80**，因為 nginx 聽 80；前一篇 quartz 聽 8080，所以用 8082:8080。**對外埠隨你挑，冒號右邊要對準容器裡服務真正站的埠**。

## 遇到的問題與解法

- **`git add` 說 `did not match any files`**：`docker.yml` 放錯地方了。它一定要在 **`.github/workflows/`** 底下，GitHub 才會抓去跑。用 `mkdir -p .github/workflows && mv 路徑/docker.yml .github/workflows/` 搬正確。
- **資料夾多了一層 `web/web/`**：在編輯器裡不小心建成「web 裡面又一個 web」。VS Code 會把只有單一子資料夾的路徑合併顯示成 `web / web`，看到兩個就是這情況。用 `mv web/web/* web/ && rmdir web/web` 搬回外層。
- **瀏覽器 502／`curl: (56) Connection reset`**：埠對錯了。用 `docker logs 容器名` 看網站站在哪個埠，再把 `docker run -p` 冒號右邊對準它（nginx 是 80，quartz 是 8080）。
- **改了映像檔但跑起來還是舊畫面**：本機有快取。`docker run` 前先 `docker pull` 把新版抓下來，再重跑。

## 相關

- [[DevSecOps/09 Docker 容器應用封裝|Docker 容器應用封裝]]：手動版的 `build`／`push`／`run`，這篇把它自動化
- [[DevSecOps/02 CICD 流程|CI／CD 流程]]：CI/CD 的概念全貌（測試 → 封裝 → 儲存 → 發佈）
- [[DevSecOps/06 Git branch 與 PR 觀念|Git branch 與 PR 觀念]]：push 之前的協作規矩
- [[主題/DevSecOps|DevSecOps 主題頁]]
