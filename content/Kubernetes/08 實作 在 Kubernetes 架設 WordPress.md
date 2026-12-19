---
title: 實作：在 Kubernetes 架設 WordPress 部落格
date: 2026-12-18
tags:
  - Kubernetes
  - 實作
  - NFS
  - 網工班
draft: false
---

> Kubernetes 課程第 8 篇，對應課本 Lab 11～20。把前面學的全部串起來：用 ConfigMap 和 Secret 放設定與密碼、用 hostPath（放在 NFS 共用目錄上）讓資料落地、用 Service 讓 WordPress 找到資料庫、再用 NodePort 讓瀏覽器打得開，最後練習備份和還原。

## 一、完成後的樣子

```mermaid
flowchart TB
  B["瀏覽器<br/>http://任一節點:NodePort"] --> SW["Service myweb<br/>NodePort"]
  SW --> WP["Deployment myweb<br/>WordPress Pod"]
  WP -->|"WORDPRESS_DB_HOST=mydb<br/>（用服務名稱）"| SD["Service mydb<br/>3306"]
  SD --> DB["Deployment mydb<br/>MariaDB Pod"]
  CM1["ConfigMap mydb-env<br/>TZ"] -.-> DB
  SEC["Secret mydb-pwd<br/>root 密碼"] -.-> DB
  CM2["ConfigMap wordpress-env<br/>DB 名稱、帳號、主機"] -.-> WP
  DB -.->|"/var/lib/mysql"| V1[("/data/db<br/>NFS 共用")]
  WP -.->|"/var/www/html"| V2[("/data/wordpress<br/>NFS 共用")]
```

> 跟 [[Kubernetes/01 從虛擬機到容器|第 1 篇的 Docker 版 WordPress]] 比較：Docker 版用 `--link` 和 `-e` 寫死在指令裡；K8s 版用 Service 名稱找資料庫，設定和密碼放 ConfigMap／Secret，而且 Pod 掛了會自動重建。

## 二、前置：NFS 共用目錄

Pod 可能被排到任何一台 Worker，用 hostPath 時每台的 `/data` 都要看到同一份資料，所以讓 Master 用 NFS 分享 `/data`，Worker 都掛上去：

```bash
# 所有節點
yum install -y nfs-utils
mkdir -p /data

# Master
mkdir -p /data/db /data/wordpress
echo '/data *(rw,no_root_squash)' >> /etc/exports
systemctl enable --now nfs-server rpcbind
exportfs -av

# Worker：/etc/fstab 加一行後掛載
# master:/data  /data  nfs  defaults,_netdev  0 0
mount -a && df -h
```

> `*(rw,no_root_squash)` 代表任何主機都能以 root 寫入，只適合封閉的練習環境。NFS 的設定細節在 [[主題/Linux 系統管理|Linux 系統管理]] 學過。

## 三、步驟與設定表

| Lab | 步驟 | 關鍵設定 |
| --- | --- | --- |
| 12 | 建 ConfigMap、Secret 給資料庫用 | `mydb-env`（TZ）、`mydb-pwd`（MYSQL_ROOT_PASSWORD） |
| 12 | 建 mydb Deployment，掛上環境變數 | `configMapKeyRef`、`secretKeyRef` |
| 13 | 資料落地 | hostPath `/data/db` → `/var/lib/mysql` |
| 13 | 進資料庫建 `wp` 資料庫 | `kubectl exec -it <mydb-pod> -- bash` → `mysql -uroot -p` |
| 14 | 建 mydb 的 Service | `kubectl expose deployment mydb --port=3306` |
| 15 | 建 ConfigMap 給 WordPress | `WORDPRESS_DB_NAME=wp`、`_USER`、`_HOST=mydb` |
| 16 | 建 myweb Deployment，掛環境變數 | `configMapKeyRef` 一個一個對應 |
| 17 | 資料落地 | hostPath `/data/wordpress` → `/var/www/html` |
| 18 | 建 myweb 的 Service，改 NodePort | `kubectl expose deployment myweb --port=80` → `edit svc` |
| 19 | 開瀏覽器完成 WordPress 安裝 | 不會再問資料庫設定，因為已經用環境變數帶入 |
| 20 | 備份、刪除、還原 | `get -o yaml` → `delete` → `apply -f` |

### 資料庫（mydb）

```bash
kubectl create configmap mydb-env --from-literal=TZ=Asia/Taipei
kubectl create secret generic mydb-pwd --from-literal=MYSQL_ROOT_PASSWORD=<密碼>
kubectl create deployment mydb --image=mariadb:10.5
kubectl edit deployment mydb        # 加入下面的 env 和 volume
```

