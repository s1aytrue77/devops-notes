---
title: 容器執行環境：containerd、CRI 與 CNI
date: 2026-12-18
tags:
  - Kubernetes
  - containerd
  - 網工班
draft: false
---

> Kubernetes 課程第 3 篇，整理自講義〈K8S 與容器的前世今生〉。K8s 1.24 之後不再直接用 Docker 跑容器了。這篇搞懂底下那一串名詞：OCI、runc、containerd、CRI、CNI、dockershim，以及在節點上要用 ctr、crictl、nerdctl 哪一個指令看容器。

## 一、從 kubelet 到容器的一整條路

```mermaid
flowchart TB
  K["kubelet"] -->|"CRI（gRPC）"| CRI["CRI 插件<br/>（內建在 containerd）"]
  CRI -->|"CNI"| NET["CNI Plugin<br/>Calico／Flannel<br/>幫 Pod 接網路、配 IP"]
  CRI --> CD["containerd<br/>管映像檔、容器生命週期"]
  CD --> SHIM["containerd-shim"]
  SHIM --> RUNC["runc（OCI 標準）<br/>呼叫 Kernel 的 Namespace、cgroups"]
  RUNC --> C["容器"]
```

| 名詞 | 一句話 |
| --- | --- |
| **OCI** | 開放容器標準，規定「映像檔格式」（image-spec）和「容器怎麼跑」（runtime-spec），讓不同工具互相相容 |
| **runc** | 照 OCI 標準真正建立容器的小工具，底層操作 Namespace 和 cgroups |
| **containerd** | 常駐服務，管映像檔的拉取／推送、容器生命週期、快照、網路；原本是 Docker 的底層，後來獨立出來 |
| **CRI-O** | 另一個跟 containerd 同等級的選擇 |
| **CRI** | Container Runtime Interface，kubelet 呼叫容器執行環境的標準 API |
| **CNI** | Container Network Interface，建立容器時幫它設定網路、分配 IP 的標準 |

## 二、為什麼 K8s 移除 dockershim

```mermaid
flowchart TB
  subgraph OLD["1.23 以前"]
    direction TB
    K1["kubelet"] --> DS["dockershim"] --> D["Docker Engine"] --> C1["containerd"] --> R1["runc"]
  end
  subgraph NEW["1.24 以後"]
    direction TB
    K2["kubelet"] -->|"CRI"| C2["containerd"] --> R2["runc"]
  end
```

- Docker Engine 不支援 CRI，K8s 只好自己維護一個轉接層 **dockershim**，變成負擔。
- 1.20 宣布棄用，**1.24 正式移除**。kubelet 直接跟 containerd 講話，少了一層 Docker，比較快也比較簡單。
- 對**寫應用的人沒影響**：Docker 打包出來的映像檔符合 OCI 標準，containerd 照樣能跑。
- 對**維運人員有影響**：節點上不能再用 `docker ps` 看 K8s 的容器，要改用 `crictl` 或 `nerdctl`。
- 真的想保留 Docker 可以裝 Mirantis 維護的 **cri-dockerd**，但中間多兩層，可能有效能問題。

### containerd 建立 Pod 的流程

1. kubelet 透過 CRI 請 containerd 建立 Pod。
2. CRI 透過 CNI 建立並設定 Pod 的網路命名空間。
3. containerd 先建一個 **pause 容器**（sandbox），佔住 Pod 的網路和 cgroup。
4. kubelet 透過 CRI 的映像服務拉映像檔。
5. containerd 啟動真正的應用容器，放進同一個 Pod 的 cgroup 和 namespace。

> 這就是為什麼「同一個 Pod 裡的容器共用網路」：它們都加入了 pause 容器的網路命名空間，用 `localhost` 就能互連。

## 三、CNI：幫 Pod 接網路

建立容器時，Runtime 先建好網路命名空間，再呼叫 CNI 插件設定網路（建網卡、分配 IP；刪容器時收回）。kubelet 從兩個目錄找設定：

| 目錄 | 放什麼 |
| --- | --- |
| `/opt/cni/bin` | 各種 CNI 插件的執行檔 |
| `/etc/cni/net.d` | CNI 設定檔，告訴 kubelet 要用哪個插件 |

常見插件：**Calico**（這門課用的）、**Flannel**（VXLAN overlay）。一個叢集通常只用一種。

CNI 出問題時先檢查：

