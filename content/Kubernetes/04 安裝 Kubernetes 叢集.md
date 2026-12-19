---
title: 安裝 Kubernetes 叢集：Vagrant＋kubeadm
date: 2026-12-18
tags:
  - Kubernetes
  - Vagrant
  - 實作
  - 網工班
draft: false
---

> Kubernetes 課程第 4 篇，整理自講義〈vagrant 安裝 k8s〉和課本的 Lab 7～10。課堂上用 Vagrant 在自己的 Windows 電腦一次開好 3 台 VM，再用腳本跑 kubeadm 裝成一個 1 Master＋2 Worker 的叢集。這篇也整理 kubeadm 腳本背後到底做了哪些事，以及 minikube、kind 這兩種單機練習的方式。

## 一、要蓋的叢集

```mermaid
flowchart TB
  PC["我的 Windows 電腦<br/>VirtualBox＋Vagrant"]
  PC --> M["master.example.com<br/>192.168.122.10<br/>control-plane"]
  PC --> N1["node1.example.com<br/>192.168.122.11<br/>worker"]
  PC --> N2["node2.example.com<br/>192.168.122.12<br/>worker"]
  M ---|"Calico 網路<br/>Pod 之間可以互通"| N1
  M --- N2
```

每台 VM：4 GB 記憶體、4 核 CPU，Rocky Linux 9，K8s v1.24.0。（這些都是 VirtualBox 內部網段的私有 IP。）

## 二、步驟一：用 Vagrant 開 VM

Vagrant 是「用一個設定檔（Vagrantfile）自動開 VM」的工具，跟 Docker 用 Dockerfile 開容器的想法很像。

| 步驟 | 做什麼 |
| --- | --- |
| 1 | 把課程的 vagrant 壓縮檔解壓縮到一個路徑（例如 `C:\vagrant_vm`） |
| 2 | 安裝 Visual C++ 2019 執行環境並**重開機**，再安裝 VirtualBox |
| 3 | 安裝 Vagrant，把 `C:\Program Files\Vagrant\bin` 加進系統環境變數 Path |
| 4 | 開命令提示字元確認 `vagrant` 指令能用 |
| 5 | 在 `C:\vagrant_vm` 執行 `vagrant up`，VirtualBox 跳出存取提示按「是」 |
| 6 | 等 3 台 VM 建好，用 root 登入（密碼見課程講義） |

| Vagrant 指令 | 用途 |
| --- | --- |
| `vagrant up` | 依 Vagrantfile 建立並開機（中途失敗可以重跑） |
| `vagrant halt` | 關機 |
| `vagrant suspend` ／ `resume` | 暫停／恢復 |
| `vagrant reload <VM 名稱>` | 重新套用設定 |
| `vagrant destroy -f` | 整個刪掉重來 |

## 三、步驟二：跑腳本部署 K8s

在 master 上進入 playbook 目錄，依序執行兩個腳本（內容是 Ansible playbook，會連到 3 台一起設定）：

```bash
./runenv-1.24.sh     # ① 三台都設定好環境
./runk8s-1.24.sh     # ② 三台都準備好之後，才部署叢集
```

成功時，Ansible 的結尾每台都是 `failed=0`，然後檢查：

```text
$ kubectl get nodes
NAME                 STATUS   ROLES           VERSION
master.example.com   Ready    control-plane   v1.24.0
node1.example.com    Ready    <none>          v1.24.0
node2.example.com    Ready    <none>          v1.24.0

$ kubectl get pods -A          # kube-system 裡應該全部 Running
calico-node-xxxxx   coredns-xxxxx   etcd-master   kube-apiserver-master
kube-controller-manager-master   kube-proxy-xxxxx   kube-scheduler-master
```

## 四、腳本背後做了什麼（手動 kubeadm 流程）

```mermaid
flowchart TB
  A["① 三台都做：環境準備<br/>關 swap、SELinux、防火牆<br/>核心參數、載入模組"] --> B["② 三台都做：裝 Runtime<br/>containerd"]
  B --> C["③ 三台都做：裝 kubeadm、kubelet、kubectl"]
  C --> D["④ Master：kubeadm init<br/>產生 join 指令"]
  D --> E["⑤ Master：設定 kubeconfig<br/>kubectl 才能用"]
  E --> F["⑥ Worker：kubeadm join<br/>加入叢集"]
  F --> G["⑦ 裝 CNI 網路（Calico）<br/>節點從 NotReady 變 Ready"]
```

### ① 環境準備（三台都要）

```bash
swapoff -a                       # K8s 要求關閉 swap，並在 /etc/fstab 註解掉 swap
setenforce 0                     # SELinux 改成 disabled（/etc/selinux/config）
systemctl disable --now firewalld

cat <<EOF > /etc/sysctl.d/k8s.conf
net.bridge.bridge-nf-call-ip6tables = 1
net.bridge.bridge-nf-call-iptables = 1
net.ipv4.ip_forward = 1
EOF
modprobe br_netfilter
sysctl --system
```

### ③～⑥ 安裝與初始化

