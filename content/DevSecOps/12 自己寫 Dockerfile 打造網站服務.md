---
title: 自己打造網站服務：Dockerfile 與 compose
date: 2026-12-18
tags:
  - DevSecOps
  - Docker
  - 實作
  - Nginx
  - 網工班
draft: false
---

> Docker 課單元五（5-1～5-3）。前面都是拿現成的映像檔、或照著別人的 Dockerfile 建；這次**從零自己寫一份**，做出專門的網站服務（有讓程式確認「網站還活著」的檢查網址），再用 compose 加一個自動檢查的服務，讓兩個容器**用名字找到對方**。

## 白板大圖：這個單元在做什麼

課堂白板重畫。整個單元分三層，就是 5-1 到 5-3 的順序：

```mermaid
flowchart LR
  L1["① Dockerfile<br/>做映像檔的說明書<br/>（5-1）"] --> L2["② Docker Compose<br/>多個服務一起管<br/>（5-3 web＋checker）"] --> L3["③ 監控告警<br/>checker 盯著網站<br/>（000／200）"]
```

先記住一件事：**程式＋Dockerfile，交給 Build，就會做出映像檔**。

```mermaid
flowchart LR
  P["程式"] --> B["Build"]
  DF["Dockerfile<br/>（說明書）"] --> B
  B --> I["Docker Image"]
```

拿自己的部落格來比，原本的做法和今天的做法差在最後交出去的東西：

**原本：GitHub Pages**（交出去的是一包網頁檔）

```mermaid
flowchart LR
  M1["md 文章"] --> B1["Build<br/>md → html"] --> F1["網頁資料夾"] --> GP["GitHub Pages"]
  R1["讀者"] -->|"連進來看"| GP
```

**今天：Docker 版**（交出去的是映像檔）

```mermaid
flowchart LR
  M2["md 文章"] --> B2["Build"]
  D2["Dockerfile<br/>FROM nginx<br/>COPY 網頁"] --> B2
  B2 --> I2["Image"] -->|"push"| HUB["Docker Hub"] -->|"pull"| SV["Server<br/>跑成容器"]
  R2["使用者"] -->|"連進來看"| SV
```

| | 原本 | Docker 版 |
| --- | --- | --- |
| 交出去的東西 | 一包網頁檔 | 裝好 nginx＋網頁的映像檔 |
| 放在哪 | GitHub Pages | Docker Hub → 任何一台 Server |
| 好處 | 簡單、免費 | 哪台主機都能跑，環境一模一樣 |

> Java、Python 這些程式一樣要先 Build，道理相同：先有 Dockerfile 才有 Image；服務一多就用 Compose 一起管；再加一個服務盯著網站，就是監控告警。

## 目標

要一包「nginx＋自己的設定＋部落格」的映像檔，而且：

- 有個 `/healthz` 網址，監控程式打它就知道網站活著
- 建置時就檢查設定有沒有寫錯，不要等上線才發現
- 註明它在哪個埠服務，拿到映像檔的人不用猜
- 上線的映像檔不要帶整套 Node

## Dockerfile 指令速查

| 指令 | 用來做什麼 |
| --- | --- |
| `FROM` | 從一個現成映像檔開始，不用從零裝環境 |
| `COPY` | 把專案裡的檔案放進映像檔 |
| `RUN` | **建置時**執行指令（例如檢查設定），失敗就建不起來 |
| `EXPOSE` | 註明容器在哪個埠服務（說明用，不寫也能跑） |
| `WORKDIR` | 之後的指令都在容器裡這個資料夾做 |
| `FROM … AS 名稱` | 多段建置時幫這一段取名 |
| `COPY --from=名稱` | 只從前一段搬成品過來 |
| `CMD` | **容器啟動時**要跑的指令（nginx 映像檔本來就有，自己不用寫） |

> `RUN` 和 `CMD` 最容易搞混：`RUN` 是**做映像檔的時候**跑一次，`CMD` 是**每次開容器的時候**跑。

## 先搞懂建置指令的兩個參數

```bash
docker build -t my-web:v1 -f web/Dockerfile .
```

```mermaid
flowchart LR
  DOT["最後的 .<br/>建置材料<br/>＝專案最外層"] --> BUILD["docker build"]
  F["-f web/Dockerfile<br/>用哪一份說明書"] --> BUILD
  BUILD --> IMG["映像檔<br/>my-web:v1"]
```

