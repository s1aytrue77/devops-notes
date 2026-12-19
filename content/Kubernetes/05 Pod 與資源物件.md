---
title: Pod 與資源物件：YAML、探針、Label、Namespace
date: 2026-12-18
tags:
  - Kubernetes
  - YAML
  - 網工班
draft: false
---

> Kubernetes 課程第 5 篇。在 K8s 裡所有東西都是「資源物件」，用 YAML 描述。這篇從 YAML 的寫法開始，認識最小單位 Pod 和它的生命週期、用探針檢查容器健不健康，再用 Label 幫物件分類、用 Namespace 和資源配額把叢集切給不同團隊。

## 一、YAML 四個必備欄位

```yaml
apiVersion: v1          # ① 用哪一版 API（v1 穩定版；v1beta1 測試版）
kind: Pod               # ② 物件種類：Pod、Deployment、Service、Namespace…
metadata:               # ③ 描述：名字、標籤
  name: web
  labels:
    app: web
spec:                   # ④ 規格：你要的樣子
  containers:
  - name: web           # 「-」開頭代表清單裡的一項
    image: nginx
    ports:
    - containerPort: 80
```

| 符號 | 意思 |
| --- | --- |
| `key: value` | 對應（map） |
| `- ` | 清單（list）的一項，減號後面要空一格 |
| `---` | 一個檔案裡分隔多個物件 |
| `#` | 註解 |

> **縮排一律用空白，而且整份檔案的縮排數要一致**（例如都用兩格）。縮排錯了 K8s 會直接拒絕。不想手寫的話，用 `kubectl ... --dry-run=client -o yaml` 讓它產生範本。

## 二、Pod：K8s 的最小單位

- K8s 調度和管理的最小單位是 **Pod**，不是容器。
- 一個 Pod 通常放一個容器；也可以放多個**緊密合作**的容器，它們**共用網路（同一個 IP）和 Volume**。
- Pod 本身不會自癒，通常不直接建 Pod，而是交給 Deployment 之類的控制器管理。

```mermaid
flowchart LR
  D["Deployment"] --> RS["ReplicaSet"] --> P1["Pod"]
  RS --> P2["Pod"]
  subgraph P1
    direction TB
    PA["pause"] --- C1["nginx 容器"]
  end
```

### Pod 的狀態（phase）

| 狀態 | 意思 |
| --- | --- |
| Pending | 已被接受，但還在等調度或下載映像檔 |
| Running | 已綁到節點，至少一個容器在跑 |
| Succeeded | 所有容器都正常結束，不會再重啟 |
| Failed | 所有容器都結束了，而且至少一個是失敗結束 |
| Unknown | 跟節點聯絡不上，拿不到狀態 |

### 重啟策略 restartPolicy

| 值 | 行為 | 用在 |
| --- | --- | --- |
| Always（預設） | 容器停了就重啟 | Deployment、DaemonSet |
| OnFailure | 失敗（非 0 結束）才重啟 | Job |
| Never | 不重啟 | 一次性任務 |

## 三、探針：容器活著、準備好了嗎

kubelet 會定期對容器做健康檢查：

| 探針 | 問的問題 | 失敗時 |
| --- | --- | --- |
| **livenessProbe**（存活） | 你還活著嗎？ | **刪掉容器重啟** |
| **readinessProbe**（就緒） | 你可以接流量了嗎？ | **從 Service 的 Endpoints 拿掉**，不送流量給它，但不重啟 |

三種檢查方式：`exec`（在容器裡跑指令，回傳 0 算成功）、`tcpSocket`（port 連得上算成功）、`httpGet`（回 200～399 算成功）。

課堂練習：容器啟動 30 秒後刪掉 `/tmp/healthy`，探針每 5 秒 `cat` 一次：

```yaml
spec:
  containers:
  - name: liveness
    image: busybox
    args: ["/bin/sh", "-c", "touch /tmp/healthy; sleep 30; rm -rf /tmp/healthy; sleep 600"]
    livenessProbe:
      exec:
        command: ["cat", "/tmp/healthy"]
      initialDelaySeconds: 5     # 啟動後等 5 秒才開始檢查
      periodSeconds: 5           # 每 5 秒檢查一次
```

```mermaid
flowchart LR
  A["0～30 秒<br/>檔案存在<br/>探針成功"] --> B["30 秒後<br/>檔案被刪<br/>探針失敗"] --> C["kubelet 重啟容器<br/>RESTARTS +1"] --> A
```

`kubectl get pods -w` 會看到 RESTARTS 一直增加。兩種探針可以同時用：readiness 確保流量不會送到還沒準備好的容器，liveness 確保卡死時會重啟。

## 四、Label、Selector 與 Annotation

