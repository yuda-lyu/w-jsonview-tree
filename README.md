# w-jsonview-tree
A wrapper for json-view.

![language](https://img.shields.io/badge/language-JavaScript-orange.svg) 
[![npm version](http://img.shields.io/npm/v/w-jsonview-tree.svg?style=flat)](https://npmjs.org/package/w-jsonview-tree) 
[![npm download](https://img.shields.io/npm/dt/w-jsonview-tree.svg)](https://npmjs.org/package/w-jsonview-tree) 
[![npm download](https://img.shields.io/npm/dm/w-jsonview-tree.svg)](https://npmjs.org/package/w-jsonview-tree) 
[![jsdelivr download](https://img.shields.io/jsdelivr/npm/hm/w-jsonview-tree.svg)](https://www.jsdelivr.com/package/npm/w-jsonview-tree)

## 定位
於網頁元素內以可展開收合之樹狀展示JSON資料

## 何時用 / 不適用
- 適用:網頁內以樹狀檢視深層 JSON,點選展開或收合
- 適用:開啟時即全部展開(`expanded: true`),或只展開前幾層(`expanded: 2`)
- 適用:資料很大,或可能含循環參照(`lazy: true`,展開時才建立其下之列)
- 適用:資料大小不定,小者全部展開而大者限制列數(`expanded: true, lazy: true, maxNodes: 200`)
- 不適用:以表格呈現請用 `w-jsonview-table`
- 不適用:Vue 2 畫面內之 JSON 檢視元件請用 `w-component-vue` 之 `WJsonView`,可勾選之樹狀清單用其 `WTree`

## API 一覽
<!-- wpt:api:start -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| WJsonviewTree | jsonObj, rootElem, [option], [option.expanded], [option.lazy], [option.maxNodes], [option.debug], [option.funLog] | 前端通過元素展示Json樹狀資料，因 [Fork: [json-view](https://github.com/pgrabovets/json-view)] 沒有加入預先展開數據功能，自己下載來修改 |

<!-- wpt:api:end -->

## Example
To view some examples for more understanding, visit examples:
> **small data:** [ex-small.html](https://yuda-lyu.github.io/w-jsonview-tree/examples/ex-small.html) [[source code](https://github.com/yuda-lyu/w-jsonview-tree/blob/master/docs/examples/ex-small.html)]

> **large data:** [ex-large.html](https://yuda-lyu.github.io/w-jsonview-tree/examples/ex-large.html) [[source code](https://github.com/yuda-lyu/w-jsonview-tree/blob/master/docs/examples/ex-large.html)]

> **levels and lazy:** [ex-lazy.html](https://yuda-lyu.github.io/w-jsonview-tree/examples/ex-lazy.html) [[source code](https://github.com/yuda-lyu/w-jsonview-tree/blob/master/docs/examples/ex-lazy.html)]

> **formatter:** [ex-formatter.html](https://yuda-lyu.github.io/w-jsonview-tree/examples/ex-formatter.html) [[source code](https://github.com/yuda-lyu/w-jsonview-tree/blob/master/docs/examples/ex-formatter.html)]

## Installation

### Using npm(ES6 module):
> **Note:** w-jsonview-tree is not dependent on any package.
```alias
npm i w-jsonview-tree
```
By import:
```alias
import jv from 'w-jsonview-tree'

let data={a1:123,b1:'xyz',c1:[1.2,3.4,'5.6',false],d1:{cid:'WK2WHS',name:'peter',unique:false}}
let ele=document.querySelector('#id')

jv(data, ele, {expanded:true})
```

### In a browser(UMD module):

Add script for w-jsonview-tree.
```alias
<script src="https://yuda-lyu.github.io/w-jsonview-tree/dist/w-jsonview-tree.umd.js"></script>
```

Directly use:
```alias
let jv=window['w-jsonview-tree']

let data={a1:123,b1:'xyz',c1:[1.2,3.4,'5.6',false],d1:{cid:'WK2WHS',name:'peter',unique:false}}
let ele=document.querySelector('#id')

jv(data, ele, {expanded:true})
```

## 用法
取自 `examples/ex-small.html`:
```alias
<script src="https://yuda-lyu.github.io/w-jsonview-tree/dist/w-jsonview-tree.umd.js"></script>
<div id="view"></div>
<script>
    let jv = window['w-jsonview-tree']
    let data = { a1: 123, b1: 'xyz', c1: [1.2, 3.4, '5.6', false], d1: { cid: 'WK2WHS', name: 'peter', unique: false } }
    jv(data, document.querySelector('#view'), { expanded: true })
</script>
```

### 選項

| 選項 | 型別 | 預設 | 說明 |
| --- | --- | --- | --- |
| `expanded` | 布林值或正整數 | `false` | `true` 為全部展開;正整數為預設展開之層數,`1` 只展開頂層;`false` 只顯示頂層一列 |
| `lazy` | 布林值 | `false` | `true` 為各層於首次展開時才建立其下之列,見〈延後建立〉 |
| `maxNodes` | 正整數 | `null` | 呼叫當下一次建立之節點數上限,每一列為一個節點,含頂層;`null` 為不設限.只於 `lazy` 為 `true` 時有作用,見〈延後建立〉 |
| `debug` | 布林值 | `false` | `true` 時,`expanded`、`lazy` 或 `maxNodes` 給了無效之值而改用預設者輸出警告,同一選項只警告一次;`lazy` 不是 `true` 時不檢測 `maxNodes` |
| `funLog` | 函數 | `null` | 接收警告訊息之函數,未給時以 `console.warn` 輸出 |

沒有另外提供全部展開或全部收合之函數:以 `expanded: true` 或 `expanded: false` 再呼叫一次,即以該狀態重新顯示.

### 延後建立
```alias
let jv = window['w-jsonview-tree']
let data = { a1: 123, b1: 'xyz', c1: [1.2, 3.4, '5.6', false], d1: { cid: 'WK2WHS', name: 'peter', unique: false } }
jv(data, document.querySelector('#view'), { expanded: 1, lazy: true })
```
- 只建立已展開之各層;其餘於該列首次展開時才讀取資料並建立.同一層之各列一次建立,不限項數.展開前修改資料者,顯示修改後之內容;建立後之修改不再反映.
- 循環參照不拋錯,於該處顯示 `[Circular]`.讀取時拋錯之值(例如 getter)顯示 `[Unreadable]`,其餘照常顯示.
- `expanded` 為 `true` 而未給 `maxNodes` 時,仍一次建立全部之列.多處共用同一物件之資料,列數可能遠多於物件數,請給 `maxNodes`,或改給層數.
- 巢狀之層數不受執行環境之呼叫堆疊限制.

資料大小不定者,以 `maxNodes` 限制呼叫當下建立之列數:
```alias
let jv = window['w-jsonview-tree']
let data = { a1: 123, b1: 'xyz', c1: [1.2, 3.4, '5.6', false], d1: { cid: 'WK2WHS', name: 'peter', unique: false } }
jv(data, document.querySelector('#view'), { expanded: true, lazy: true, maxNodes: 200 })
```
- 依 `expanded` 應展開之列,由上層往下層、同層由前往後逐一展開.展開後會使列數超過 `maxNodes` 者不展開:照常顯示子項之數量,點選時才建立,其下之值於點選前不讀取.其後放得下之列仍照常展開.
- 頂層之子項數加 1 即超過 `maxNodes` 時,只顯示頂層一列.
- 點選一列只建立其下一層,不受 `maxNodes` 限制.

### 顯示規則
- 物件與陣列可展開收合,列出子項之數量;其餘之值(含 `null`)以 `鍵 : 值` 顯示.
- 第一個參數亦可為單一值(字串、數字、布林值、`null`),以單列顯示該值.字串不解析:JSON 文字請先以 `JSON.parse` 轉換.
- 字串與函數(顯示其原始碼)之換行、tab 與連續空白照原樣顯示.選取複製亦同,惟瀏覽器不選取最末之一個換行.
- `-0` 顯示 `-0`,`BigInt` 帶 `n`(例如 `5n`),與瀏覽器主控台相同.
- 下列物件不以屬性列出:

| 物件 | 顯示 |
| --- | --- |
| `Date` | ISO 字串,例如 `2017-07-14T02:40:00.000Z`;無效者為 `Invalid Date` |
| `RegExp` | 原始寫法,例如 `/a/gi` |
| `Error` | `名稱: 訊息` |
| `Map` | `Map {筆數}`,展開後以序號為鍵,值為 `[鍵, 值]` |
| `Set` | `Set {筆數}`,展開後以序號為鍵 |

`RegExp` 與 `Error` 讀取時拋錯者顯示 `[Unreadable]`.

### 樣式類別
各列之值帶類別 `wjv-json-<型別>`,可用以指定顏色,型別為:`number`、`string`、`boolean`、`null`、`undefined`、`function`、`bigint`、`symbol`、`date`、`regexp`、`error`、`circular`(顯示 `[Circular]` 者)、`unreadable`(顯示 `[Unreadable]` 者).

### iframe 與 Shadow DOM
第二個參數可為 iframe 或 Shadow DOM 內之元素.本套件之樣式只載入於執行它之文件,因此須另於該 iframe 之文件或該 shadow root 內載入套件內之 `src/WJsonviewTree.css`.

沒有載入樣式時沒有圖示與顏色,一列之各欄不排在同一行,字串之換行與連續空白併為一個空白;展開與收合仍有作用,改為點選該列.

頁面之 CSP 不允許行內樣式時,由程式注入之樣式不生效,情形與沒有載入樣式相同;以外部樣式表(`<link rel="stylesheet">`)載入 `src/WJsonviewTree.css` 者不受影響.

### 錯誤
下列情形拋出錯誤,且元素之原有內容與類別不變:

| 情形 | 拋出之錯誤 |
| --- | --- |
| 第二個參數不是元素(例如 `querySelector` 找不到而得 `null`) | `Error`,訊息為 `invalid rootElem: must be an element` |
| 資料含循環參照,且 `lazy` 不是 `true` | `Error`,訊息為 `invalid jsonObj: must not contain circular references` |
| 讀取資料時拋錯(例如 getter、函數之 `toString`),且 `lazy` 不是 `true` | 原錯誤.`RegExp` 與 `Error` 之文字除外,見〈顯示規則〉 |
| 巢狀達數千層而超出執行環境之呼叫堆疊,且 `lazy` 不是 `true` | 執行環境之 `RangeError` |

## Breaking changes

### 晚於 1.0.61

| 情形 | 改前 | 改後 | 使用端該怎麼改 |
| --- | --- | --- | --- |
| `expanded` 為正整數或其數字字串 | 視為 `false`,只顯示頂層一列 | 為預設展開之層數 | 要只顯示頂層一列者給 `false` |
| 字串值、函數之原始碼含換行、tab 或連續空白 | 併為一個空白 | 照原樣顯示 | 要維持單行者,以 `.CompCssDJsonViewTree .wjv-json-string` 與 `.CompCssDJsonViewTree .wjv-json-function` 指定 `white-space: normal` |
| `-0` 與 `BigInt` | 顯示 `0`、`5` | 顯示 `-0`、`5n` | 不必改;以顯示之文字比對者更新期望值 |
| `Date`、`RegExp`、`Error` | 顯示為可展開之 `{n}`,只列出自訂之可列舉屬性 | 以單列顯示其內容,不可展開,見〈顯示規則〉 | 要看自訂屬性者,自行組成一般物件再傳入 |
| `Map`、`Set` | 顯示為可展開之 `{n}`,只列出自訂之可列舉屬性 | 顯示 `Map {n}`、`Set {n}`,展開後列出其內容 | 不必改;內容很多者給 `lazy: true`,要看自訂屬性者自行組成一般物件再傳入 |
| `Map` 或 `Set` 之內容含循環參照 | 正常顯示(不列出其內容) | 拋出 `Error`,訊息見〈錯誤〉 | 給 `lazy: true` |

### 晚於 1.0.60

| 情形 | 改前 | 改後 | 使用端該怎麼改 |
| --- | --- | --- | --- |
| 元素所在之文件或 Shadow DOM 沒有載入本套件之樣式 | 全部之列恆顯示,無法收合 | 與有樣式時相同,依 `expanded` 展開或收合(預設只顯示頂層一列),點選該列切換 | 要維持全部顯示者給 `expanded: true`;要有圖示與顏色者載入樣式,見〈iframe 與 Shadow DOM〉 |
| 收合而隱藏之列 | 只有類別 `wjv-json-hide` | 另有 `hidden` 屬性 | 不必改;以整段 HTML 比對者更新期望值 |
| 元素在 iframe 內 | 各列由執行本套件之文件建立 | 各列由元素所在之文件建立 | 不必改;以 `instanceof` 判別各列者改用該 iframe 之 `window` |
| 頁面啟用 Trusted Types(CSP 之 `require-trusted-types-for 'script'`) | 拋出 `TypeError`,無法顯示 | 正常顯示 | 不必改 |
| 頁面之 CSP 不允許行內樣式 | 各層沒有縮排 | 有縮排 | 不必改 |

### 晚於 1.0.59

| 情形 | 改前 | 改後 | 使用端該怎麼改 |
| --- | --- | --- | --- |
| 屬性或陣列元素為 `null` | 顯示為可展開而沒有內容之列,看不到 `null` | 顯示 `鍵 : null`,不可展開,值之類別為 `wjv-json-null` | 不必改;自訂樣式者可為 `wjv-json-null` 指定顏色 |
| 第一個參數為單一值 | 只顯示型別名稱(如 `number`)而沒有值;字串則每個字元各成一列 | 以單列顯示該值 | 不必改;原傳入 JSON 文字者先以 `JSON.parse` 轉換 |
| 資料含循環參照 | 拋出 `RangeError`,元素已被清空 | 拋出 `Error`,訊息見〈錯誤〉,元素不變 | 以 `RangeError` 判別者改為比對訊息 |
| 第二個參數不是元素 | 拋出 `TypeError` | 拋出 `Error`,訊息見〈錯誤〉 | 以 `TypeError` 判別者改為比對訊息 |
| 產生畫面途中拋錯(例如資料之 getter 拋錯) | 元素已被清空並加上本套件之類別 | 元素不變 | 原以拋錯後之空白畫面表示失敗者,自行清空元素 |
| 以 getter 提供之屬性 | 每個鍵讀取三次 | 每個鍵讀取一次 | 不必改 |

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-jsonview-tree/global.html).