```bash
# 加入 K8s 套件來源（pkgs.k8s.io）後
yum install -y kubelet kubeadm kubectl
systemctl enable --now kubelet

# 只在 Master
kubeadm init --service-cidr 10.96.0.0/12 \
             --pod-network-cidr 172.16.0.0/16 \
             --apiserver-advertise-address 192.168.122.10

mkdir -p $HOME/.kube
cp -i /etc/kubernetes/admin.conf $HOME/.kube/config
chown $(id -u):$(id -g) $HOME/.kube/config

# 在每台 Worker 貼上 init 最後印出來的那一行
kubeadm join 192.168.122.10:6443 --token <token> \
  --discovery-token-ca-cert-hash sha256:<hash>
```

| 參數 | 意思 |
| --- | --- |
| `--service-cidr` | Service 虛擬 IP 的範圍（預設 10.96.0.0/12） |
| `--pod-network-cidr` | Pod IP 的範圍，**CNI 的設定要跟它一致** |
| `--apiserver-advertise-address` | API Server 對外的位址 |

> join 的 token 是加入叢集的憑證，等同密碼，不要貼到公開的地方。忘了可以在 Master 用 `kubeadm token create --print-join-command` 重新產生。

### ⑦ 裝網路，節點才會 Ready

剛 join 完 `kubectl get nodes` 會是 **NotReady**，因為還沒有 Pod 網路。套用 CNI 的 YAML 後就會變 Ready：

```bash
kubectl apply -f calico.yaml
kubectl get pods -n kube-system -w     # 看 calico、coredns 起來
```

### 順手設定

```bash
echo '. <(kubectl completion bash)' >> ~/.bashrc    # kubectl 指令按 Tab 補齊
```

## 五、驗收：跑一個 nginx

```bash
kubectl create deployment nginx --image=nginx
kubectl scale deployment nginx --replicas=3
kubectl get pods -o wide                  # 3 個 Pod 分散在不同節點
kubectl expose deployment nginx --port=80 --type=NodePort
kubectl get svc nginx                     # 看分到的 NodePort，例如 80:30001/TCP
```

用瀏覽器開 `http://<任一節點 IP>:30001` 看到 nginx 首頁就成功了。網路檢查：任一節點都要 ping 得到別台上的 Pod IP，不通代表 CNI 有問題。

## 六、其他安裝方式

| 方式 | 特色 | 適合 |
| --- | --- | --- |
| **minikube** | 一台電腦開一個單節點 K8s（VM 或 Docker 驅動） | 個人學習 |
| **kind**（Kubernetes in Docker） | 用 Docker 容器當節點，可以模擬多節點 | 快速測試、CI |
| **kubeadm** | 官方安裝工具，裝在真的 VM 或實體機 | 接近正式環境，課堂主要做法 |

```bash
minikube start --driver=docker
kind create cluster --config kind-three-node-cluster.yaml   # 1 control-plane＋2 worker
```

### Dashboard（網頁管理介面）

1. `kubectl apply -f` 安裝 Dashboard 的 YAML。
2. 把它的 Service 從 ClusterIP 改成 NodePort，用 `https://<節點>:<NodePort>` 開啟（只能 HTTPS）。
3. 建一個 ServiceAccount，用 ClusterRoleBinding 綁 `cluster-admin` 角色，再拿它的 Token 登入。

> cluster-admin 是最高權限，只適合練習環境。Dashboard 不要直接開在網際網路上。

## 我的踩雷整理

- `vagrant up` 跑到一半失敗：通常是網路或 VirtualBox 權限，直接再跑一次 `vagrant up` 會從斷掉的地方繼續。
- 裝完節點一直 NotReady：CNI 還沒裝，或 CNI 設定的網段跟 `--pod-network-cidr` 不一樣。
- kubelet 起不來：swap 沒關。
- 在 Worker 打 `kubectl` 說連不到 `localhost:8080`：那台沒有 kubeconfig，kubectl 只在 Master 設好了。
- 第二個腳本跑失敗：要等三台都跑完 `runenv` 才能跑 `runk8s`。

## 自我檢測

1. 用 kubeadm 裝叢集之前，每台節點要先做哪些環境準備？
2. `kubeadm init` 之後，為什麼要把 admin.conf 複製到 `~/.kube/config`？
3. Worker 是用什麼指令加入叢集的？裡面的 token 要怎麼看待？
4. 剛裝好的節點為什麼是 NotReady？怎麼解決？
5. minikube、kind、kubeadm 各適合什麼情境？

<details>
<summary>參考答案</summary>

1. 關 swap、SELinux 和防火牆，設定 `bridge-nf-call-iptables`、`ip_forward` 核心參數並載入 `br_netfilter`，安裝 Runtime 和 kubeadm／kubelet／kubectl。
2. kubectl 靠這個 kubeconfig 知道 API Server 在哪、用什麼憑證登入。
3. `kubeadm join <Master>:6443 --token ... --discovery-token-ca-cert-hash ...`；token 等同加入叢集的密碼，不能公開。
4. 還沒有 Pod 網路；安裝 CNI（如 Calico），並確認網段和 `--pod-network-cidr` 一致。
5. minikube：個人單機學習；kind：用容器模擬多節點，快速測試或 CI；kubeadm：真的 VM／實體機，接近正式環境。

</details>

## 相關

- [[Kubernetes/03 容器執行環境 containerd、CRI 與 CNI|上一篇：容器執行環境]]
- [[Kubernetes/05 Pod 與資源物件|下一篇：Pod 與資源物件]]
- [[VMware/02 Workstation 網路模式|VMware：Workstation 網路模式]]
- [[主題/Kubernetes|Kubernetes 主題頁]]
