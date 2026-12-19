---
title: Deployment 與 Pod 調度：滾動更新、親和性、污點
date: 2026-12-18
tags:
  - Kubernetes
  - YAML
  - 網工班
draft: false
---

> Kubernetes 課程第 6 篇。實際上線的服務都交給 Deployment 管：它讓 Pod 維持指定數量、更新時不停機、更新壞了可以一鍵退回。接著學怎麼控制 Pod「跑在哪台」：nodeSelector、親和性，以及反過來把 Pod 擋在門外的污點（Taint）。

## 一、Deployment、ReplicaSet、Pod 的關係

```mermaid
flowchart TB
  D["Deployment nginx-web<br/>（我要 3 個 nginx:1.9.1）"]
  D --> RS1["ReplicaSet（舊版 v1）<br/>0 個"]
  D --> RS2["ReplicaSet（新版 v2）<br/>3 個"]
  RS2 --> P1["Pod"]
  RS2 --> P2["Pod"]
  RS2 --> P3["Pod"]
```

| 物件 | 負責 |
| --- | --- |
| ReplicationController（RC） | 舊版，確保 Pod 數量，**已被取代** |
| ReplicaSet（RS） | 確保 Pod 一直維持指定數量（多的刪、少的補），支援集合式 selector |
| **Deployment** | 管 ReplicaSet，多了**滾動更新、回滾、暫停**、版本紀錄 |

一個 Deployment 管多個 ReplicaSet（每個版本一個），一個 ReplicaSet 管多個 Pod。舊版的 ReplicaSet 留著（數量 0），就是為了能**回滾**。

## 二、滾動更新與回滾

```mermaid
flowchart LR
  A["舊版 3 個"] --> B["新版 +1<br/>舊版 −1"] --> C["新版 +1<br/>舊版 −1"] --> D["新版 3 個"]
```

一次換一部分，服務不中斷。參數：

| 參數 | 意思 |
| --- | --- |
| `maxSurge` | 更新時最多可以**比預定數量多**幾個 Pod |
| `maxUnavailable` | 更新時最多可以有幾個 Pod **不能服務** |
| `minReadySeconds` | 新 Pod 起來後等幾秒才算好，再繼續換下一批 |

### 課堂練習：故意更新壞掉再救回來

```bash
kubectl create deployment nginx-web --image=nginx
kubectl rollout history deployment nginx-web

# 更新到一個不存在的版本 1.91（打錯字）
kubectl set image deployment nginx-web nginx=nginx:1.91
kubectl rollout status deployment nginx-web     # 卡住
kubectl get pods                                # 新 Pod 是 ErrImagePull／ImagePullBackOff

# 回滾到上一版
kubectl rollout undo deployment nginx-web

# 這次打對 1.9.1
kubectl set image deployment nginx-web nginx=nginx:1.9.1
kubectl rollout undo deployment nginx-web --to-revision=2   # 也可以指定退回第幾版

kubectl scale deployment nginx-web --replicas=2             # 擴展／縮減
```

> 更新壞掉時，舊的 Pod 還在服務，因為滾動更新會等新 Pod 準備好才砍舊的。這就是不停機的原因。

### imagePullPolicy

| 值 | 行為 |
| --- | --- |
| Always | 每次都從倉庫拉（tag 是 latest 時的預設） |
| IfNotPresent | 節點上沒有才拉 |
| Never | 只用本機的 |

> 遇到 Docker Hub 下載次數限制時，把 Always 改成 IfNotPresent 可以少拉很多次。

### 新舊版本指令差異

K8s 1.18 以後，`kubectl run` 只會建**單一 Pod**；要建 Deployment 一律用 `kubectl create deployment`。

## 三、Pod 調度：控制 Pod 跑在哪

一般情況 Scheduler 會自己挑，但有時候要指定（例如只放到有 GPU 的節點、正式環境的節點）。

```mermaid
flowchart TB
  P["新的 Pod"] --> F1{"節點有污點？<br/>Pod 能容忍嗎？"}
  F1 -->|"不能"| X["排除這台"]
  F1 -->|"能／沒污點"| F2{"符合 nodeSelector<br/>和 required 親和性？"}
  F2 -->|"不符合"| X
  F2 -->|"符合"| F3["剩下的節點<br/>依 preferred 權重打分數"]
  F3 --> OK["挑分數最高的節點"]
```

### 1. nodeSelector：只能去有這個 Label 的節點

```bash
kubectl label nodes node2.example.com env=stage
```

```yaml
spec:
  nodeSelector:
    env: stage
```

沒有任何節點符合時，Pod 會停在 **Pending**，事件寫著 `didn't match node selector`。

