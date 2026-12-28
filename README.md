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
- 適用:開啟時即全部展開(`expanded: true`)
- 不適用:以表格呈現請用 `w-jsonview-table`
- 不適用:Vue 2 畫面內之 JSON 檢視元件請用 `w-component-vue` 之 `WJsonView`,可勾選之樹狀清單用其 `WTree`

## API 一覽
<!-- wpt:api:start -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| WJsonviewTree | jsonObj, rootElem, [option], [option.expanded] | 前端通過元素展示Json樹狀資料，因 [Fork: [json-view](https://github.com/pgrabovets/json-view)] 沒有加入預先展開數據功能，自己下載來修改 |

<!-- wpt:api:end -->

## Example
To view some examples for more understanding, visit examples:
> **small data:** [ex-small.html](https://yuda-lyu.github.io/w-jsonview-tree/examples/ex-small.html) [[source code](https://github.com/yuda-lyu/w-jsonview-tree/blob/master/docs/examples/ex-small.html)]

> **large data:** [ex-large.html](https://yuda-lyu.github.io/w-jsonview-tree/examples/ex-large.html) [[source code](https://github.com/yuda-lyu/w-jsonview-tree/blob/master/docs/examples/ex-large.html)]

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

### 顯示規則
- 物件與陣列可展開收合,列出子項之數量;其餘之值(含 `null`)以 `鍵 : 值` 顯示.
- 第一個參數亦可為單一值(字串、數字、布林值、`null`),以單列顯示該值.字串不解析:JSON 文字請先以 `JSON.parse` 轉換.
- `Date`、`Map`、`Set`、`RegExp`、`Error` 不是 JSON 資料,顯示為沒有內容之 `{0}`,請先轉成字串、陣列或一般物件再傳入.

### iframe 與 Shadow DOM
第二個參數可為 iframe 或 Shadow DOM 內之元素.本套件之樣式只載入於執行它之文件,因此須另於該 iframe 之文件或該 shadow root 內載入套件內之 `src/WJsonviewTree.css`.

沒有載入樣式時沒有圖示與顏色,一列之各欄亦不排在同一行;展開與收合仍有作用,改為點選該列.頁面之 CSP 不允許行內樣式時相同.

### 錯誤
下列情形拋出 `Error`,且元素之原有內容與類別不變:

| 情形 | 訊息 |
| --- | --- |
| 第二個參數不是元素(例如 `querySelector` 找不到而得 `null`) | `invalid rootElem: must be an element` |
| 資料含循環參照 | `invalid jsonObj: must not contain circular references` |

巢狀達數千層而超出執行環境之呼叫堆疊時,拋出執行環境之 `RangeError`,元素同樣不變.

## Breaking changes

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
