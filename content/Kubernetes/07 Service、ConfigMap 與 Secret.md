---
title: Service、ConfigMap 與 Secret
date: 2026-12-18
tags:
  - Kubernetes
  - YAML
  - 網工班
draft: false
---

> Kubernetes 課程第 7 篇。Pod 會一直換 IP，所以要用 Service 給它一個固定入口；程式的設定和密碼不要包進映像檔，所以要用 ConfigMap 和 Secret 從外面塞進去。最後附上課程的 kubectl 速查表。

## 一、Service：給一群 Pod 一個固定入口

Pod 隨時會重建、擴展，IP 一直變。Service 用 **Label Selector** 圈出一群 Pod，給它們一個不會變的**虛擬 IP（Cluster IP）**和 DNS 名稱：

```mermaid
flowchart LR
  U["叢集外的使用者"] -->|"任一節點 IP:30001<br/>（NodePort）"| SVC
  IN["叢集內其他 Pod"] -->|"nginx:80<br/>（Cluster IP）"| SVC
  SVC["Service nginx<br/>selector: app=nginx<br/>port 80"] -->|"targetPort 80"| P1["Pod 10.244.1.5"]
  SVC --> P2["Pod 10.244.2.7"]
  SVC --> P3["Pod 10.244.2.8"]
```

| 欄位 | 意思 |
| --- | --- |
| `port` | Service 自己（Cluster IP）開的 port |
| `targetPort` | 轉到 Pod 上的哪個 port |
| `nodePort` | NodePort 類型時，每個節點對外開的 port（30000～32767） |
| Endpoints | 實際被轉送的 Pod IP:Port 清單，Pod 換了會自動更新 |

### 四種類型

| 類型 | 誰連得到 | 說明 |
| --- | --- | --- |
| **ClusterIP**（預設） | 只有叢集內 | 給內部服務用，例如資料庫 |
| **NodePort** | 叢集外 | **每個節點**都開同一個 port，連任一台都會轉進來 |
| **LoadBalancer** | 叢集外 | 由雲端廠商（或 F5 之類的設備）提供一個外部 IP，平均分到各節點 |
| Ingress（另一種物件） | 叢集外 | NodePort 太多不好管時，用一個入口依網址分流 |

```bash
kubectl create deployment nginx --image=nginx
kubectl expose deployment nginx --port=80                    # 預設 ClusterIP
kubectl expose deployment nginx --port=80 --type=NodePort    # 直接建 NodePort
kubectl edit svc nginx                                       # 把 type 改成 NodePort
kubectl get svc nginx                                        # 80:3xxxx/TCP
kubectl get endpoints nginx                                  # 看後面接了哪些 Pod
```

### 驗證服務發現（Lab 11）

```bash
kubectl run -it busybox --image=busybox --rm --restart=Never -- sh
/ # ping nginx                                  # 用 Service 名稱
/ # ping nginx.default.svc.cluster.local        # 完整名稱
```

刪掉一個 nginx Pod 再看 `kubectl get endpoints`，會發現新 Pod 的 IP 自動補進去，而 Service 名稱完全不用改。

> 建一個用完就刪的 busybox Pod（`--rm`）是很好用的除錯技巧：從叢集內部 ping、curl 其他服務。

## 二、ConfigMap：把設定從映像檔拆出來

同一個映像檔，在開發、測試、正式環境要連不同的資料庫。把這些設定放在 ConfigMap，啟動時才塞進容器：**映像檔不用改，換環境只換 ConfigMap**。這就是「低耦合」。

```mermaid
flowchart LR
  IMG["同一個映像檔"] --> DEV["開發環境 Pod"]
  IMG --> PROD["正式環境 Pod"]
  CM1["ConfigMap（開發）<br/>DB_HOST=dev-db"] --> DEV
  CM2["ConfigMap（正式）<br/>DB_HOST=prod-db"] --> PROD
```

### 建立

```bash
kubectl create configmap mydb-env --from-literal=TZ=Asia/Taipei   # 從指令
kubectl create configmap mydb-env --from-env-file=mydb_env         # 從 KEY=VALUE 檔
kubectl create configmap nginx-conf --from-file=default.conf       # 整個檔案
```

> ConfigMap 名稱只能用小寫字母、數字和 `-`，**不能有底線 `_`**（檔名 `mydb_env` 可以，物件名要寫 `mydb-env`）。

### 兩種用法

```yaml
# ① 當環境變數
containers:
- name: mydb
  image: mariadb:10.5
  env:
  - name: TZ
    valueFrom:
      configMapKeyRef:
        name: mydb-env
        key: TZ

# ② 當檔案掛進目錄
  volumeMounts:
  - name: config
    mountPath: /config
volumes:
- name: config
  configMap:
    name: mydb-account
```

