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

jv(data, element, {expanded:true})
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

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-jsonview-tree/global.html).
