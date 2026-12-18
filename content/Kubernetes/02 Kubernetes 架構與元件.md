---
title: Kubernetes 架構與元件
date: 2026-12-18
tags:
  - Kubernetes
  - 網工班
draft: false
---

> Kubernetes 課程第 2 篇。一個 K8s 叢集分成「管理的」Master 和「做事的」Worker。這篇把每個元件在做什麼、它們怎麼合作把一個 Pod 跑起來講清楚，再補上 K8s 最核心的想法：聲明式管理，以及 Pod 怎麼互相找到對方（服務發現）。

## 一、叢集長什麼樣子

```mermaid
flowchart TB
  U["我（kubectl）"] -->|"HTTPS 6443"| API
  subgraph M["Master"]
    SCH["Scheduler<br/>挑節點"] --> API["API Server<br/>唯一入口"]
    CM["Controller Manager<br/>維持預期狀態"] --> API
    API --> ETCD[("etcd<br/>叢集資料庫")]
  end
  API <--> W1["Worker 1<br/>kubelet・kube-proxy<br/>containerd → Pod"]
  API <--> W2["Worker 2<br/>kubelet・kube-proxy<br/>containerd → Pod"]
```

| 元件 | 在哪 | 做什麼 | 比喻 |
| --- | --- | --- | --- |
| **API Server** | Master | 所有操作的唯一入口（REST API），也是**唯一能讀寫 etcd** 的元件 | 櫃台 |
| **etcd** | Master | 分散式資料庫，存叢集裡所有物件的狀態 | 帳本 |
| **Scheduler** | Master | 幫新的 Pod 挑一個最適合的節點 | 派工的人 |
| **Controller Manager** | Master | 一直盯著實際狀態，跟「預期狀態」不一樣就修回來（自癒） | 巡邏的管家 |
| **kubelet** | 每個 Worker | 節點上的代理人，照指示建立和管理 Pod、回報節點狀態 | 工地主任 |
| **kube-proxy** | 每個 Worker | 實作 Service 的轉送和負載平衡（iptables 或 IPVS） | 交通警察 |
| **Container Runtime** | 每個 Worker | 真正把容器跑起來（containerd） | 工人 |

> Worker 節點以前叫 Minion。kubeadm 裝的叢集裡，API Server、etcd、Scheduler 這些其實也是以 Pod 形式跑在 Master 上，`kubectl get pods -n kube-system` 看得到。

## 二、一個 Pod 是怎麼被跑起來的

```mermaid
sequenceDiagram
  participant U as 我（kubectl）
  participant A as API Server
  participant E as etcd
  participant C as Controller Manager
  participant S as Scheduler
  participant K as kubelet（Worker）
  U->>A: kubectl create deployment nginx --replicas=3
  A->>E: 存下「要 3 個 nginx」
  C->>A: 發現少了 3 個 Pod，用模板建立 Pod
  S->>A: 看到沒被分配的 Pod，挑節點、寫入綁定
  K->>A: 看到有 Pod 綁到我這台
  K->>K: 拉映像檔、透過 Runtime 啟動容器
  K->>A: 回報 Pod 狀態 Running
```

重點是**大家都只跟 API Server 講話**，而且是用 Watch 的方式「盯著」自己關心的變化。Scheduler 負責「承上啟下」：接下 Controller 建立的新 Pod，挑好節點後交給那台的 kubelet。

> kubelet 每 10 秒向 Master 回報一次心跳和資源使用狀況；它還用 cAdvisor 收集容器的 CPU、記憶體數據，這也是之後監控的資料來源。

## 三、聲明式管理：告訴它「要什麼」

| | 命令式（Imperative） | 聲明式（Declarative） |
| --- | --- | --- |
| 你說的 | **怎麼做**（How）：「在 Server1 開一個 A、在 Server2 開一個 B…」 | **要什麼**（What）：「服務 A 要 5 個實例」 |
| 誰想辦法 | 你自己 | K8s 自己想辦法達成，並且持續維持 |
| 指令 | `kubectl run`、`kubectl create deployment`、`kubectl create -f` | `kubectl apply -f`（可以一次套一整個資料夾） |

