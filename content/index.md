---
title: 網工班學習歷程
date: 2026-12-14
tags:
  - 索引
---

<div class="hero">
  <p class="hero-kicker">CKC102_林聖博 的學習筆記</p>
  <p class="hero-title">從網路基礎走到雲端與 DevOps</p>
  <p class="hero-text">我是網工班的學員，這裡記錄我每天上課學到的網路、雲端與 DevOps 知識。每篇都是自己讀完講義後重新整理的重點，配上流程圖和實際操作過的指令。</p>
</div>

## 學習地圖

從一條網路線開始，一站一站走到雲端。每一站都用得到前一站學的東西，點課名可以直接看筆記。

<div class="learning-map">
  <div class="stage">
    <span class="stage-no">第 1 站</span>
    <strong>網路打底</strong>
    <span class="stage-goal">看懂電腦之間怎麼溝通</span>
    <a href="./主題/網路基礎">網路概論</a>
    <a href="./主題/封包分析">封包分析</a>
  </div>
  <div class="stage">
    <span class="stage-no">第 2 站</span>
    <strong>系統與伺服器</strong>
    <span class="stage-goal">把主機架起來、管得動</span>
    <a href="./主題/VMware">VMware 虛擬化</a>
    <a href="./主題/Linux-系統管理">Linux 系統管理</a>
    <a href="./主題/Shell-Script">Shell Script</a>
    <a href="./主題/Linux-Server">Linux Server</a>
  </div>
  <div class="stage">
    <span class="stage-no">第 3 站</span>
    <strong>企業網路與資安</strong>
    <span class="stage-goal">連得通，也守得住</span>
    <a href="./主題/資安網路技術">資安網路技術</a>
    <a href="./主題/Kali-Linux">Kali Linux</a>
  </div>
  <div class="stage">
    <span class="stage-no">第 4 站</span>
    <strong>容器與自動化</strong>
    <span class="stage-goal">打包、自動上線、監控</span>
    <a href="./主題/Kubernetes">Kubernetes</a>
    <a href="./主題/DevSecOps">Docker、CI／CD、監控</a>
  </div>
  <div class="stage todo">
    <span class="stage-no">第 5 站</span>
    <strong>雲端與專題</strong>
    <span class="stage-goal">搬上雲端，做出作品</span>
    <a href="./主題/AWS">Amazon AWS</a>
    <a href="./主題/企業雲端應用專題">企業雲端應用專題</a>
    <a href="./主題/GCP-CloudOps">GCP CloudOps</a>
  </div>
</div>

## 學習路線

依上課時間由上往下排列，日期依課表推估。標「待補」的課程還沒整理筆記。

<ol class="roadmap">
  <li><span class="step">1</span><a href="./主題/網路基礎"><strong>網路概論</strong><span>10/1 起｜OSI、乙太網路、IP／TCP／UDP、子網路切割、無線網路</span></a></li>
  <li><span class="step">2</span><a href="./主題/封包分析"><strong>網路封包分析實務</strong><span>10/8、10/19｜用 Wireshark 看 Ping、DNS、FTP、HTTP 的真實封包</span></a></li>
  <li><span class="step">3</span><a href="./主題/VMware"><strong>VMware 虛擬化</strong><span>10/12～10/16、11/16｜虛擬化概念、Workstation 網路、巢狀部署 ESXi＋vCenter、vSphere 虛擬網路與儲存</span></a></li>
  <li><span class="step">4</span><a href="./主題/Linux-系統管理"><strong>Linux 系統管理</strong><span>10/20～11/6｜檔案操作、網路設定、權限與帳號、磁碟與 LVM、開機流程、cron、SSH、NFS</span></a></li>
  <li><span class="step">5</span><a href="./主題/Shell-Script"><strong>Shell Script</strong><span>11/9～11/12｜bash 變數、判斷、迴圈、函式，到 cron 排程自動化</span></a></li>
  <li><span class="step">6</span><a href="./主題/Linux-Server"><strong>Linux Server</strong><span>11/13～11/27｜pfSense、DHCP、DNS、Nginx 反向代理、fail2ban、NAS、LibreNMS 監控、備份</span></a></li>
  <li><span class="step">7</span><a href="./主題/資安網路技術"><strong>資安網路技術</strong><span>11/17～11/20、12/7～12/11｜Cisco IOS、交換器、VLAN 與 Trunk、靜態路由、RIP／OSPF、ACL、NAT、IPSec VPN</span></a></li>
  <li><span class="step">8</span><a href="./主題/Kubernetes"><strong>Kubernetes</strong><span>11/22～12/19｜容器觀念、K8s 架構、containerd、kubeadm 裝叢集、Pod、Deployment 與調度、Service、ConfigMap／Secret、WordPress 實作</span></a></li>
  <li><span class="step">9</span><a href="./主題/Kali-Linux"><strong>Kali Linux（資訊安全實務）</strong><span>11/30～12/4｜資安觀念、Kali 安裝、資訊蒐集、Scapy 封包、網路攻擊、後門與漏洞、中間人、密碼破解、弱點掃描、個人防護</span></a></li>
  <li><span class="step">10</span><a href="./主題/DevSecOps"><strong>DevOps</strong><span>12/14 起｜DevSecOps 架構、CI／CD、Git 與 GitHub 實作、Docker 容器應用封裝、GitHub Actions 自動化、Prometheus 監控</span></a></li>
  <li class="todo"><span class="step">11</span><a href="./主題/AWS"><strong>Amazon AWS <em class="badge">待補</em></strong><span>12/18 起</span></a></li>
  <li class="todo"><span class="step">12</span><a href="./主題/企業雲端應用專題"><strong>企業雲端應用專題 <em class="badge">待補</em></strong><span>12/21～1/21</span></a></li>
  <li class="todo"><span class="step">13</span><a href="./主題/GCP-CloudOps"><strong>GCP CloudOps <em class="badge">待補</em></strong><span>1/6～1/13</span></a></li>
