# 回饋

本檔記任務結束時對自有套件、全域技能、全域設定之調整提案,一條一列,只增不改;處置結果另記一列並寫明承接哪一條.

| 日期 | 類別 | 對象 | 內容 | 依據 |
|---|---|---|---|---|
| 2026-12-28 | 自有套件 | w-jsonview-table | #1 與本套件 1.0.59 同形:先清空元素並加類別才產生表格,資料含循環參照時拋 `RangeError` 而元素已成空白;元素為 `null` 時為原生 `TypeError`.建議比照本帳本 R3 | `src/WJsonviewTable.mjs:73-80`,以假 DOM 實跑 |
| 2026-12-28 | 自有套件 | w-consolelog | #2 字串、數字、布林值、函數由該套件自行放入元素,且以 HTML 解讀,含標籤之文字顯示結果與本套件(一律為文字)不同.本套件晚於 1.0.59 起可顯示頂層單一值,可改為全部交由本套件顯示 | `src/WConsolelog.mjs:19-41`;本帳本 R1 |
| 2026-12-29 | 自有套件 | w-consolelog | #3 以 `innerHTML` 與 `insertAdjacentHTML` 指派字串,啟用 Trusted Types 之頁面會拒絕;本套件晚於 1.0.60 起已可於該類頁面使用.#2 改為全部交由本套件顯示時可一併處理 | `src/WConsolelog.mjs:37,66`,讀碼判定,未實跑 |
| 2026-12-29 | 自有套件 | w-jsonview-table | #4 與本套件 1.0.60 同形:以 `innerHTML = ''` 清空,啟用 Trusted Types 之頁面會拒絕;各元素由執行該套件之文件建立,而非元素所在之文件.可與 #1 一併處理,比照本帳本 R8 第 1、4 點 | `src/WJsonviewTable.mjs:73`,及 `document.createElement` 6 處(98、108、182、185、255、303),讀碼判定,未實跑 |
| 2026-12-31 | 自有套件 | w-consolelog | #5 `limitData` 以沒有可列舉之鍵者原樣交入為前提計其節點數,而本套件晚於 1.0.61 起列出 `Map`、`Set` 之內容,該上限管不到這部分:兩萬項之 `Map` 會建立 60,001 列,含自己之 `Map` 由顯示 `{0}` 變為顯示失敗文字.建議改以 `expanded` 給層數並給 `lazy: true`,移除 `limitData`(`lazy` 只限層數,單一層之項數很多者仍一次建立該層,要設限者須另計);釘住本套件顯示之一案與其 README 一併更新 | `src/WConsolelog.mjs:79-126,134`;`test/unit-WConsolelog.test.mjs:122`;以工作樹版實跑 |
| 2026-12-31 | 自有套件 | w-consolelog | 承接 #5:w-consolelog 改用 `expanded`、`lazy` 與 `maxNodes`,由主控另立一輪,於本套件發布後進行 | 主控裁示(2026-12-31);本帳本 R9 之 `maxNodes` 行為表 |
