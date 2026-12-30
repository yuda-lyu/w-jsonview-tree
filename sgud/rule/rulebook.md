# 規則帳本

本檔為套件設計與開發階段之規則帳本(藍圖),為要求程式碼須長成什麼樣,或由規格產出之測試(項目/說明/流程)有哪些,包含軸、單一擁有者、已知限制、破壞性變更紀錄,以及對應是哪些測試檔案或指令等,由agent自行編列、擴充與維護.當前已做到哪些記於`sgud/state/state.md`.過長時依類型拆為`rulebook_<類型>.md`,本檔只留索引.

## 索引

| 條 | 規則 | 測試 |
|---|---|---|
| R1 | 何種值可展開、各值如何顯示 | `unit-WJsonviewTree`〈各種值之列〉〈頂層為單一值〉 |
| R2 | 展開與收合之狀態 | 同檔〈展開與收合〉 |
| R3 | 輸入檢查先於副作用,失敗時不更動元素 | 同檔〈放入元素與失敗時不更動〉 |
| R4 | 每個鍵只讀取一次 | 同檔〈讀取〉 |
| R5 | 非 JSON 資料之顯示與界限(含刻意不做者) | 同檔〈非JSON資料之界限〉 |
| R6 | README 之範例須可照抄執行 | `unit-readme` |
| R7 | 測試之載入方式與假 DOM | `test/tools/viewKit.mjs`、`test/tools/fakeDom.mjs` |
| R8 | 元素所在之文件:以其建立各列、展開收合不只靠樣式檔、不以字串指派 HTML | `unit-WJsonviewTree`〈元素所在之文件〉 |
| R9 | 預設展開之層數、延後建立與節點數上限(含行為表) | `unit-WJsonviewTree`〈展開之層數〉〈延後建立〉〈建立之節點數上限〉〈選項之檢測〉 |

盤點指令皆於套件根執行.

## R1 值之顯示

1. 可展開之列為物件、陣列、`Map`、`Set`(`isBranch`),帶子項數量(`{n}`、`[n]`、`Map {n}`、`Set {n}`);其餘之值(含 `null`、`Date`、`RegExp`、`Error`)為 `鍵 : 值` 之列,值之類別為 `wjv-json-<型別>`,`null` 為 `wjv-json-null`.
2. 頂層與子層用同一判定(`setNodeValue`).頂層為單一值時只顯示值,沒有鍵與冒號.
3. 頂層之字串不解析為 JSON,`undefined` 等非 JSON 之單一值亦照樣顯示,不拋錯:使用端會以本套件顯示任意之記錄內容,拋錯會使其後之內容不再顯示.
4. 型別只由 `getType` 判定,不另寫 `typeof x === 'object'`(`null` 之 `typeof` 為 `'object'`).內建物件由 `getObjectType` 判定(R5).
5. 看不出差別之值不併為同一文字:負零顯示 `-0`,BigInt 帶 `n`(`5n`).文字皆由 `getText` 產生.
6. 字串、函數原始碼、正規表示式、錯誤之值保留換行與連續空白:以樣式檔之 `white-space: pre-wrap`,不用行內樣式,使用端仍可覆寫.選取複製所得與原字串相同;例外為字串最末之一個換行,瀏覽器之選取不含它.值以外之文字(鍵名、數量)不在此限.

- 盤點:`git grep -nE "typeof val|getType\(|getType," -- src/*.mjs`,共 5 列:讀取選項 1 列(`toPositiveInt`),`getType` 之宣告與其內之 `typeof`,以及 `setNodeValue`、`setLazyNodeValue` 之呼叫(已套);`git grep -n "white-space" -- src/*.css`,1 處(已套).

## R2 展開與收合

1. `option.expanded` 之 `true` 為全部展開,正整數為展開之層數,其餘(含 `'true'`)為只顯示頂層一列(R9).
2. 點選一列只切換該列;收合後再展開,其下各列維持原來之展開狀態.

## R3 輸入檢查與副作用之次序

1. 先檢查 `rootElem`,再產生全部之列(循環參照於此時判定),皆成功後才清空元素、加類別、放入各列.任何拋錯皆不更動元素之內容與類別.
2. 訊息為固定文字,不含輸入值:`invalid rootElem: must be an element`、`invalid jsonObj: must not contain circular references`.
3. 元素以 `nodeType === 1` 判定,不用 `instanceof Element`:其他框架(iframe)之元素亦須可用.本套件零依賴,故不匯入自有套件之元素判斷函數.
4. 循環參照以上層各節點之來源物件判定(`hasAncestor`):只有自己包含自己者才算,同一物件於多處重複出現者照常完整顯示.
5. `option.lazy` 非 `true` 時,循環參照為拋錯,不以標記顯示:互相參照之物件(元件實例等)以標記顯示時,每一條不重複之路徑都會展開,列數可達指數量級而使頁面停止回應.`option.lazy` 為 `true` 時只建立展開之層,故改為顯示標記(R9 第 3 點).
6. 第 1 點於 `option.lazy` 為 `true` 時,只及於初次顯示所建立之列;其後點選而建立之列插入於該列之下,不更動其他列.