**Label** 是貼在物件上、**拿來篩選**的 key=value 標籤；**Annotation** 也是 key=value，但只是給人看的備註（版本、負責人），K8s 不拿來篩選。

```bash
kubectl label nodes node1.example.com env=dev          # 貼標籤
kubectl get nodes --show-labels                        # 看標籤
kubectl get nodes -l env=prod                          # 等於
kubectl get nodes -l env!=prod                         # 不等於
kubectl get nodes -l "env in (prod,dev)"               # 集合
kubectl get nodes -l "env notin (stage)"
kubectl label nodes node1.example.com env=qa --overwrite   # 改值
kubectl label nodes node1.example.com env-                 # 刪掉（key 後面加 -）
kubectl annotate node master.example.com owner=<負責人>
```

> Label 是 K8s 串起一切的關鍵：Deployment 靠 Label 認領自己的 Pod，Service 靠 Label 找到要轉送的 Pod，調度也靠節點的 Label。

## 五、Namespace 與資源限制

Namespace 像叢集裡的「虛擬分區」，可以依專案或團隊切開：

- 同一個 Namespace 裡名字不能重複，不同 Namespace 可以。
- **刪掉 Namespace，裡面所有物件都會一起被刪**。
- 預設 K8s 不限制 Pod 的 CPU 和記憶體，一個 Pod 可以吃光整台節點，所以要設限制。

```bash
kubectl create namespace development
kubectl get pods -n development
kubectl config set-context --current --namespace=development   # 切換預設命名空間
```

### CPU 和記憶體的寫法

- CPU 單位 `m` 是千分之一核：`500m` ＝ 半核，`2` ＝ 兩核。
- 記憶體用 `Mi`、`Gi`。
- **requests**：保證給這麼多，調度時用來挑節點。**limits**：最多只能用到這麼多。
- 超過記憶體 limit 的容器會被 OOM 砍掉；CPU 超過 limit 只會被限速，不會被砍。

```yaml
resources:
  requests:
    cpu: 200m
    memory: 100Mi
  limits:
    cpu: 300m
    memory: 200Mi
```

| 物件 | 管的範圍 | 用途 |
| --- | --- | --- |
| **ResourceQuota** | **整個 Namespace 的總量** | 例：這個 Namespace 最多 4 個 Pod、requests.cpu 加起來不超過 500m |
| **LimitRange** | **每一個容器** | 設預設值（沒寫 resources 的自動套上）和上下限，防止有人開超大或超小的容器 |

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: compute-resources
spec:
  hard:
    pods: "4"
    requests.cpu: "500m"
    requests.memory: 100Mi
    limits.cpu: "700m"
    limits.memory: 500Mi
```

課堂練習用迴圈一直建 Pod，觀察建到第幾個就被配額擋下來（`exceeded quota`）。

## 我的踩雷整理

- `kubectl create -f` 報 YAML 錯：縮排混用、少了減號後面的空格。
- Pod 一直 RESTARTS：liveness 探針失敗，或 `initialDelaySeconds` 太短，程式還沒啟動完就被判死。
- Pod 是 Running 但 Service 連不到它：readiness 探針沒過，被從 Endpoints 拿掉了。
- 在設了 ResourceQuota 的 Namespace 建 Pod 被拒絕：有配額時 Pod 必須寫 resources，或用 LimitRange 給預設值。
- 刪 Namespace 前沒注意裡面還有東西，全部一起消失。

## 自我檢測

1. 每份 K8s YAML 都要有哪四個頂層欄位？
2. 為什麼說 Pod 是最小單位？同一個 Pod 裡的容器共用什麼？
3. liveness 和 readiness 探針失敗時，結果各是什麼？
4. Label 和 Annotation 差在哪？怎麼刪掉一個 Label？
5. ResourceQuota 和 LimitRange 各管什麼範圍？
6. `cpu: 250m` 是多少？

<details>
<summary>參考答案</summary>

1. apiVersion、kind、metadata、spec。
2. K8s 調度與管理的單位是 Pod 而不是容器；共用網路（同一個 IP）和 Volume。
3. liveness 失敗會重啟容器；readiness 失敗會從 Service 的 Endpoints 移除，不送流量但不重啟。
4. Label 用來篩選、K8s 會用；Annotation 只是給人看的備註；`kubectl label <種類> <名稱> <key>-`。
5. ResourceQuota 限制整個 Namespace 的總量；LimitRange 限制每個容器並給預設值。
6. 四分之一核（0.25 core）。

</details>

## 相關

- [[Kubernetes/04 安裝 Kubernetes 叢集|上一篇：安裝 Kubernetes 叢集]]
- [[Kubernetes/06 Deployment 與 Pod 調度|下一篇：Deployment 與 Pod 調度]]
- [[主題/Kubernetes|Kubernetes 主題頁]]