要把兩個 ConfigMap 放進**同一個目錄**，用 `projected` volume 把多個來源合在一起。

## 三、Secret：放密碼、Token、金鑰

用法跟 ConfigMap 幾乎一樣，只是專門放機敏資料：

```bash
kubectl create secret generic mydb-pwd --from-literal=MYSQL_ROOT_PASSWORD=<密碼>
```

```yaml
env:
- name: MYSQL_ROOT_PASSWORD
  valueFrom:
    secretKeyRef:
      name: mydb-pwd
      key: MYSQL_ROOT_PASSWORD
```

| 類型 | 用途 |
| --- | --- |
| Opaque（generic） | 一般密碼、金鑰 |
| `kubernetes.io/dockerconfigjson` | 私有 Registry 的登入資訊 |
| `kubernetes.io/service-account-token` | ServiceAccount 的 Token，自動掛到 Pod 的 `/run/secrets/kubernetes.io/serviceaccount` |

> ⚠️ **Secret 只是 base64 編碼，不是加密**。有權限 `kubectl get secret -o yaml` 的人，一行 `base64 --decode` 就看得到原文。所以要用 RBAC 限制誰能讀 Secret，YAML 也不要推到公開的 Git。這跟 [[DevSecOps/07 不小心推出敏感檔的補救|不小心推出敏感檔的補救]] 是同一件事。

| | ConfigMap | Secret |
| --- | --- | --- |
| 放什麼 | 一般設定（時區、資料庫主機名稱） | 密碼、Token、金鑰 |
| 存法 | 明文 | base64 編碼 |
| 用法 | 環境變數或 Volume | 環境變數或 Volume |

## 四、kubectl 速查表

| 想做的事 | 指令 |
| --- | --- |
| 查物件 | `kubectl get pods -o wide`、`-n <ns>`、`-A`（全部命名空間）、`-w`（持續看） |
| 看全部 | `kubectl get all` |
| 看詳細和事件 | `kubectl describe pod <名稱>`、`kubectl get events` |
| 看日誌 | `kubectl logs <pod> -f --tail=100` |
| 進容器 | `kubectl exec -it <pod> -- bash` |
| 改物件 | `kubectl edit <種類> <名稱>` |
| 刪物件 | `kubectl delete pod <名稱>`、`kubectl delete pods --all` |
| 產生 YAML | `kubectl create deployment nginx --image=nginx --dry-run=client -o yaml > a.yaml` |
| 匯出現有物件 | `kubectl get deployment nginx -o yaml > nginx.yaml` |
| 依檔案建立／更新 | `kubectl create -f`（存在會報錯）、`kubectl apply -f`（存在就更新） |
| Label／註解／污點 | `kubectl label`、`kubectl annotate`、`kubectl taint`，最後加 `-` 是移除 |

## 我的踩雷整理

- NodePort 開了卻連不到：防火牆擋住 30000～32767，或 Service 的 selector 跟 Pod 的 Label 對不上（`kubectl get endpoints` 會是空的）。
- 建 ConfigMap 名稱有底線被拒絕：改成 `-`。
- 改了 ConfigMap，Pod 裡的環境變數沒變：環境變數只在 Pod 啟動時讀一次，要重建 Pod。
- 以為 Secret 很安全就隨便給人看 YAML：base64 一解就是明文。

## 自我檢測

1. 為什麼不能直接用 Pod IP 連服務？Service 怎麼知道要轉給哪些 Pod？
2. port、targetPort、nodePort 差在哪？
3. ClusterIP 和 NodePort 差在哪？NodePort 的範圍是多少？
4. ConfigMap 的兩種用法？為什麼要把設定從映像檔拆出來？
5. Secret 是加密的嗎？要怎麼保護它？

<details>
<summary>參考答案</summary>

1. Pod 重建或擴展時 IP 會變；Service 用 Label Selector 找 Pod，結果列在 Endpoints。
2. port 是 Service 的 port；targetPort 是 Pod 上的 port；nodePort 是每個節點對外開的 port。
3. ClusterIP 只有叢集內能連；NodePort 在每個節點開 port 讓外部連；範圍 30000～32767。
4. 當環境變數或掛成檔案；同一個映像檔可以用在不同環境，也避免機敏設定被包進映像檔。
5. 不是，只是 base64 編碼；用 RBAC 限制讀取權限，不要把 Secret 的 YAML 放到公開的地方。

</details>

## 相關

- [[Kubernetes/06 Deployment 與 Pod 調度|上一篇：Deployment 與 Pod 調度]]
- [[Kubernetes/08 實作 在 Kubernetes 架設 WordPress|下一篇：實作 在 Kubernetes 架設 WordPress]]
- [[主題/Kubernetes|Kubernetes 主題頁]]