K8s 的精神是聲明式：把「預期狀態」寫成 YAML 交給它，Controller 會一直把實際狀態拉回預期狀態。Pod 被刪掉了？馬上補一個。節點掛了？把 Pod 搬到健康的節點。

## 四、服務發現：Pod 怎麼找到對方

Pod 隨時會重建，IP 每次都不一樣，所以不能用 IP 去連。K8s 提供兩種方法：

| 方法 | 做法 | 限制 |
| --- | --- | --- |
| 環境變數 | Pod 啟動時，K8s 把**已存在的** Service 資訊寫進 Pod 的環境變數 | Service 要比 Pod 先建立 |
| **DNS**（主流） | CoreDNS 盯著 API，每建一個 Service 就自動加一筆 DNS 紀錄 | — |

Service 的 DNS 名稱格式：

```text
<服務名稱>.<命名空間>.svc.cluster.local
例如：nginx.default.svc.cluster.local
```

每個 Pod 的 `/etc/resolv.conf` 會被寫入叢集 DNS 和搜尋網域，所以**同一個命名空間裡直接用服務名稱就連得到**（`ping nginx`）。這跟 [[DevSecOps/12 自己寫 Dockerfile 打造網站服務|Docker compose 用服務名字互連]] 是同一個想法。

## 五、各元件的細節補充

### API Server

- 預設在 **6443（HTTPS）** 監聽，用憑證或 Token 認證，再用 **RBAC**（以角色為基礎的存取控制）決定能做什麼。
- 舊版還有一個不需認證的 8080 HTTP 埠，只給本機測試用，正式環境不能開。
- `kubectl` 其實就是把指令翻成 REST API，例如查 Pod 等於 `GET /api/v1/namespaces/default/pods`。
- `kubectl proxy` 可以在本機開一個代理，用 curl 直接打 API 練習。

### etcd

存整個叢集的狀態，Master 壞掉時要靠它還原，所以一定要備份：

```bash
export ETCDCTL_API=3
etcdctl --endpoints localhost:2379 snapshot save snapshot.db      # 備份
etcdctl snapshot restore snapshot.db --data-dir=/var/lib/etcd-restore  # 還原
```

### kube-proxy

Service 會拿到一個虛擬 IP（**Cluster IP**），kube-proxy 在每個節點設好規則，把送到 Cluster IP:Port 的流量轉給後面真正的 Pod（Endpoints），預設輪流分配（Round Robin）。Service 很多時可以從 iptables 模式改成效能更好的 **IPVS** 模式。

## 我的踩雷整理

- 以為 Scheduler 會自己去啟動容器：它只負責「挑節點」，真正啟動的是那台的 kubelet。
- 用 Pod IP 寫死連線，Pod 一重建就斷：要透過 Service 名稱連。
- 先建 Pod 再建 Service，Pod 裡卻沒有那個 Service 的環境變數：環境變數只會帶入「已存在」的 Service，改用 DNS 就沒這個問題。

## 自我檢測

1. Master 上有哪四個主要元件？各自負責什麼？
2. 哪一個元件是唯一能直接讀寫 etcd 的？
3. 下 `kubectl create deployment` 之後，是誰挑節點？是誰真正啟動容器？
4. 命令式和聲明式管理差在哪？`kubectl apply` 屬於哪一種？
5. 在 default 命名空間有個 Service 叫 mydb，同命名空間的 Pod 要怎麼連它？完整 DNS 名稱是什麼？

<details>
<summary>參考答案</summary>

1. API Server（入口）、etcd（資料庫）、Scheduler（挑節點）、Controller Manager（維持預期狀態、自癒）。
2. API Server。
3. Scheduler 挑節點；那台 Worker 的 kubelet 透過 Container Runtime 啟動容器。
4. 命令式告訴系統怎麼做，聲明式告訴系統要什麼、由系統去達成並維持；`kubectl apply` 是聲明式。
5. 直接用 `mydb`；完整名稱是 `mydb.default.svc.cluster.local`。

</details>

## 相關

- [[Kubernetes/01 從虛擬機到容器|上一篇：從虛擬機到容器]]
- [[Kubernetes/03 容器執行環境 containerd、CRI 與 CNI|下一篇：容器執行環境 containerd、CRI 與 CNI]]
- [[主題/Kubernetes|Kubernetes 主題頁]]