- 盤點:`git grep -nE "rootElem\.|throw new Error" -- src/*.mjs`,共 7 處:拋錯 2 處,更動元素 3 處(清空、加類別、放入)且相連於 `Init` 之末(已套),另 2 處為讀取所在之文件(R8).

## R4 每個鍵只讀取一次

判定型別與顯示之值須為同一次讀取所得(屬性可能為 getter).`option.lazy` 為 `true` 時,該次讀取於上層首次展開時才發生.各選項亦只讀取一次.

- 盤點:`git grep -nE "items\[" -- src/*.mjs`,4 處:`traverseObject` 2 處(`Map`、`Set` 與其餘各一,每次只執行其一)與 `getItem` 1 處,分別供 `lazy` 非 `true` 與為 `true` 者(已套);另 1 處在 `traverseTree`,為節點而非資料.

## R5 非 JSON 資料之顯示與界限

內建物件之顯示:

| 型別 | 顯示 | 可展開 |
|---|---|---|
| `Date` | ISO 8601 文字(`toISOString`),無效者 `Invalid Date` | 否 |
| `RegExp` | 原始寫法(`/a/g`) | 否 |
| `Error`(含其子類) | `名稱: 訊息`,訊息為空者只有名稱;其餘屬性不列出 | 否 |
| `Map` | `Map {n}`,其下以序號為鍵,值為 `[鍵, 值]` | 是 |
| `Set` | `Set {n}`,其下以序號為鍵 | 是 |

1. 以內部標籤(`Object.prototype.toString`)判定,不用 `instanceof`:其他框架(iframe)之物件亦同.標籤可由一般物件以 `Symbol.toStringTag` 自訂,故另以只有該內建物件才有之內部資料確認(`checkers`),不是者視為一般物件.`Error` 只以標籤是否自訂判定,故自訂 `Symbol.toStringTag` 之 `Error` 一律視為一般物件,列出其可列舉之鍵(少見,且不拋錯).
2. 取值與走訪用原型上之方法(`Map.prototype.forEach.call` 等),不呼叫物件自身之同名屬性.
3. `RegExp`、`Error` 之文字由可被改寫之屬性組成,讀取拋錯者顯示 `[Unreadable]`(類別 `wjv-json-unreadable`),不論 `option.lazy`.
4. `Map`、`Set` 之內容先放入內部陣列,再以序號列出(`isList`),不以 `for..in` 列舉;`[鍵, 值]` 為不繼承 `Array.prototype` 之陣列.理由:頁面於 `Array.prototype` 加入可列舉屬性時,內部陣列會多出不屬於內容之列.資料內之一般陣列照列繼承屬性(下表第一列).

刻意不做:

| 情形 | 現行行為 | 不做之理由 |
|---|---|---|
| 繼承之可列舉屬性 | 照列並計入數量(`for..in`) | JSON 資料沒有此類屬性;`URL`、`DOMRect` 等平台物件之欄位全為繼承,只列自身之鍵會使其變成 `{0}` |
| 稀疏陣列之空槽 | 不列出,`[n]` 為所列出之項數 | JSON 陣列沒有空槽;依 `length` 逐一列出時,只有一個大索引之陣列會產生等量之列 |
| `DOMException`、以 `Proxy` 包裝之 `Map` 等 | 視為一般物件,列出其可列舉屬性 | 標籤不是 `Error`,或沒有該內建物件之內部資料;前者之欄位(`name`、`message`、`code`)照列即可讀 |
| 型別化陣列、`Promise`、`WeakMap` 等其餘內建物件 | 視為一般物件,列出其可列舉屬性 | 未列為需求;型別化陣列逐項列出即可讀 |
| `option.lazy` 不是 `true` 而巢狀過深(約 2,800 層以上,依執行環境) | 拋出執行環境之 `RangeError`,元素不變(R3) | 只有走訪資料(`traverseObject`)仍為遞迴:此模式不攔截讀取之錯誤,過深時立即拋錯而不顯示一部分;另設較低之上限會拒絕現在可顯示之資料.要顯示者給 `lazy: true`(R9 第 7 點) |

