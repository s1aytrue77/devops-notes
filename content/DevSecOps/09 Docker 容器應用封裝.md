---
title: Docker 容器應用封裝：從拉取到交付
date: 2026-12-17
tags:
  - DevSecOps
  - Docker
  - 實作
  - 網工班
draft: false
---

> 這天上午先用白板複習「Git 多人協作」的全貌，下午做「應用封裝 Docker」的跟著打實作（8 節、40 個動作）。這篇把兩段串起來：先看整條線怎麼接，再動手把一個部落格裝進容器、打包成自己的映像檔、推上雲端讓別人一行指令就能跑。

> 整門實作都在 **GitHub Codespaces**（雲端開發機）裡做，不用在自己電腦裝 Docker 或 Node；帳號用自己的 Docker Hub 帳號（我的是 `s1aytrue77`）。

## 今天的大圖

老師白板把一條龍畫出來：本地開發 → 推上遠端 Repo → 同仁協作與 PR 審查 → CI/CD 自動化 → **最後一段「應用封裝」就是 Docker**。

```mermaid
flowchart LR
  A["本地開發<br/>git init / add / commit / branch"] -->|"git push 推入"| R["遠端儲存庫 Repo"]
  R -->|"git clone 複製拉取"| T["同仁開發"]
  T -->|"發 PR / Code Review"| M["Merge 合併回 main"]
  M --> R
  R -->|"git fetch / pull 偵測拉回"| A
  R --> CI["CI/CD 自動化<br/>測試 → 封裝 → 儲存 → 發佈"]
  CI --> D["應用封裝 Docker<br/>（這篇的主題）"]
```

Git 協作那半邊之前整理過，這裡只複習一句、把連結放好：**改東西開 branch、走 PR 審查才合併進 main**。細節看 [[DevSecOps/06 Git branch 與 PR 觀念|Git branch 與 PR 觀念]] 和 [[DevSecOps/08 自動上線部落格課程總複習|自動上線部落格總複習]]。這篇專心講右下角那塊——**Docker**。

## 為什麼要容器

傳統上要跑一個應用，得在每台機器自己裝 Node、裝一堆套件，版本還常常對不上（「在我電腦跑得起來啊」）。容器的做法是：**把應用＋它需要的環境整包封裝起來**，別人不用裝任何東西，一行指令就能跑起一模一樣的環境。

## 核心觀念：映像檔 vs 容器

這是整門課最重要的一組概念：

- **映像檔（image）**：唯讀的「範本」，像一張光碟。
- **容器（container）**：用映像檔跑起來的「實體」，像用光碟裝出來的一台機器。同一個映像檔可以跑出很多個容器。

```mermaid
flowchart LR
  I["映像檔 image<br/>（唯讀範本）"] -->|"docker run"| C1["容器 1"]
  I -->|"docker run"| C2["容器 2"]
  C1 -->|"docker rm"| X["容器刪掉<br/>（映像檔還在，可再跑）"]
```

| 動作 | 指令 | 對象 |
| --- | --- | --- |
| 拉映像檔 | `docker pull` | 映像檔 |
| 列映像檔 | `docker images` | 映像檔 |
| 刪映像檔 | `docker rmi` | 映像檔 |
| 跑容器 | `docker run` | 容器 |
| 列容器 | `docker ps` / `docker ps -a` | 容器 |
| 刪容器 | `docker rm` | 容器 |

## 一張圖看懂：容器的九個動作

這張是整門課的「復盤地圖」——圖上只標**動作**（①～⑨），每個動作用哪個指令看下面的對照表。重點：**動作是通用的**，換成 Podman 等工具動作一樣，只是指令名字不同。

> 圖例：**Registry** 是放範本的雲端倉庫（例 Docker Hub）；**Host** 是你的主機（例 Codespace）；**Image** 是唯讀、一層層疊的範本；**compose** 一次管好幾個容器。