```yaml
    spec:
      containers:
      - name: mariadb
        image: mariadb:10.5
        args: ["--character-set-server=utf8mb4"]
        env:
        - name: MYSQL_ROOT_PASSWORD
          valueFrom:
            secretKeyRef: {name: mydb-pwd, key: MYSQL_ROOT_PASSWORD}
        - name: TZ
          valueFrom:
            configMapKeyRef: {name: mydb-env, key: TZ}
        volumeMounts:
        - name: mydb-data
          mountPath: /var/lib/mysql
      volumes:
      - name: mydb-data
        hostPath:
          path: /data/db
          type: Directory
```

> 第一次 `create deployment mydb` 時 Pod 會一直失敗，因為 MariaDB 映像**一定要設 root 密碼**才肯啟動。這正是 Lab 要你觀察的：用 `kubectl describe pod`、`kubectl logs` 看原因，再把 Secret 掛進去。

### 網站（myweb）

```bash
# wordpress_env 檔內容：WORDPRESS_DB_NAME=wp、WORDPRESS_DB_USER=root、
#                       WORDPRESS_DB_HOST=mydb、WORDPRESS_DB_PASSWORD=<密碼>
kubectl create configmap wordpress-env --from-env-file=wordpress_env
kubectl create deployment myweb --image=wordpress
kubectl edit deployment myweb       # 加入 env（configMapKeyRef）和 hostPath volume
kubectl expose deployment myweb --port=80
kubectl edit svc myweb              # type: NodePort
kubectl get svc                     # 看到 80:3xxxx/TCP
```

> 課堂為了方便把 WordPress 的資料庫密碼也放在 ConfigMap，正式做法應該跟資料庫一樣放 Secret，用 `secretKeyRef` 帶入。

### 備份與還原（Lab 20）

```bash
kubectl get deployment mydb -o yaml > deploy-mydb.yaml
kubectl get deployment myweb -o yaml > deploy-myweb.yaml
kubectl delete deployment mydb myweb         # 網站馬上連不到
kubectl apply -f deploy-mydb.yaml
kubectl apply -f deploy-myweb.yaml           # 網站和文章都回來了
```

文章還在，是因為資料存在 `/data`（NFS），刪掉的只是 Pod。**「設定」存成 YAML、「資料」存在持久卷**，兩個都有，服務就救得回來。

## 四、除錯流程

```mermaid
flowchart TB
  A["kubectl get pods<br/>看 STATUS"] --> B{"狀態？"}
  B -->|"Pending"| C["describe pod 看事件<br/>資源不夠、nodeSelector、污點"]
  B -->|"ImagePullBackOff"| D["映像檔名稱或版本打錯<br/>或下載次數被限制"]
  B -->|"CrashLoopBackOff"| E["kubectl logs 看程式錯誤<br/>例如沒設資料庫密碼"]
  B -->|"Running 但連不到"| F["get endpoints 是否為空<br/>selector／port 對不對"]
```

## 我的踩雷整理

- mydb 一直 CrashLoopBackOff：沒設 `MYSQL_ROOT_PASSWORD`，或 Secret 的名稱、key 打錯。
- hostPath 的 Pod 起不來：`type: Directory` 要求目錄**已經存在**，Worker 上沒有 `/data/db`（NFS 沒掛好）。
- WordPress 顯示「資料庫連線錯誤」：`WORDPRESS_DB_HOST` 要填 Service 名稱 `mydb`，而且 `wp` 資料庫要先建好。
- 重建 Pod 後文章不見：資料沒落地，`/var/www/html` 或 `/var/lib/mysql` 沒掛 volume。
- `kubectl edit` 存檔後沒反應：YAML 縮排錯了，編輯器會在檔案最上面寫出錯誤原因。

## 自我檢測

1. 為什麼要用 NFS 讓每台 Worker 都掛同一個 `/data`？
2. WordPress 是怎麼找到資料庫的？`WORDPRESS_DB_HOST` 應該填什麼？
3. 第一次建 mydb 為什麼失敗？要用哪兩個指令查原因？
4. Lab 20 刪掉 Deployment 再 apply 回來，為什麼文章還在？
5. Pod 狀態是 Running，但瀏覽器連不到，你會先查什麼？

<details>
<summary>參考答案</summary>

1. Pod 可能被排到任何一台，hostPath 是讀那台本機的目錄，共用 NFS 才能讓每台看到同一份資料。
2. 透過 Service 的 DNS 名稱；填 `mydb`。
3. MariaDB 沒有設定 root 密碼不會啟動；`kubectl describe pod`、`kubectl logs`。
4. 資料存在 NFS 的 `/data`，刪除的只是 Pod 和 Deployment，設定再用 YAML 還原。
5. Service 的類型與 NodePort、`kubectl get endpoints` 是否有 Pod、selector 和 targetPort 對不對、防火牆。

</details>

## 相關

- [[Kubernetes/07 Service、ConfigMap 與 Secret|上一篇：Service、ConfigMap 與 Secret]]
- [[DevSecOps/12 自己寫 Dockerfile 打造網站服務|DevSecOps：自己打造網站服務（compose 版）]]
- [[主題/Kubernetes|Kubernetes 主題頁]]
