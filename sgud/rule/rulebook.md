# 規則帳本

本檔為套件設計與開發階段之規則帳本(藍圖),為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.當前已做到哪些記於`sgud/state/state.md`.過長時依類型拆為`rulebook_<類型>.md`,本檔只留索引.

## 索引

| 條 | 規則 | 測試 |
|---|---|---|
| R1 | 何種值可展開、各值如何顯示 | `unit-WJsonviewTree`〈各種值之列〉〈頂層為單一值〉 |
| R2 | 展開與收合之狀態 | 同檔〈展開與收合〉 |
| R3 | 輸入檢查先於副作用,失敗時不更動元素 | 同檔〈放入元素與失敗時不更動〉 |
| R4 | 每個鍵只讀取一次 | 同檔〈讀取〉 |
| R5 | 非 JSON 資料之界限(刻意不做) | 同檔〈非JSON資料之界限〉 |
| R6 | README 之範例須可照抄執行 | `unit-readme` |
| R7 | 測試之載入方式與假 DOM | `test/tools/viewKit.mjs`、`test/tools/fakeDom.mjs` |
| R8 | 元素所在之文件:以其建立各列、展開收合不只靠樣式檔、不以字串指派 HTML | `unit-WJsonviewTree`〈元素所在之文件〉 |

盤點指令皆於套件根執行.

## R1 值之顯示

1. 只有物件與陣列為可展開之列,帶子項數量(`{n}`、`[n]`);其餘之值(含 `null`)為 `鍵 : 值` 之列,值之類別為 `wjv-json-<型別>`,`null` 為 `wjv-json-null`.
2. 頂層與子層用同一判定(`setNodeValue`).頂層為單一值時只顯示值,沒有鍵與冒號.
3. 頂層之字串不解析為 JSON,`undefined` 等非 JSON 之單一值亦照樣顯示,不拋錯:使用端會以本套件顯示任意之記錄內容,拋錯會使其後之內容不再顯示.
4. 型別只由 `getType` 判定,不另寫 `typeof x === 'object'`(`null` 之 `typeof` 為 `'object'`).

- 盤點:`git grep -nE "typeof |getType\(" -- src/*.mjs`,共 3 處:`getType` 之宣告與其內之 `typeof`,及 `setNodeValue` 之呼叫(已套).

## R2 展開與收合

1. `option.expanded` 只有 `true` 為全部展開,其餘(含 `'true'`、`1`)為只顯示頂層一列.
2. 點選一列只切換該列;收合後再展開,其下各列維持原來之展開狀態.

## R3 輸入檢查與副作用之次序

1. 先檢查 `rootElem`,再產生全部之列(循環參照於此時判定),皆成功後才清空元素、加類別、放入各列.任何拋錯皆不更動元素之內容與類別.
2. 訊息為固定文字,不含輸入值:`invalid rootElem: must be an element`、`invalid jsonObj: must not contain circular references`.
3. 元素以 `nodeType === 1` 判定,不用 `instanceof Element`:其他框架(iframe)之元素亦須可用.本套件零依賴,故不匯入自有套件之元素判斷函數.
4. 循環參照以祖先集合判定:只有自己包含自己者才算,同一物件於多處重複出現者照常完整顯示.
5. 循環參照為拋錯,不以標記顯示:互相參照之物件(元件實例等)以標記顯示時,每一條不重複之路徑都會展開,列數可達指數量級而使頁面停止回應.

- 盤點:`git grep -nE "rootElem\.|throw new Error" -- src/*.mjs`,共 6 處:拋錯 2 處,更動元素 3 處(清空、加類別、放入)且相連於 `Init` 之末(已套),另 1 處為讀取所在之文件(R8).

## R4 每個鍵只讀取一次

判定型別與顯示之值須為同一次讀取所得(屬性可能為 getter).

- 盤點:`git grep -nE "obj\[" -- src/*.mjs`,1 處(已套).

## R5 非 JSON 資料之界限(刻意不做)