- `-t`：映像檔的名字和標籤。
- `-f`：指定 Dockerfile 在哪（不是放在最外層、或有好幾份時要用）。
- 最後的 `.`：**材料是專案最外層**。所以 Dockerfile 雖然放在 `web/` 裡，`COPY` 的路徑還是要從最外層寫起，例如 `web/default.conf`，寫成 `default.conf` 會找不到。

## 第一步：網站設定（health check）

在 `web/default.conf` 放一份 nginx 設定，重點只有兩件事：

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    location / {
        try_files $uri $uri.html $uri/ =404;   # 網址沒帶 .html 就自動補上再找
    }
    location = /healthz {
        return 200 "ok\n";                       # 檢查網址：直接回 200
    }
}
```

- 部落格的網址不帶 `.html`，nginx 要自己補上，點文章才不會 404。
- `/healthz` 不讀任何檔案，直接回 `ok`。以後監控程式定時打這個網址就好。

## 第二步：只有一個 FROM（v1）

```dockerfile
FROM nginx:alpine
COPY web/default.conf /etc/nginx/conf.d/default.conf
COPY content/某篇文章.md /usr/share/nginx/html/
RUN nginx -t
EXPOSE 80
```

```bash
docker build -t my-web:v1 -f web/Dockerfile .
docker run -d --name my-web -p 8080:80 my-web:v1
curl localhost:8080/healthz          # 回 ok
```

`/healthz` 正常了，但打開文章會看到原封不動的 `---`、`##`：**nginx 只會照原樣送檔案，不會把 Markdown 變成網頁**。要排版好的網頁，得先有人把它「建」出來。

## 第三步：兩個 FROM，多階段建置（v2）

前面加一段用 Node 把部落格建成網頁，後面的 nginx 段只搬成品：

```mermaid
flowchart LR
  subgraph S1["① 建置段"]
    direction TB
    N0["node:22-slim"] --> A["裝套件"] --> B["quartz build"] --> C["public/<br/>建好的網頁"]
  end
  subgraph S2["② 上線段"]
    direction TB
    N1["nginx:alpine"] --> D["放 default.conf"] --> E["放網頁"] --> G["nginx -t 檢查"]
  end
  C -->|"COPY --from=build"| E
  G --> V2["my-web:v2<br/>只有 nginx＋網頁"]
```

```dockerfile
FROM node:22-slim AS build
WORKDIR /usr/src/app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx quartz build

FROM nginx:alpine
COPY web/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /usr/src/app/public /usr/share/nginx/html
RUN nginx -t
EXPOSE 80
```

```bash
docker rm -f my-web                  # 先收掉 v1
docker build -t my-web:v2 -f web/Dockerfile .
docker run -d --name my-web -p 8080:80 my-web:v2
```

打開 8080 就是排版好的部落格，Markdown 變成網頁這件事是在**第一段建置時**完成的。第一段用完就丟，所以 Node 和套件都不在最後的映像檔裡，又小又少了一堆用不到的東西。

> 這跟 [[DevSecOps/09 Docker 容器應用封裝|第 09 篇]]實作六的多階段建置是同一招；這次多了自己的 nginx 設定、`RUN nginx -t` 和 `EXPOSE`。

## 第四步：讀懂別人的 Dockerfile

接手專案常常第一件事就是讀它的 Dockerfile。拿 Quartz 附的那份跟自己寫的對照：

| | 自己寫的 | Quartz 附的 |
| --- | --- | --- |
| 幾段 | 兩個 FROM | 兩個 FROM |
| 多的東西 | 自訂 nginx 設定、`nginx -t` | 多裝 git（裝外掛要用） |
| `CMD` | 不用寫（nginx 本來就有） | 有：容器啟動時建站並開預覽 |
| `EXPOSE` | 有寫 80 | **沒寫**，別人得自己猜埠 |

## 常見地雷

- **`COPY` 找不到檔案**：材料是最外層的 `.`，路徑要從最外層寫起（`web/default.conf`）。
- **`curl` 出現 `Connection reset`**：容器剛啟動還沒準備好，等一兩秒再打。
- **打開 8080 還是 nginx 歡迎頁**：瀏覽器留著舊頁面，`Ctrl+Shift+R` 強制重新整理。
- **`docker run` 說名字已經被用了**：前一版容器還在，先 `docker rm -f`。
- **`npm ci` 失敗**：lock 檔跟 `package.json` 對不上時 `npm ci` 會直接失敗，[[DevSecOps/09 Docker 容器應用封裝|第 09 篇]]遇過，改用 `npm install` 可以過。

## 讓多個服務一起運作：compose 與服務名字