1. iptables 規則是否正常（CNI 會改 iptables）。
2. 系統用的是 nftables 時，跟 CNI 是否相容。
3. 核心參數 `net.bridge.bridge-nf-call-iptables`、`net.ipv4.ip_forward` 有沒有設成 1。

## 四、三個指令工具

| 工具 | 誰維護 | 用途 | 記法 |
| --- | --- | --- | --- |
| `ctr` | containerd 內建 | 除錯用，指令不保證相容 | 最底層 |
| `crictl` | K8s SIG-node | 透過 CRI 看節點上的 Pod、容器、映像 | **K8s 節點除錯首選** |
| `nerdctl` | containerd 社群 | 跟 docker 指令幾乎一樣，支援 compose、build | **取代 docker 的日常工具** |

```bash
# crictl：從 K8s 的角度看
crictl pods
crictl ps
crictl images

# nerdctl：用起來像 docker（K8s 的容器在 k8s.io 命名空間）
nerdctl --namespace k8s.io ps
nerdctl run -d --name nginx -p 8080:80 nginx
nerdctl build -t tomcat:v1 .          # 需要先裝 BuildKit
nerdctl commit alpine alpine:v1

# ctr：containerd 原生
ctr namespace ls
ctr -n k8s.io image ls
ctr container create docker.io/library/nginx:alpine nginx   # 只是建立「殼」
ctr task start -d nginx                                     # task 跑起來才是真的在運行
```

> containerd 有**命名空間**的概念（Docker 沒有）：K8s 建的容器都在 `k8s.io`，用 `nerdctl ps` 不加 `--namespace k8s.io` 會看不到。

### 用 containerd 建映像檔要裝 BuildKit

BuildKit 是新一代的建置工具，支援平行的多階段建置、更好的快取、secret mount，`nerdctl build` 就靠它。

## 五、裝 containerd 的重點

1. 下載 `cri-containerd-cni` 壓縮包（裡面有 containerd、CRI 和 CNI 插件），解壓縮到 `/`。
2. 產生預設設定：`containerd config default > /etc/containerd/config.toml`。
3. 設定檔重點：`SystemdCgroup = true`（跟 kubelet 用同一種 cgroup 驅動）、`sandbox_image`（pause 映像）。
4. `systemctl enable containerd --now`。
5. runc 建議另外下載獨立的二進位檔，避免跟作業系統的 seccomp 版本衝突。

> K8s 和 containerd 版本要對得上，例如 K8s 1.24 需要 containerd 1.6.4 以上（或 1.5.11 以上）。

## 我的踩雷整理

- 在 K8s 節點上打 `docker ps` 什麼都沒有：1.24 以後的容器由 containerd 管，改用 `crictl ps`。
- `nerdctl ps` 也看不到：要加 `--namespace k8s.io`。
- `ctr container create` 後容器沒在跑：create 只是建立，還要 `ctr task start`。
- Pod 一直卡在 ContainerCreating、事件說網路錯誤：CNI 沒裝好，先查 `/etc/cni/net.d` 和核心參數。

## 自我檢測

1. OCI、runc、containerd、CRI、CNI 各是什麼？
2. K8s 為什麼在 1.24 移除 dockershim？對開發者和維運人員各有什麼影響？
3. pause 容器的用途是什麼？
4. 在 K8s 節點上想看所有 Pod 的容器，用哪個指令？
5. CNI 出問題時，要先檢查哪幾樣東西？

<details>
<summary>參考答案</summary>

1. OCI 是容器標準；runc 依標準建立容器；containerd 管映像與容器生命週期的常駐服務；CRI 是 kubelet 呼叫 Runtime 的介面；CNI 是設定容器網路的介面。
2. Docker 不支援 CRI，維護 dockershim 是負擔；開發者幾乎沒影響（映像照用），維運人員不能再用 docker 指令管 K8s 的容器。
3. 先佔住 Pod 的網路命名空間和 cgroup，讓同一個 Pod 的容器共用網路。
4. `crictl ps`（或 `nerdctl --namespace k8s.io ps`）。
5. iptables 規則、nftables 相容性、`bridge-nf-call-iptables` 和 `ip_forward` 核心參數。

</details>

## 相關

- [[Kubernetes/02 Kubernetes 架構與元件|上一篇：Kubernetes 架構與元件]]
- [[Kubernetes/04 安裝 Kubernetes 叢集|下一篇：安裝 Kubernetes 叢集]]
- [[主題/Kubernetes|Kubernetes 主題頁]]