- 盤點:`git grep -nE "for \(let .* in " -- src/*.mjs`,2 處(`getKeys`、`traverseObject`,列舉方式相同);`git grep -n "instanceof" -- src/*.mjs`,0 處.
- 要改變任一列者,先改本表與 README〈顯示規則〉,再改程式與測試.

## R6 README 之範例

README 內呼叫本套件之程式碼區塊,由 `unit-readme` 逐段實跑.增刪範例時,同步該檔第 1 案之區塊數(現為 5).

## R7 測試之載入方式與假 DOM

1. 原始碼首行匯入 css 而 Node.js 不認得,測試一律經 `test/tools/viewKit.mjs` 載入(以 `registerHooks` 將 css 換為空模組).每頁一次之狀態(R9 第 5 點之警告)以其 `loadFresh` 另載一份.
2. 假 DOM 不含樣式、排版與 HTML 解析,只以 `createDocument` 之選項表示有無載入樣式、是否啟用 Trusted Types、是否為 HTML 文件.
3. 以本機建立之元素比對者,先斷言所建立之元素數大於 1 且含各列(`assertCreated`),再核對標籤與命名空間:只核對後者時,改由其他文件建立之元素不在比對之列而照樣通過.
4. 樣式檔之規則(例如 `white-space`)以讀取 css 檔斷言,實際之顯示與複製另於真瀏覽器確認.
5. 改動樣式、隱藏或點選之作法時,另以建置產物於真瀏覽器確認:一般頁面、iframe 與 Shadow DOM(有無載入樣式各一)、啟用 Trusted Types 之頁面,各驗隱藏之列不可見、以滑鼠點選有作用.

## R8 元素所在之文件

`rootElem` 可在 iframe 或 Shadow DOM 內,該處不一定載入本套件之樣式.

1. 各列(含展開時才建立者)由 `rootElem.ownerDocument` 建立,並以 `createElementNS` 給定 HTML 命名空間:該文件不是 HTML(例如 SVG)時,`createElement` 建立者不是 HTML 元素,`hidden` 與 `innerText` 皆無作用.
2. 隱藏之列同時加類別 `wjv-json-hide` 與 `hidden` 屬性.類別供樣式檔(含使用端之覆寫)使用;`hidden` 供沒有樣式時使用,有樣式時由 `.wjv-line` 之 `display` 蓋過而不影響外觀.不用行內 `display`,因其優先於使用端之覆寫.
3. 沒有樣式時圖示高度為 0 而點不到,改由點選該列切換;圖示有高度,或被頁面隱藏(沒有方框)時,仍只由圖示切換.有樣式而頁面只隱藏圖示本身(`.wicon`)時,其外框仍有高度(實測 21px,由該列之彈性排版撐開),故亦只由圖示切換.只做第 2 點而不做本點者,預設只剩頂層一列且無法展開.
4. 不以字串指派 HTML(`innerHTML` 等),清空用 `textContent`:啟用 Trusted Types 之頁面會拒絕.
5. 不代使用端把樣式載入 iframe 或 Shadow DOM,由使用端自行載入(README〈iframe 與 Shadow DOM〉).
6. 縮排以 `style.marginLeft` 設定,不用 `setAttribute('style', …)`:頁面之 CSP 不允許行內樣式時,後者不生效而各層沒有縮排.CSP 只影響由本套件之程式插入之樣式(建置產物執行時插入之 `<style>`);頁面以 `<link>` 載入之樣式檔依 `style-src` 之來源判定,允許者照常生效.

- 盤點:`git grep -nE "createElement(NS)?\('?h|[^.]document\." -- src/*.mjs`,1 處(`createElement` 函數內之 `createElementNS`,已套);`git grep -nE "wjv-json-hide|\.hidden" -- src/*.mjs`,4 處,類別與屬性成對(已套);`git grep -nE "innerHTML|outerHTML|insertAdjacentHTML|document\.write" -- src/*.mjs`,只有 1 處註解(已套);`git grep -nE "setAttribute\('style'" -- src/*.mjs`,0 處.

## R9 預設展開之層數與延後建立

