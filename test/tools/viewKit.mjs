//viewKit, 於Node.js載入本套件之原始碼並讀出畫面各列
//  原始碼首行匯入css, Node.js不認得此副檔名, 故以載入掛鉤換成空模組; document換成假DOM
import { registerHooks } from 'module'
import { NS_HTML, createDocument } from './fakeDom.mjs'


registerHooks({
    load(url, context, nextLoad) {
        if (url.endsWith('.css')) {
            return { format: 'module', source: '', shortCircuit: true }
        }
        return nextLoad(url, context)
    },
})


//執行本套件之文件
globalThis.document = createDocument()


//匯入須在掛鉤與document就緒之後
let { default: WJsonviewTree } = await import('../../src/WJsonviewTree.mjs')


//createElement, 於執行本套件之文件建立元素
let createElement = (tag) => document.createElement(tag)


//rowText, 一列之文字, 各欄以'|'分隔: 可展開者以'>'(收合)或'v'(展開)起首, 不可展開者以'-'起首
let rowText = (line) => {
    let icon = line.querySelector('.wicon')
    let mark = '-'
    if (icon) {
        mark = icon.classList.contains('w-caret-down') ? 'v' : '>'
    }
    return [mark, ...line.children.slice(1).map((v) => v.textContent)].join('|')
}


//rows, 全部之列(含隱藏者), 依縮排層數於前方加空白
let rows = (root) => {
    return root.children.map((line) => {
        let m = /^margin-left: (\d+)px;$/.exec(line.getAttribute('style') || 'margin-left: 0px;')
        return '  '.repeat(Number(m[1]) / 24) + rowText(line)
    })
}


//isHidden, 有載入樣式時由類別隱藏(樣式給.wjv-line之display優先於hidden屬性), 未載入時只有hidden屬性有作用
let isHidden = (line) => {
    return line.ownerDocument.styled ? line.classList.contains('wjv-json-hide') : line.hidden
}


//visibleRows, 只取未隱藏之列
let visibleRows = (root) => {
    let all = rows(root)
    return all.filter((v, i) => !isHidden(root.children[i]))
}


//clickRow, 點第i列之展開圖示
let clickRow = (root, i) => {
    root.children[i].querySelector('.wjv-caret-icon').click()
}


//clickText, 點第i列之文字(最後一欄)
let clickText = (root, i) => {
    root.children[i].children.at(-1).click()
}


//view, 以全部展開畫出資料並回傳各列
let view = (data) => {
    let root = createElement('div')
    WJsonviewTree(data, root, { expanded: true })
    return rows(root)
}


//loadFresh, 另載入一份本套件: 選項之警告每份只輸出一次, 測試警告者各用一份
let nFresh = 0
let loadFresh = async () => {
    nFresh += 1
    return (await import(`../../src/WJsonviewTree.mjs?fresh=${nFresh}`)).default
}


export {
    WJsonviewTree,
    loadFresh,
    NS_HTML,
    createDocument,
    createElement,
    rows,
    visibleRows,
    clickRow,
    clickText,
    view
}
