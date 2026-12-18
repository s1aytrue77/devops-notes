---
title: Kubernetes
date: 2026-12-18
tags:
  - 主題
  - Kubernetes
---

> 這是「主題頁」，用來把同一個主題的文章串起來。可以請 LLM 依照 `CLAUDE.md` 的規則自動更新。

- **課程**：Kubernetes（容器、K8s 架構、叢集安裝與實務操作）
- **上課日期**：11/22～12/19（依課表推估，可能有誤）
- **狀態**：已整理 8 篇筆記

## 一句話整理

先搞懂容器，再認識 K8s 的 Master／Worker 各元件和底下的 containerd，用 Vagrant＋kubeadm 自己蓋一個三節點叢集，學會 Pod、Deployment、調度、Service、ConfigMap 和 Secret，最後在 K8s 上架起一個會自動重建、資料不會掉的 WordPress。

```mermaid
flowchart LR
  subgraph A["觀念"]
    direction TB
    A1["容器"] --> A2["K8s 架構"] --> A3["Runtime"]
  end
  subgraph B["動手做"]
    direction TB
    B1["裝叢集"] --> B2["Pod"] --> B3["Deployment"] --> B4["Service"] --> B5["WordPress"]
  end
  A --> B
```

## 課程筆記（依上課順序）

1. [[Kubernetes/01 從虛擬機到容器|從虛擬機到容器：為什麼需要 Kubernetes]]：VM vs 容器、微服務、Docker 映像分層與 Copy-on-Write、網路模式、save／export／commit、編排系統
2. [[Kubernetes/02 Kubernetes 架構與元件|Kubernetes 架構與元件]]：API Server、etcd、Scheduler、Controller Manager、kubelet、kube-proxy、建立 Pod 的流程、聲明式管理、服務發現
3. [[Kubernetes/03 容器執行環境 containerd、CRI 與 CNI|容器執行環境：containerd、CRI 與 CNI]]：OCI、runc、dockershim 移除、pause 容器、CNI、crictl／nerdctl／ctr
4. [[Kubernetes/04 安裝 Kubernetes 叢集|安裝 Kubernetes 叢集：Vagrant＋kubeadm]]：Vagrant 開 3 台 VM、kubeadm init／join、Calico、minikube、kind、Dashboard
5. [[Kubernetes/05 Pod 與資源物件|Pod 與資源物件]]：YAML、Pod 生命週期、liveness／readiness 探針、Label、Namespace、ResourceQuota、LimitRange
6. [[Kubernetes/06 Deployment 與 Pod 調度|Deployment 與 Pod 調度]]：ReplicaSet、滾動更新與回滾、nodeSelector、親和性、污點與容忍
7. [[Kubernetes/07 Service、ConfigMap 與 Secret|Service、ConfigMap 與 Secret]]：ClusterIP／NodePort／LoadBalancer、Endpoints、設定與密碼外部化、kubectl 速查表
8. [[Kubernetes/08 實作 在 Kubernetes 架設 WordPress|實作：在 Kubernetes 架設 WordPress]]：NFS、hostPath 資料落地、MariaDB＋WordPress、備份與還原、除錯流程

## 相關主題

- [[主題/DevSecOps|DevSecOps]]：Dockerfile、compose 和 GitHub Actions 自動推映像檔，是 K8s 的上游
- [[主題/Linux 系統管理|Linux 系統管理]]：NFS、systemd、SELinux、防火牆，裝叢集都會用到
- [[主題/VMware|VMware]]：虛擬化的觀念，對照容器的差別