```mermaid
flowchart LR
  subgraph REG["映像倉庫 Registry"]
    direction TB
    r1["nginx"]
    r2["node"]
    r3["study-blog:v2"]
  end

  subgraph HOST["主機 Host"]
    direction TB
    DF["建置說明檔<br/>Dockerfile"]
    subgraph IMG["映像檔 Image"]
      direction TB
      i1["部落格程式"] --> i2["套件"] --> i3["Node 環境"] --> i4["OS 底層"]
    end
    subgraph CMP["⑨ 編排 compose"]
      direction TB
      CA["容器 A<br/>可寫層刪掉就消失<br/>埠 80"]
      CB["容器 B<br/>同範本可多開<br/>各自獨立"]
    end
    ENG["容器引擎"]
  end

  VOL["主機資料夾<br/>／資料卷"]
  USER["使用者<br/>瀏覽器"]
  ME["你<br/>終端機"]

  REG -->|"① pull 拉取"| IMG
  IMG -.->|"② push 推送"| REG
  DF -->|"③ build 建置"| IMG
  IMG -->|"④ run 執行"| CA
  IMG -->|"④ run 執行"| CB
  ME -->|"下指令"| ENG
  ENG -->|"⑤ 停／啟／刪"| CA
  ENG -->|"⑥ logs·exec"| CB
  USER -->|"⑦ -p（8080→80）"| CA
  VOL -->|"⑧ -v 掛載"| CB
```

**動作對照（以 Docker 為例）**

| 動作 | 指令 |
| --- | --- |
| ① 拉取 | `docker pull` |
| ② 推送 | `docker push` |
| ③ 建置 | `docker build` |
| ④ 執行 | `docker run` |
| ⑤ 停止／啟動／刪除 | `docker stop / start / rm` |
| ⑥ 看紀錄／進入 | `docker logs / exec` |
| ⑦ 連接埠對應 | `docker run -p 8080:80` |
| ⑧ 掛載 | `docker run -v` |
| ⑨ 編排 | `docker compose up / down` |

> 下面八段實作，就是把這九個動作一個一個親手打過一次。

## 實作一：拿現成映像檔、認識經典指令

```bash
docker version                       # 確認 Docker 可用（Client/Server 都有版本號）
docker pull node:22-slim             # 從 Docker Hub 拉 Node 22 精簡版映像檔
docker images                        # 看主機上有哪些映像檔
docker run node:22-slim node -v      # 用映像檔跑一個容器，印出 Node 版本就結束
docker ps                            # 只列「正在跑」的（這裡是空的）
docker ps -a                         # 列全部，剛剛那個 STATUS 是 Exited
docker rm 容器編號前幾碼               # 刪掉用完的容器（映像檔還在）
```

重點：`docker run 映像檔 指令` 分兩半——前半是「用這包跑一個容器」，後半是「容器起來後要做的事」；事情做完容器就結束。

## 實作二：把網站跑起來，讓別人用瀏覽器看

```bash
docker run -d --name web -p 8080:80 nginx   # 背景跑 nginx，取名 web，主機 8080 接容器 80
docker ps                                    # web 的 STATUS 是 Up
docker stop web                              # 今天先收工（容器和設定都還在）
docker start web                             # 隔天原樣開回來，不用重打參數
```

- `-d`：背景跑，終端機可以繼續用。
- `--name web`：取名字，之後好指定。
- `-p 8080:80`：**主機的 8080 接到容器的 80**（冒號左主機、右容器）。

> 在 Codespaces 要從下方「連接埠」分頁點 8080 打開，網址是 Codespaces 給的轉發網址（不是 localhost），只有自己登入看得到。

## 實作三：檢測容器——看紀錄、進去看

```bash
docker logs web                      # 看請求紀錄（一堆 GET / HTTP/1.1 200）
docker exec -it web sh               # 進到「正在跑」的容器裡（提示字元變成 #）
  ls /usr/share/nginx/html           #   看網頁資料夾
  cat /usr/share/nginx/html/index.html
  exit                               # 離開容器（容器繼續跑）
```

