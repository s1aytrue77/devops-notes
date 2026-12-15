import { PageLayout, SharedLayout } from "./quartz/cfg"
import * as Component from "./quartz/components"

// components shared across all pages
export const sharedPageComponents: SharedLayout = {
  head: Component.Head(),
  header: [],
  afterBody: [],
  footer: Component.Footer({
    author: "CKC102_林聖博",
    links: {
      "GitHub 原始碼": "https://github.com/s1aytrue77/devops-notes",
      "RSS 訂閱": "https://s1aytrue77.github.io/devops-notes/index.xml",
    },
  }),
}

// components for pages that display a single page (e.g. a single note)
export const defaultContentPageLayout: PageLayout = {
  beforeBody: [
    Component.ConditionalRender({
      component: Component.Breadcrumbs(),
      condition: (page) => page.fileData.slug !== "index",
    }),
    Component.ArticleTitle(),
    Component.ContentMeta(),
    Component.TagList(),
  ],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
        { Component: Component.ReaderMode() },
      ],
    }),
    Component.Explorer({
      // 依上課時間排序：課程資料夾與主題頁照課表，其餘放後面；檔案依檔名編號
      sortFn: (a, b) => {
        const order = ["網路基礎", "封包分析", "vmware", "linux-系統管理", "shell", "linux-server", "資安網路", "kubernetes", "kali", "資訊安全", "devsecops", "devops", "aws", "企業雲端", "gcp", "主題", "文章", "關於"]
        // 不要在這裡宣告具名函式：這段會被轉成字串在瀏覽器執行
        const sa = (a.slugSegment || "").toLowerCase()
        const sb = (b.slugSegment || "").toLowerCase()
        let ra = order.length
        let rb = order.length
        for (let i = order.length - 1; i >= 0; i--) {
          if (sa.startsWith(order[i])) ra = i
          if (sb.startsWith(order[i])) rb = i
        }
        if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1
        // 檔案只有「主題」資料夾裡的主題頁照課表排，其他檔案照檔名
        const useRank = a.isFolder || String(a.slug).startsWith("主題/")
        const d = useRank ? ra - rb : 0
        if (d !== 0) return d
        return (a.slugSegment || "").localeCompare(b.slugSegment || "", undefined, { numeric: true, sensitivity: "base" })
      },
    }),
  ],
  right: [
    Component.Graph(),
    Component.DesktopOnly(Component.TableOfContents()),
    Component.Backlinks(),
  ],
}

// components for pages that display lists of pages  (e.g. tags or folders)
export const defaultListPageLayout: PageLayout = {
  beforeBody: [Component.Breadcrumbs(), Component.ArticleTitle(), Component.ContentMeta()],
  left: [
    Component.PageTitle(),
    Component.MobileOnly(Component.Spacer()),
    Component.Flex({
      components: [
        {
          Component: Component.Search(),
          grow: true,
        },
        { Component: Component.Darkmode() },
      ],
    }),
    Component.Explorer({
      // 依上課時間排序：課程資料夾與主題頁照課表，其餘放後面；檔案依檔名編號
      sortFn: (a, b) => {
        const order = ["網路基礎", "封包分析", "vmware", "linux-系統管理", "shell", "linux-server", "資安網路", "kubernetes", "kali", "資訊安全", "devsecops", "devops", "aws", "企業雲端", "gcp", "主題", "文章", "關於"]
        // 不要在這裡宣告具名函式：這段會被轉成字串在瀏覽器執行
        const sa = (a.slugSegment || "").toLowerCase()
        const sb = (b.slugSegment || "").toLowerCase()
        let ra = order.length
        let rb = order.length
        for (let i = order.length - 1; i >= 0; i--) {
          if (sa.startsWith(order[i])) ra = i
          if (sb.startsWith(order[i])) rb = i
        }
        if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1
        // 檔案只有「主題」資料夾裡的主題頁照課表排，其他檔案照檔名
        const useRank = a.isFolder || String(a.slug).startsWith("主題/")
        const d = useRank ? ra - rb : 0
        if (d !== 0) return d
        return (a.slugSegment || "").localeCompare(b.slugSegment || "", undefined, { numeric: true, sensitivity: "base" })
      },
    }),
  ],
  right: [],
}