### 2. 親和性（Affinity）：更彈性的條件

| 類型 | 調度的依據 | 用途 |
| --- | --- | --- |
| nodeAffinity | 節點的 Label | 指定（或偏好）某些節點 |
| podAffinity | 其他 Pod 的 Label | 跟某些 Pod 放在一起（例如網站跟快取放同一台） |
| podAntiAffinity | 其他 Pod 的 Label | **不要**跟某些 Pod 放在一起（例如同一服務的副本分散到不同節點） |

| 寫法 | 意思 |
| --- | --- |
| `requiredDuringSchedulingIgnoredDuringExecution` | **硬性**：不符合就不放 |
| `preferredDuringSchedulingIgnoredDuringExecution` | **軟性**：盡量符合，`weight` 1～100 越大越優先 |

運算子可以用 `In`、`NotIn`、`Exists`、`DoesNotExist`、`Gt`、`Lt`。後半段 `IgnoredDuringExecution` 的意思是：Pod 跑起來以後，就算節點的 Label 改了，也不會把它趕走。

```yaml
spec:
  affinity:
    nodeAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        nodeSelectorTerms:
        - matchExpressions:
          - key: kubernetes.io/hostname
            operator: In
            values: ["node1.example.com", "node2.example.com"]
```

### 3. 污點（Taint）與容忍（Toleration）

親和性是「Pod 想去哪」，污點是**節點拒絕 Pod**：節點貼了污點，只有能容忍的 Pod 才進得去。

| effect | 效果 |
| --- | --- |
| NoSchedule | 新 Pod 不會被排到這台 |
| PreferNoSchedule | 盡量不要排（軟性版） |
| NoExecute | 新的不排，**已經在跑的也趕走** |

```bash
kubectl taint nodes master.example.com env=prod:NoSchedule    # 貼污點
kubectl describe node master.example.com | grep -i taints      # 看污點
kubectl taint nodes master.example.com env:NoSchedule-         # 移除（後面加 -）
```

```yaml
spec:
  tolerations:
  - key: env
    operator: Equal      # Equal 要 key 和 value 都對；Exists 只要 key 存在
    value: prod
    effect: NoSchedule
```

> **Master 預設就有污點**（`node-role.kubernetes.io/master` 或 `control-plane`），所以一般 Pod 不會跑到 Master 上。課堂練習把它移除後，擴展副本時就會看到 Pod 也被排到 Master。

### Namespace 層級的節點限制

開啟 API Server 的 `PodNodeSelector` 外掛後，可以在 Namespace 加註解，讓這個 Namespace 的 Pod **全部**只能跑在特定節點：

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: stage
  annotations:
    scheduler.alpha.kubernetes.io/node-selector: env=stage
```

## 我的踩雷整理

- 更新後 Pod 一直 ImagePullBackOff：映像檔版本打錯（1.91 vs 1.9.1），用 `rollout undo` 退回。
- 用新版 `kubectl run` 以為會有 Deployment：1.18 以後它只建一個 Pod。
- Pod 一直 Pending：看 `kubectl describe pod` 的事件，常見是 nodeSelector 對不到、節點有污點、或資源不夠。
- 移除污點時忘了最後的 `-`，結果是又貼了一次。

## 自我檢測

1. Deployment、ReplicaSet、Pod 各負責什麼？為什麼舊的 ReplicaSet 要留著？
2. 滾動更新時 `maxSurge` 和 `maxUnavailable` 各代表什麼？
3. 更新到錯誤的映像檔版本，要用什麼指令退回？
4. required 和 preferred 親和性差在哪？
5. 污點的三種 effect 差在哪？為什麼一般 Pod 不會跑到 Master？

<details>
<summary>參考答案</summary>

1. Deployment 管版本、更新與回滾；ReplicaSet 維持 Pod 數量；Pod 是實際執行的單位。舊 ReplicaSet 留著才能回滾。
2. maxSurge：最多可多出幾個 Pod；maxUnavailable：最多可以有幾個 Pod 不能服務。
3. `kubectl rollout undo deployment <名稱>`（可加 `--to-revision=N`）。
4. required 是硬性條件，不符合就不排；preferred 是偏好，依權重打分數。
5. NoSchedule 不排新的；PreferNoSchedule 盡量不排；NoExecute 不排新的還會趕走舊的。Master 預設有 NoSchedule 的污點。

</details>

## 相關

- [[Kubernetes/05 Pod 與資源物件|上一篇：Pod 與資源物件]]
- [[Kubernetes/07 Service、ConfigMap 與 Secret|下一篇：Service、ConfigMap 與 Secret]]
- [[主題/Kubernetes|Kubernetes 主題頁]]
