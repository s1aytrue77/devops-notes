---
title: 整理紀錄
date: 2026-12-14
tags:
  - 索引
---

LLM 每次整理 wiki（更新主題頁、標籤、連結）後，在最上面加一行紀錄。

- 2026-12-19：首頁加「學習地圖」（五站，依上課順序）和「用標籤找筆記」；42 篇筆記補上主題標籤，`CICD` 統一成 `CI-CD`；新增「關於我」頁面；文章底部試加 Giscus 留言區，後來決定關閉。
- 2026-12-18：課表上的「資訊安全實務」就是 Kali Linux 課，合併：首頁學習路線拿掉第 10 步、Kali Linux 改為 11/30～12/4，刪除空的「資訊安全實務」主題頁並把連結改指向 Kali Linux。
- 2026-12-18：新增「Kubernetes」系列 8 篇（容器觀念、K8s 架構、containerd／CRI／CNI、Vagrant＋kubeadm 安裝、Pod 與資源物件、Deployment 與調度、Service／ConfigMap／Secret、WordPress 實作），每篇含 Mermaid 圖、步驟表、踩雷與自我檢測；主題頁改寫，首頁學習路線拿掉「待補」、加卡片與課程清單。講義存到 講義/Kubernetes（不上傳）。
- 2026-12-18：新增「資安網路技術」系列 8 篇（IOS、Switch 與 Port Security、VLAN／Trunk／單臂路由、靜態路由、RIP 與 OSPF、ACL、NAT、IPSec VPN），每篇含 Mermaid 圖、設定表、踩雷與自我檢測；主題頁改寫，首頁學習路線拿掉「待補」、加卡片與課程清單。講義 PDF 存到 講義/資安網路技術（不上傳）。
- 2026-12-18：新增 DevSecOps 第 13 篇「Prometheus 服務監控」（1-1～3-2：狀態頁、exporter、抓取設定、rate、兩條告警規則與演練、實際踩到的雷，含 2 張 Mermaid 圖）；加入主題頁、首頁關鍵字。
- 2026-12-18：第 12 篇開頭加「白板大圖」：依課堂白板重畫三層（Dockerfile→Compose→監控告警）、程式＋Dockerfile→Image、原本 GitHub Pages vs Docker 版對照（3 張 Mermaid＋對照表）。
- 2026-12-18：第 12 篇補上單元五 5-2、5-3：compose 兩個服務、網路與服務名字（localhost 陷阱）、stop/start 看檢查紀錄、實際踩到的雷，新增 2 張 Mermaid 圖；標題改為「自己打造網站服務：Dockerfile 與 compose」。
- 2026-12-18：新增 DevSecOps 第 12 篇「自己寫 Dockerfile：從一個 FROM 到多階段建置」（Docker 單元五 5-1：health check 設定、單一 FROM 到多階段建置、讀懂 Quartz 的 Dockerfile，含 2 張 Mermaid 圖）；加入主題頁。
- 2026-12-18：依課堂板書重畫兩張圖：第 10 篇開頭加「從寫程式到上線」總覽圖（Git→Actions 自動測試→建置映像檔→Docker Hub→伺服器容器），第 09 篇加「從主機查看容器、容器的一生」（ps／logs／exec 與 執行中⇄已停止→已移除）。連同第 11 篇今日複習一起發布；修正 wikilink 別名裡的 ASCII 斜線被截斷的問題。
- 2026-12-17：新增 VMware 虛擬化課程筆記 5 篇（虛擬化概念、Workstation 網路模式、巢狀虛擬化部署 ESXi＋vCenter、vSphere 虛擬網路、vSphere 虛擬儲存），每篇含架構 Mermaid 圖、設定表與自我檢測；講師個資一律不放、私有 IP 改用占位字。更新 VMware 主題頁與首頁學習路線（第 3 關改為已整理、加卡片）。
- 2026-12-17：新增 DevSecOps 第 11 篇「今日複習：從手動封裝到自動化 CI/CD」（12/17 複習統整：手動→自動大圖、Docker 指令速查、5-1 用自己的檔案講清楚＋「手打指令 vs docker.yml」對照表、今天踩的雷、自我檢測）；加入 DevSecOps 主題頁。
- 2026-12-17：新增 DevSecOps 第 10 篇「GitHub Actions 自動推送 Docker 映像檔」（Docker 加碼題：web/index.html＋兩行 nginx Dockerfile、test／build／deploy 三個 job 的 workflow，含 2 張 Mermaid 流程圖與實際踩雷）；更新 DevSecOps 主題頁、首頁關鍵字與卡片。
- 2026-12-17：新增 DevSecOps 第 09 篇「Docker 容器應用封裝：從拉取到交付」（當天上午 Git 多人協作複習＋下午 Docker 跟著打 40 動作的整理，含 5 張 Mermaid 圖與八段實作、npm ci/port 衝突等實際遇到的問題）；更新 DevSecOps 主題頁與首頁學習路線關鍵字。
- 2026-12-17：新增 Kali Linux 課程筆記 4 篇（DAY 1～4，資安課；掃描／攻擊目標都換成內網練習機或 example.com，講義裡的真人 email、補習班網域都拿掉，筆記只保留原理不放可直接執行的攻擊腳本，並強調僅限授權環境）；更新主題頁、首頁學習路線和卡片。
- 2026-12-17：新增 Linux Server 課程筆記 5 篇（DAY 1～5，講義錯誤寫在每篇「遇到的問題與解法」，外網 IP 和網域改用範例值）；更新主題頁、首頁學習路線和卡片。
- 2026-12-16：新增 Linux 系統管理課程筆記 9 篇（DAY 1～9，講義錯誤寫在每篇「遇到的問題與解法」）；更新主題頁、首頁學習路線和卡片。
- 2026-12-16：手打課 1-1～6-2 全部完成，新增「自動上線部落格課程總複習」（DevSecOps 08），加入 DevSecOps 主題頁。
- 2026-12-16：GitHub repo 改名為 study-blog，網站網址改為 s1aytrue77.github.io/study-blog/（舊網址失效）。
- 2026-12-16：新增「不小心推出敏感檔的補救」（devsecops 07，含 git show 截圖），加入 DevSecOps 主題頁。
- 2026-12-16：devsecops 6 篇檔名加上 01～06 編號（照主題頁順序），側邊欄排序與主題頁一致；更新所有連結。
- 2026-12-16：新增「Git branch 與 PR 觀念」（devsecops），加入 DevSecOps 主題頁，寫作流程 ⑥ 加上連結；寫作流程細修（PR #3）。
- 2026-12-15：發布 Shell Script 6 篇；首頁學習路線拿掉 Shell Script 的「待補」，加上主題卡片與課程筆記連結。
- 2026-12-15：新增「Shell Script」資料夾，依 Shell Script 講義整理 6 篇草稿（bash 基礎、輸入輸出、條件判斷與 for、變數處理與參數、while／until 與函式、常用指令與排程），註明講義錯誤；更新 Shell Script 主題頁。
- 2026-12-15：建立全部 14 門課的主題頁（日期、待補）；首頁學習路線依上課時間列出全部課程，未整理的標「待補」。
- 2026-12-15：發布封包分析 7 篇；首頁學習路線、主題卡片、課程筆記與側邊欄改成依上課時間排序（網路概論 → 封包分析 → … → DevOps → AWS）。
- 2026-12-15：新增「封包分析」資料夾，依網路封包分析實務講義整理 7 篇草稿（Wireshark 入門、過濾語法、Ping 與 ARP、DNS 與 UDP、FTP 與 TCP、HTTP、封包實作與網路倫理）；新增封包分析主題頁，網路基礎主題頁加上連結。
- 2026-12-14：「Git 指令實作紀錄」恢復原本內容；新增「Git 發布補充說明」並加入 DevSecOps 主題頁。
- 2026-12-14：新增「網路基礎」資料夾，依網路概論講義整理 6 篇草稿（概論、OSI、乙太網路、IP／TCP／UDP、VLAN 與子網路、無線網路）；更新網路基礎主題頁。
- 2026-12-14：推上 GitHub（s1aytrue77/devops-notes）；新增「Git 指令實作紀錄」草稿。
- 2026-12-14：新增 devsecops 資料夾（3 篇草稿：架構、CI/CD 流程、工具整理）與 DevSecOps 主題頁；修正文章範本屬性格式。
- 2026-12-14：建立部落格骨架、範例文章與兩個主題頁。