`run` 是用映像檔開**新**容器；`exec` 是進到**已經在跑**的容器。兩個合起來就能診斷「是連不進來，還是網站本身有問題」。

## 從主機查看容器、容器的一生

把實作三的指令放回同一張圖：管理者在主機終端機，用 `ps` 查狀態、`logs` 看日誌、`exec` 進到容器裡。

```mermaid
flowchart LR
  ADM["管理者<br/>主機終端機"] -->|"docker exec -it web sh"| WEB
  subgraph DH["Docker 主機"]
    PS["查狀態<br/>docker ps<br/>（-a 看全部）"] --> WEB["執行中的容器 web<br/>sh → nginx -t"]
    WEB --> LOG["看日誌<br/>docker logs web"]
  end
```

在容器裡打 `exit` 只是離開命令列，**網站照樣在跑**。nginx 用的 Alpine 映像檔通常只有 `sh`、沒有 `bash`，所以是 `exec -it web sh`。

容器的狀態只有三種，指令就是在它們之間切換：

```mermaid
flowchart LR
  R["執行中"] -->|"docker stop"| S["已停止"]
  S -->|"docker start"| R
  S -->|"docker rm"| X["已移除"]
```

> 停止後可以再啟動，設定都還在；**移除前先確認需要的資料已另外保存**（或本來就用 `-v` 放在主機）。

## 實作四：容器會被丟掉，資料要用掛載留住

容器是「用完即丟」的——刪掉重開，裡面改過的東西就沒了。重要資料要放在主機，用 `-v` 掛進去：

```bash
mkdir site
echo "<h1>Hello from site folder</h1>" > site/index.html
docker rm -f web
docker run -d --name web -p 8080:80 -v "$PWD/site":/usr/share/nginx/html nginx
```

`-v 主機資料夾:容器位置`——這樣在主機的編輯器改檔案，網頁重新整理就變，容器刪掉重開內容也還在，因為檔案本來就不在容器裡。

## 實作五：寫 Dockerfile，建出自己的映像檔

`Dockerfile` 是「打造映像檔的說明書」。`docker build` 照說明書做出映像檔，再 `run` 成容器：

```bash
docker build -t study-blog:v1 .          # 照 Dockerfile 建，取名 study-blog:v1
docker run -d --name blog -p 8080:8080 study-blog:v1
docker logs -f blog                       # -f 持續追蹤，Ctrl+C 只停止看、不停容器
```

最後的 **`.`（點）** 代表「用目前這個資料夾當材料」，不能漏打。

## 實作六：瘦身與加速（.dockerignore＋多階段建置）

剛建好的 v1 很大（1.53GB），因為把整套 Node 和所有套件都包進去了。兩招瘦身：

**1. `.dockerignore`**——不該送給 Docker 的東西排除掉（寫法跟 `.gitignore` 一樣）：

```
node_modules
public
.git
.quartz-cache
```

**2. 多階段建置（multi-stage build）**——第一階段用 Node 把網站 build 好，第二階段只把成品搬進輕量的 nginx，Node 和套件都不留在最後的映像檔裡：

```mermaid
flowchart LR
  subgraph B["第一階段 build（node:22-slim）"]
    S1["npm install"] --> S2["npx quartz build"] --> S3["產出 public/"]
  end
  S3 -->|"COPY --from=build"| N["第二階段（nginx:alpine）<br/>只留 public + nginx"]
  N --> V2["study-blog:v2<br/>（比 v1 小非常多）"]
```

`Dockerfile.site`：

```dockerfile
FROM node:22-slim AS build
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN npm install
COPY . .
RUN npx quartz build

FROM nginx:alpine
COPY --from=build /usr/src/app/public /usr/share/nginx/html
```

```bash
docker build -f Dockerfile.site -t study-blog:v2 .
docker images study-blog                  # v2 比 v1 小非常多
docker run -d --name site -p 8081:80 study-blog:v2
```