| 情形 | 現行行為 | 不做之理由 |
|---|---|---|
| 繼承之可列舉屬性 | 照列並計入數量(`for..in`) | JSON 資料沒有此類屬性;`URL`、`DOMRect` 等平台物件之欄位全為繼承,只列自身之鍵會使其變成 `{0}` |
| 稀疏陣列之空槽 | 不列出,`[n]` 為所列出之項數 | JSON 陣列沒有空槽;依 `length` 逐一列出時,只有一個大索引之陣列會產生等量之列 |
| `Date`、`RegExp`、`Map`、`Set`、`Error` | 顯示為 `{0}` | 非 JSON 資料;各型別之呈現方式屬新功能.README 請使用端先轉換 |
| 巢狀過深(約 2,800 層以上,依執行環境) | 拋出執行環境之 `RangeError`,元素不變(R3) | 改為不受限須重寫走訪、繪製、收合、展開四處;另設較低之上限會拒絕現在可顯示之資料 |

- 盤點:`git grep -nE "for \(let .* in " -- src/*.mjs`,1 處.
- 要改變任一列者,先改本表與 README〈顯示規則〉,再改程式與測試.

## R6 README 之範例

README 內呼叫本套件之程式碼區塊,由 `unit-readme` 逐段實跑.增刪範例時,同步該檔第 1 案之區塊數.

## R7 測試之載入方式與假 DOM

1. 原始碼首行匯入 css 而 Node.js 不認得,測試一律經 `test/tools/viewKit.mjs` 載入(以 `registerHooks` 將 css 換為空模組).
2. 假 DOM 不含樣式、排版與 HTML 解析,只以 `createDocument` 之選項表示有無載入樣式、是否啟用 Trusted Types、是否為 HTML 文件.改動樣式、隱藏或點選之作法時,另以建置產物於真瀏覽器確認:一般頁面、iframe 與 Shadow DOM(有無載入樣式各一)、啟用 Trusted Types 之頁面,各驗隱藏之列不可見、以滑鼠點選有作用.

## R8 元素所在之文件

`rootElem` 可在 iframe 或 Shadow DOM 內,該處不一定載入本套件之樣式.

1. 各列由 `rootElem.ownerDocument` 建立,並以 `createElementNS` 給定 HTML 命名空間:該文件不是 HTML(例如 SVG)時,`createElement` 建立者不是 HTML 元素,`hidden` 與 `innerText` 皆無作用.
2. 隱藏之列同時加類別 `wjv-json-hide` 與 `hidden` 屬性.類別供樣式檔(含使用端之覆寫)使用;`hidden` 供沒有樣式時使用,有樣式時由 `.wjv-line` 之 `display` 蓋過而不影響外觀.不用行內 `display`,因其優先於使用端之覆寫.
3. 沒有樣式時圖示高度為 0 而點不到,改由點選該列切換;圖示有高度,或被頁面隱藏(沒有方框)時,仍只由圖示切換.只做第 2 點而不做本點者,預設只剩頂層一列且無法展開.
4. 不以字串指派 HTML(`innerHTML` 等),清空用 `textContent`:啟用 Trusted Types 之頁面會拒絕.
5. 不代使用端把樣式載入 iframe 或 Shadow DOM,由使用端自行載入(README〈iframe 與 Shadow DOM〉).
6. 縮排以 `style.marginLeft` 設定,不用 `setAttribute('style', …)`:頁面之 CSP 不允許行內樣式時,後者不生效而各層沒有縮排.

- 盤點:`git grep -nE "createElement(NS)?\('?h|[^.]document\." -- src/*.mjs`,1 處(`createElement` 函數內之 `createElementNS`,已套);`git grep -nE "wjv-json-hide|\.hidden" -- src/*.mjs`,4 處,類別與屬性成對(已套);`git grep -nE "innerHTML|outerHTML|insertAdjacentHTML|document\.write" -- src/*.mjs`,只有 1 處註解(已套);`git grep -nE "setAttribute\('style'" -- src/*.mjs`,0 處.

## 破壞性變更紀錄

見 README〈Breaking changes〉.