網站做好了，再加一個「每 10 秒自動檢查 `/healthz`」的服務，網站一掛就看得出來。兩個服務寫進同一份編排檔，一起開、一起收。

### 先看地圖：誰在哪、怎麼找到對方

```mermaid
flowchart LR
  BR["瀏覽器／終端機"] -->|"主機的 8080"| WEB
  subgraph NET["網路 mysite_default"]
    WEB["my-web<br/>容器自己的 80"]
    CHK["checker<br/>每 10 秒 curl"]
    CHK -->|"用服務名字 my-web ✅"| WEB
    CHK -.->|"localhost:8080 ❌"| SELF["繞回 checker 自己<br/>找不到網站"]
  end
```

- **主機的門**：瀏覽器從主機的 8080 進來，再轉到網站容器的 80。
- **同一份編排檔 → 同一個網路**：專案叫 `mysite`，網路就叫 `mysite_default`。
- **localhost 的陷阱**：在容器裡打 `localhost`，指的是**那個容器自己**，不是網站、也不是主機。
- **用服務名字找**：同一個網路上直接寫服務名字，Docker 會把名字對到那個容器，連的是它自己的 80。

### 編排檔（compose.site.yaml，放在專案最外層）

```yaml
name: mysite
services:
  my-web:
    container_name: my-web
    build:
      context: .
      dockerfile: web/Dockerfile
    ports:
      - "8080:80"
  checker:
    container_name: checker
    image: curlimages/curl
    command: sh -c 'while true; do curl -s -o /dev/null -w "%{http_code}\n" http://my-web/healthz; sleep 10; done'
```

| 欄位 | 做什麼 |
| --- | --- |
| `name` | 這組服務的專案名稱，網路會叫「名稱_default」 |
| `container_name` | 容器直接叫這個名字，不會變成 `mysite-my-web-1` |
| `build`（`context`／`dockerfile`） | 等於 `docker build` 的 `.` 和 `-f` |
| `image` | 直接用現成映像檔，不用自己建 |
| `command` | 容器啟動後一直做的事 |
| `ports` | 主機的門接到容器的門 |

### 指令與實際看到的結果

```bash
docker compose -f compose.site.yaml up -d          # 一起開（第一次會先建置 my-web）
docker compose -f compose.site.yaml ps             # 兩個都在跑
docker compose -f compose.site.yaml logs checker   # 每 10 秒一行狀態碼
docker network ls                                  # 看得到 mysite_default
docker compose -f compose.site.yaml stop my-web    # 停掉網站
docker compose -f compose.site.yaml start my-web   # 再開回來
docker compose -f compose.site.yaml down           # 兩個容器＋網路一起收
```

```mermaid
flowchart LR
  A["網址寫 localhost:8080<br/>紀錄全是 000"] -->|"改成服務名字<br/>再 up -d"| B["紀錄變 200"]
  B -->|"stop my-web"| C["變回 000<br/>十幾秒內就發現"]
  C -->|"start my-web"| B
```

- 改了編排檔要**存檔再 `up -d` 一次**，只會重開有改到的服務，網站照樣在跑。
- `-f` 指定用哪一份編排檔；不加就會用寫作用的 `compose.yaml`，兩份互不影響。
- `down` 時 checker 要等大約 10 秒才停，正常。

### 我實際踩到的雷

- **編排檔放錯地方**：不小心放進 `.github/workflows/`。它要放在專案最外層，`-f compose.site.yaml` 才找得到。
- **YAML 縮排錯**：YAML 靠空格決定層級，兩個服務要對齊在 `services:` 底下，而且不能用 Tab。
- **改到舊的那一份**：編輯器開的是舊路徑的檔案。改之前先看分頁上方的路徑，確認是真正要跑的那份。
- **紀錄一直是 `000`**：網址寫成 `localhost` 或主機的 8080。同一份編排檔的服務要用**服務名字**找對方。

> 監控找錯地方會一直假警報，比沒有監控還誤事。

## 相關

- [[DevSecOps/09 Docker 容器應用封裝|Docker 容器應用封裝]]：九個動作、多階段建置第一次出現的地方
- [[DevSecOps/10 GitHub Actions 自動推送 Docker 映像檔|GitHub Actions 自動推送 Docker 映像檔]]：把 build／push 交給 CI 自動做
- [[DevSecOps/11 今日複習 手動封裝到自動化|今日複習：手動封裝到自動化]]
- [[主題/DevSecOps|DevSecOps 主題頁]]