</ol>

## 已整理的主題

<div class="card-grid">
  <a class="card" href="./主題/網路基礎">
    <span class="card-icon">🌐</span>
    <strong>網路基礎</strong>
    <span>六篇網路概論課程筆記，從 OSI 七層一路到 Wi-Fi。</span>
  </a>
  <a class="card" href="./主題/封包分析">
    <span class="card-icon">🦈</span>
    <strong>封包分析</strong>
    <span>七篇 Wireshark 課程筆記，從過濾語法到 TCP 交握。</span>
  </a>
  <a class="card" href="./主題/Linux-系統管理">
    <span class="card-icon">🐧</span>
    <strong>Linux 系統管理</strong>
    <span>九篇課程筆記，從指令操作、權限帳號到磁碟和網路服務。</span>
  </a>
  <a class="card" href="./主題/Shell-Script">
    <span class="card-icon">🐚</span>
    <strong>Shell Script</strong>
    <span>六篇 bash 課程筆記，從變數、if、迴圈到 cron 排程。</span>
  </a>
  <a class="card" href="./主題/Linux-Server">
    <span class="card-icon">🖥️</span>
    <strong>Linux Server</strong>
    <span>五篇課程筆記，從防火牆、DNS、網站到監控和備份。</span>
  </a>
  <a class="card" href="./主題/Kali-Linux">
    <span class="card-icon">🐉</span>
    <strong>Kali Linux</strong>
    <span>四篇資安課程筆記，從資訊蒐集、封包攻擊到密碼破解與個人防護。</span>
  </a>
  <a class="card" href="./主題/Kubernetes">
    <span class="card-icon">☸️</span>
    <strong>Kubernetes</strong>
    <span>八篇 K8s 課程筆記，從容器觀念、叢集架構與安裝，到 Deployment、Service 和 WordPress 實作。</span>
  </a>
  <a class="card" href="./主題/DevSecOps">
    <span class="card-icon">🔐</span>
    <strong>DevSecOps</strong>
    <span>DevSecOps 架構、CI／CD、Git 實作、Docker 容器、GitHub Actions 自動化與 Prometheus 監控告警。</span>
  </a>
  <a class="card" href="./主題/資安網路技術">
    <span class="card-icon">🛡️</span>
    <strong>資安網路技術</strong>
    <span>八篇 Cisco 課程筆記，從 IOS、VLAN、OSPF 路由，到 ACL、NAT 和 IPSec VPN。</span>
  </a>
  <a class="card" href="./主題/VMware">
    <span class="card-icon">🗄️</span>
    <strong>VMware 虛擬化</strong>
    <span>五篇課程筆記，從虛擬化概念、ESXi／vCenter 部署，到 vSphere 的虛擬網路與儲存。</span>
  </a>
</div>

## 課程筆記（依上課順序）

- [[網路基礎/01 網路概論|網路概論課程筆記（共六篇）]]
- [[封包分析/01 Wireshark 入門|網路封包分析實務課程筆記（共七篇）]]
- [[Linux 系統管理/01 認識 Linux 與準備實驗環境|Linux 系統管理課程筆記（共九篇）]]
- [[Shell Script/01 bash 基礎與變數|Shell Script 課程筆記（共六篇）]]
- [[Linux Server/01 課程架構與 pfSense 防火牆|Linux Server 課程筆記（共五篇）]]
- [[資安網路技術/01 Cisco IOS 基本操作與管理|資安網路技術課程筆記（共八篇）]]
- [[Kubernetes/01 從虛擬機到容器|Kubernetes 課程筆記（共八篇）]]
- [[VMware/01 虛擬化與 vSphere 概論|VMware 虛擬化課程筆記（共五篇）]]
- [[Kali Linux/01 資安入門、Kali 安裝與資訊蒐集|Kali Linux 課程筆記（共四篇）]]
- [[05 Git 發布補充說明|Git 發布補充說明]]
- [[網工班學習歷程|開始寫學習歷程]]

## 用標籤找筆記

<div class="tag-cloud">
  <a href="./tags/Linux">#Linux</a>
  <a href="./tags/Docker">#Docker</a>
  <a href="./tags/Kubernetes">#Kubernetes</a>
  <a href="./tags/Cisco">#Cisco</a>
  <a href="./tags/資安">#資安</a>
  <a href="./tags/CI-CD">#CI-CD</a>
  <a href="./tags/Git">#Git</a>
  <a href="./tags/Wireshark">#Wireshark</a>
  <a href="./tags/VMware">#VMware</a>
  <a href="./tags/Shell">#Shell</a>
  <a href="./tags/監控">#監控</a>
  <a href="./tags/防火牆">#防火牆</a>
</div>

## 關於這個網站

- [[關於/關於我|關於我：從電競選手到系統工程師]]
- [[關於/寫作流程|我怎麼寫、審查和發布文章]]
- 想看所有標籤：到 [[tags|標籤總覽]]，或點文章上方的標籤
- 右側的「圖譜」可以看到文章之間怎麼互相連結