1. `option.expanded` 收布林值或正整數(數字字串亦收),正規化為層數:`false` 為 0,`true` 為全部,`n` 為 `n`.層數大於該節點之深度(頂層為 0)者預設展開,故 `1` 只展開頂層.
2. `option.lazy` 為 `true` 時,子節點於該層首次展開才建立,並於該時讀取其鍵與值;未展開之列只列舉其鍵以顯示數量,不讀取值.建立後即不再重讀,收合再展開沿用原有之列.
3. `lazy` 為 `true` 時,不因資料內容而拋錯:循環參照顯示 `[Circular]`(類別 `wjv-json-circular`),讀取時拋錯者顯示 `[Unreadable]`(類別 `wjv-json-unreadable`),列舉鍵時拋錯者於數量處顯示 `[Unreadable]`.理由:子節點於點選時才建立,該時沒有呼叫端可接收錯誤.`lazy` 為 `false` 者,循環參照與讀取時之錯誤照 R3 拋出.
4. 循環參照兩種模式皆以上層各節點之來源物件判定(`hasAncestor`).`lazy` 為 `false` 者,一個節點之子節點建完即釋放其來源物件,不使資料隨畫面留存.
5. `expanded`、`lazy`、`maxNodes` 給了而無效者用預設(`undefined`、`null` 為未給).`option.debug` 為 `true` 時另以 `option.funLog` 或 `console.warn` 警告,同一選項每個頁面只警告一次,訊息不含所給之值;`debug` 與 `funLog` 於其他選項之後才讀取.本套件零依賴,故自行實作,不匯入自有套件之選項讀取函數.
6. 沒有另設全部展開或全部收合之函數:以 `expanded: true`、`expanded: false` 重新顯示即是.`lazy` 為 `true` 而 `expanded` 為 `true` 者建立全部節點,另給 `maxNodes` 者至上限為止.
7. `lazy` 為 `true` 時由上層往下層逐一建立,不以遞迴:遞迴時呼叫堆疊用盡之錯誤可能落在讀取資料之處,而被第 3 點當成讀取失敗,使其下之內容無聲消失.繪製、收合、展開亦不以遞迴(`traverseTree`):逐層點選或一次建立數千層以上者,收合時不得拋錯而使狀態只改一半.
8. `option.maxNodes` 只以子項之數量判定,不讀取其值.數量取建立該列時所列舉者(即該列所顯示者),不為判定再列舉一次:放不下之節點可能很多而各有大量之鍵.故讀取時會另行增刪其他物件之鍵者(有副作用之 getter),實際所建立之數可能與判定時不同.

行為表(「建立」指建立節點與列;每格皆有測試):

| `lazy` | `expanded` | 一般資料 | 循環參照 | 超大資料(含多處共用同一物件) |
|---|---|---|---|---|
| `false` | `false` | 建立全部,只顯示頂層 | 拋錯,元素不變 | 建立全部 |
| `false` | `n` | 建立全部,顯示至第 `n` 層 | 拋錯,元素不變(即使在第 `n` 層以下) | 建立全部 |
| `false` | `true` | 建立並顯示全部 | 拋錯,元素不變 | 建立全部 |
| `true` | `false` | 只建立頂層一列 | 不拋錯,展開至該處時顯示 `[Circular]` | 只建立頂層一列 |
| `true` | `n` | 建立並顯示至第 `n` 層,其下待展開 | 不拋錯,第 `n` 層以內者即顯示 `[Circular]` | 只建立至第 `n` 層 |
| `true` | `true` | 建立並顯示全部 | 不拋錯,每條路徑至重複處為止 | 建立全部(互相參照之物件可達指數量級,同 R3 第 5 點);要設限者給 `option.maxNodes` |

`option.maxNodes`(呼叫當下一次建立之節點數上限)之行為表.每一列為一個節點,含頂層;只給層數做不到[小資料全部展開,大資料不停止回應]:同一層數對小資料太淺而對大資料太多,且單一層之項數沒有上限.

| 情形 | 行為 |
|---|---|
| 未給、`null`、`undefined` | 不設限,同上表 |
| `lazy` 不是 `true` | 沒有作用,不檢測也不警告 |
| 給正整數(含數字字串,與 `expanded` 同一判定) | 由上層往下層、同層由前往後逐一展開 |
| 給了而無效 | 不設限;`option.debug` 為 `true` 時警告 |
| 應展開之節點,已建立之節點數加上其子項數等於或少於上限 | 展開 |
| 同上而超過上限 | 不展開:照常顯示數量,圖示為收合,其下之值一次都不讀取;其後放得下之節點仍照常展開 |
| 頂層之子項數加 1 即超過上限 | 只建立頂層一列 |
| 點選 | 只建立該層,不受上限限制;所建立之列皆為收合,不論 `expanded` |
| 沒有子項,或列舉鍵時拋錯者 | 視為 0 個子項,恆放得下 |
| 循環參照、多處共用同一物件 | 每一處各計為節點;達指數量級者於上限處停止 |

## 破壞性變更紀錄

見 README〈Breaking changes〉.