## 實作七：推上 Docker Hub 交付

把映像檔推到雲端倉庫，**別人什麼都不用裝、一行就能跑**：

```mermaid
flowchart LR
  M["我的映像檔<br/>study-blog:v2"] -->|"docker tag + docker push"| H["Docker Hub<br/>s1aytrue77/study-blog:v2"]
  H -->|"docker run（同事一行）"| CO["同事主機<br/>自動 pull 並跑起來"]
```

```bash
docker login                                       # 依畫面代碼到瀏覽器登入（帳密自己處理）
docker tag study-blog:v2 s1aytrue77/study-blog:v2  # 多取一個帶帳號的名字（不是複製）
docker push s1aytrue77/study-blog:v2               # 推上去（到網頁確認 Tags、可見度 Public）
# 同事端：
docker run -d -p 8080:80 s1aytrue77/study-blog:v2  # 主機沒有就自動從 Docker Hub 拉
docker logout                                      # 練習完登出
```

> `tag` 只是幫同一包多取一個名字，`docker images` 看兩列 IMAGE ID 一樣。登入權杖若不小心外洩，要馬上到 Docker Hub 刪掉重建。

## 實作八：用 compose 一份檔案管容器

一長串 `docker run` 參數，寫成一份好讀的 `compose.yaml`，一行啟動、一行收工：

```yaml
services:
  writer:
    build: .
    ports:
      - "8080:8080"
      - "3001:3001"
    volumes:
      - ./content:/usr/src/app/content
```

```bash
docker compose up -d        # 一行啟動（對照：build→一個容器、ports→兩個 -p、volumes→-v）
docker compose ps           # 看這份 compose 管的容器
docker compose down         # 一行收工（連自動建的網路也一起刪，映像檔和內容還在）
```

> ⚠️ YAML 的**縮排一定要用空格、不能用 Tab**，這是最容易踩的雷。`3001` 是預覽用來通知瀏覽器自動重新整理的埠。

## 遇到的問題與解法

- **`npm ci` 建置失敗（exit code 1）**：`Dockerfile.site` 照講義寫 `RUN npm ci`，但 `npm ci` 很嚴格，`package-lock.json` 跟 `package.json` 只要有一點對不上就直接失敗（這個範本就是這情況，不是打錯）。改成 **`RUN npm install`**（寬鬆版，會順手修正）後就建置成功。這也呼應原始 `Dockerfile` 本來就是用 `npm install`。
- **`port is already allocated`（埠被佔用）**：`docker run -p 8080:80` 或 `docker compose up` 報這個，代表 8080 已經被另一個還在跑的容器佔走。先 `docker ps` 找到佔用的那一列、`docker rm -f 容器名` 收掉，再重跑就好。整天遇到兩次，都是舊容器忘了收。
- **部落格打開 404**：這個其實是網址打錯——開成了 `s1aytrue77.github.io/devops-notes/`，但我的線上站在 **`/study-blog/`**。要分清楚三個「部落格」：**GitHub Pages 線上站**（`…/study-blog/`）、**Codespaces 裡的容器**（連接埠 8080/8081）、**本機預覽**，網址各不一樣。
- **Codespace 會吃免費時數**：用完記得到 <https://github.com/codespaces> 把它「Stop」（只是停止，檔案和映像檔都還在，下次點開即可）；閒置 30 分鐘也會自動停。確定以後都不用了才選「Delete」。

## 相關

- [[DevSecOps/08 自動上線部落格課程總複習|自動上線部落格課程總複習]]：Git 協作那半邊的整理
- [[DevSecOps/06 Git branch 與 PR 觀念|Git branch 與 PR 觀念]]：白板上「發 PR → 審查 → 合併 main」的細節
- [[DevSecOps/02 CICD 流程|CI／CD 流程]]：容器封裝前的「測試→封裝→儲存→發佈」
- [[主題/DevSecOps|DevSecOps 主題頁]]
