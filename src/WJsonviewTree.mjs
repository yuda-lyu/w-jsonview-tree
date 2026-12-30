import './WJsonviewTree.css'


let TEXT_CIRCULAR = '[Circular]'
let TEXT_UNREADABLE = '[Unreadable]'
let UNREADABLE = Symbol('unreadable') //讀取失敗之記號
let RE_NUMBER = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/ //數字字串


let getMapSize = Object.getOwnPropertyDescriptor(Map.prototype, 'size').get
let getSetSize = Object.getOwnPropertyDescriptor(Set.prototype, 'size').get
let getRegExpSource = Object.getOwnPropertyDescriptor(RegExp.prototype, 'source').get


//checkers, 確認是否為該標籤之內建物件: 標籤可由一般物件自訂(Symbol.toStringTag), 故以只有該內建物件才有之內部資料確認, 不是者拋錯或回傳false
let checkers = new Map([
    ['Date', (val) => typeof Date.prototype.getTime.call(val) === 'number'],
    ['RegExp', (val) => typeof getRegExpSource.call(val) === 'string'],
    ['Map', (val) => typeof getMapSize.call(val) === 'number'],
    ['Set', (val) => typeof getSetSize.call(val) === 'number'],
    ['Error', (val) => !(Symbol.toStringTag in val)], //Error之標籤非自訂時, 必為內建
])


let warned = new Set() //已警告過之選項


/**
 * Return the result of reading, or UNREADABLE when it throws (getters, proxies)
 * @param {Function} read
 * @param {*} args arguments of read
 * @return {*}
 */
function tryRead(read, ...args) {
    try {
        return read(...args)
    }
    catch (err) {
        return UNREADABLE
    }
}


/**
 * Return a positive integer given as a number or a numeric string, null for the others
 * @param {*} val
 * @return {Number|null}
 */
function toPositiveInt(val) {
    let isNum = typeof val === 'number' || (typeof val === 'string' && RE_NUMBER.test(val.trim()))
    let n = isNum ? Number(val) : 0
    return n > 0 && Number.isSafeInteger(n) ? n : null
}


/**
 * Return the number of levels to expand, null for an invalid value
 * @param {*} val value of option.expanded
 * @return {Number|null}
 */
function toLevels(val) {
    if (val === undefined || val === null || val === false) {
        return 0
    }
    if (val === true) {
        return Infinity
    }
    return toPositiveInt(val)
}


/**
 * Return the maximum number of nodes to create at once, null for an invalid value
 * @param {*} val value of option.maxNodes
 * @return {Number|null}
 */
function toMaxNodes(val) {
    return val === undefined || val === null ? Infinity : toPositiveInt(val)
}


/**
 * Show a warning once for each option, errors of the output are ignored
 * @param {String} key
 * @param {String} desc what the option must be
 * @param {Boolean|null} def default value of the option
 * @param {Function} [funLog]
 */
function warn(key, desc, def, funLog) {
    if (warned.has(key)) {
        return
    }
    warned.add(key)
    let msg = `[w-jsonview-tree WJsonviewTree] invalid opt.${key}: must be ${desc}, using default ${def}`
    try {
        if (typeof funLog === 'function') {
            funLog(msg)
        }
        else {
            console.warn(msg)
        }
    }
    catch (err) {
        //不因警告失敗而影響顯示
    }
}


/**
 * Read options, invalid options are replaced by their defaults
 * @param {Object} option
 * @return {Object} { levels, lazy, maxNodes }
 */
function readOption(option) {
    if (!option) {
        return { levels: 0, lazy: false, maxNodes: Infinity }
    }

    let levels = toLevels(option['expanded'])
    let lazy = option['lazy']
    let maxNodes = lazy === true ? toMaxNodes(option['maxNodes']) : Infinity //lazy非true時沒有作用, 故不檢測

    let invalids = []
    if (levels === null) {
        invalids.push(['expanded', 'a boolean or a positive integer', false])
    }
    if (lazy !== undefined && lazy !== null && typeof lazy !== 'boolean') {
        invalids.push(['lazy', 'a boolean', false])
    }
    if (maxNodes === null) {
        invalids.push(['maxNodes', 'a positive integer', null])
    }

    //debug與funLog只供警告, 於其他選項之後才讀取
    if (invalids.length > 0 && option['debug'] === true) {
        let funLog = option['funLog']
        invalids.forEach(([key, desc, def]) => {
            warn(key, desc, def, funLog)
        })
    }

    return {
        levels: levels === null ? 0 : levels,
        lazy: lazy === true,
        maxNodes: maxNodes === null ? Infinity : maxNodes,
    }
}


/**
 * 前端通過元素展示Json樹狀資料，因 [Fork: {@link https://github.com/pgrabovets/json-view json-view}] 沒有加入預先展開數據功能，自己下載來修改
 *
 * 物件、陣列、Map與Set以可展開收合之列顯示，其餘之值(含null、Date、RegExp、Error)以單列顯示其值
 *
 * @export
 * @param {Object} jsonObj 輸入Json物件，亦可為陣列或單一值(字串不解析，直接顯示)，option.lazy非true時不可含循環參照
 * @param {Element} rootElem 輸入初始化元素，成功時取代其原有內容，位於iframe或Shadow DOM內時須另於該處載入WJsonviewTree.css，否則沒有圖示與顏色
 * @param {Object} [option={}] 輸入設定物件，預設為空物件
 * @param {Boolean|Integer} [option.expanded=false] 輸入是否預先展開，true為全部展開，正整數為展開之層數(1為只展開頂層)，無效者視為false，預設為false
 * @param {Boolean} [option.lazy=false] 輸入是否延後建立，true為各層於首次展開時才讀取資料並建立其下之列，故展開前修改資料者顯示修改後之內容，且不因循環參照或讀取失敗而拋錯，改於該列顯示'[Circular]'或'[Unreadable]'；expanded為true而未給maxNodes時仍建立全部之列；無效者視為false，預設為false
 * @param {Integer} [option.maxNodes=null] 輸入呼叫當下一次建立之節點數上限，每一列為一個節點(含頂層)，由上層往下層逐一展開，展開後會超過上限之列改為收合，點選時才建立其下之列(點選不受此上限限制)；只於lazy為true時有作用；null為不設限，無效者視為null，預設為null
 * @param {Boolean} [option.debug=false] 輸入是否於選項無效而改用預設時警告，同一選項只警告一次，預設為false
 * @param {Function} [option.funLog=null] 輸入接收警告訊息之函數，未給時以console.warn輸出，預設為null
 * @throws {Error} rootElem非元素拋出Error('invalid rootElem: must be an element')，option.lazy非true而jsonObj含循環參照拋出Error('invalid jsonObj: must not contain circular references')，拋錯時皆不更動rootElem
 */
function WJsonviewTree(jsonObj, rootElem, option = {}) {


    //levels to expand, lazy and the maximum number of nodes to create at once
    let _levels = 0
    let _lazy = false
    let _maxNodes = Infinity


    //Init
    Init(jsonObj, rootElem, option)


    /**
     * Initialize
     */
    function Init(jsonObj, rootElem, option) {

        //check
        if (!isEle(rootElem)) {
            throw new Error('invalid rootElem: must be an element')
        }

        //get levels, lazy and maxNodes
        let r = readOption(option)
        _levels = r.levels
        _lazy = r.lazy
        _maxNodes = r.maxNodes

        //render, 先產生全部之列才更動rootElem, 使拋錯時保留原有內容
        let elems = render(createTree(jsonObj))

        //clear, 不用innerHTML: 啟用Trusted Types之頁面不接受以字串指派
        rootElem.textContent = ''

        //add class
        rootElem.classList.add('CompCssDJsonViewTree')

        //append
        elems.forEach((elem) => {
            rootElem.appendChild(elem)
        })

    }


    /**
     * Return whether the value is a DOM element
     * @param {*} ele
     * @return {Boolean}
     */
    function isEle(ele) {
        return Boolean(ele) && ele.nodeType === 1
    }


    /**
     * Create html element
     * @param {String} type html element
     * @param {Object} config
     */
    function createElement(type, config) {

        //由rootElem所在之文件(可能為iframe)建立, 並給定命名空間: 該文件非HTML(例如SVG)時createElement建立者不是HTML元素
        let htmlElement = rootElem.ownerDocument.createElementNS('http://www.w3.org/1999/xhtml', type)

        if (config === undefined) {
            return htmlElement
        }

        if (config.className) {
            htmlElement.className = config.className
        }

        if (config.content) {
            htmlElement.textContent = config.content
        }

        if (config.children) {
            config.children.forEach((el) => {
                if (el !== null) {
                    htmlElement.appendChild(el)
                }
            })
        }

        return htmlElement
    }


    /**
     * Create expanded element
     * @param {Object} node
     * @return {HTMLElement}
     */
    function createExpandedElement(node) {
        let iElem = createElement('i')

        if (node.expanded) {
            iElem.className = 'wicon w-caret-down'
        }
        else {
            iElem.className = 'wicon w-caret-right'
        }

        let caretElem = createElement('div', {
            className: 'wjv-caret-icon',
            children: [iElem],
        })

        let handleClick = node.toggle.bind(node)
        caretElem.addEventListener('click', handleClick)

        let indexElem = createElement('div', {
            className: 'wjv-json-index',
            content: node.key,
        })

        let name = { map: 'Map', set: 'Set' }[node.type]
        let typeElem = createElement('div', {
            className: 'wjv-json-type',
            content: name || node.type,
        })

        let keyElem = createElement('div', {
            className: 'wjv-json-key',
            content: node.key,
        })

        let sizeElem = createElement('div', {
            className: 'wjv-json-size'
        })
        node.sizeElem = sizeElem

        let lineChildren
        if (node.key === null) {
            lineChildren = [caretElem, typeElem, sizeElem]
        }
        else {
            lineChildren = [
                caretElem,
                node.parent.type === 'object' ? keyElem : indexElem, //物件以外之鍵為序號
                name ? typeElem : null,
                sizeElem,
            ]
        }

        let lineElem = createElement('div', {
            className: 'wjv-line',
            children: lineChildren
        })

        //未載入樣式時圖示高度為0而點不到, 改由點選該列切換; 圖示有高度或被頁面隱藏(沒有方框)者仍只由圖示切換
        lineElem.addEventListener('click', (e) => {
            let rects = caretElem.getClientRects()
            if (!caretElem.contains(e.target) && rects.length > 0 && rects[0].height === 0) {
                handleClick()
            }
        })

        if (node.depth > 0) {
            lineElem.style.marginLeft = node.depth * 24 + 'px' //不以style屬性設定: 頁面之CSP不允許行內樣式時不生效
        }

        return lineElem
    }


    /**
     * Create not expanded element
     * @param {Object} node
     * @param {String} text shown value
     * @return {HTMLElement}
     */
    function createNotExpandedElement(node, text) {
        let caretElem = createElement('div', {
            className: 'wjv-empty-icon',
        })
        let keyElem = createElement('div', {
            className: 'wjv-json-key',
            content: node.key
        })
        let separatorElement = createElement('div', {
            className: 'wjv-json-separator',
            content: ':'
        })
        let valueType = ' wjv-json-' + node.type
        let valueElement = createElement('div', {
            className: 'wjv-json-value' + valueType,
            content: text
        })
        let lineElem = createElement('div', {
            className: 'wjv-line',
            children: node.key === null ? [caretElem, valueElement] : [caretElem, keyElem, separatorElement, valueElement]
        })
        if (node.depth > 0) {
            lineElem.style.marginLeft = node.depth * 24 + 'px' //不以style屬性設定: 頁面之CSP不允許行內樣式時不生效
        }
        return lineElem
    }


    /**
     * Create tree node
     * @param {String|null} key null for the root
     * @param {Object|null} parent null for the root
     * @return {Object}
     */
    function createNode(key, parent) {
        let depth = parent === null ? 0 : parent.depth + 1
        return {
            key,
            parent,
            source: null, //可展開者之來源物件
            expanded: depth < _levels,
            type: null,
            size: 0, //所顯示之子項數量, 無法列舉者為0
            children: null, //可展開者為null時, 其子節點尚未建立
            elem: null,
            sizeElem: null,
            depth,

            setCaretIconRight() {
                let icon = this.elem.querySelector('.wicon')
                icon.classList.replace('w-caret-down', 'w-caret-right')
            },

            setCaretIconDown() {
                let icon = this.elem.querySelector('.wicon')
                icon.classList.replace('w-caret-right', 'w-caret-down')
            },

            //類別供樣式檔隱藏, hidden屬性供未載入樣式時隱藏
            hideChildren() {
                if (this.children !== null) {
                    traverseTree(this.children, (item) => {
                        item.elem.classList.add('wjv-json-hide')
                        item.elem.hidden = true
                    }, true)
                }
            },

            showChildren() {
                if (this.children !== null) {
                    traverseTree(this.children, (item) => {
                        item.elem.classList.remove('wjv-json-hide')
                        item.elem.hidden = false
                    }, true)
                }
            },

            toggle: function() {
                if (this.expanded) {
                    this.expanded = false
                    this.hideChildren()
                    this.setCaretIconRight()
                }
                else {
                    this.expanded = true
                    if (this.children === null) {
                        buildLazyChildren(this)
                        insertChildren(this)
                    }
                    this.showChildren()
                    this.setCaretIconDown()
                }
            }
        }
    }


    /**
     * Return variable type
     * @param {*} val
     */
    function getType(val) {
        let type = typeof val
        if (Array.isArray(val)) {
            type = 'array'
        }
        else if (val === null) {
            type = 'null'
        }
        else if (type === 'object') {
            type = getObjectType(val)
        }
        return type
    }


    /**
     * Return type of an object by its internal tag, which also works for objects of another realm
     * @param {Object} val
     * @return {String} 'date', 'regexp', 'map', 'set', 'error' or 'object'
     */
    function getObjectType(val) {
        try {
            let tag = Object.prototype.toString.call(val).slice(8, -1)
            if (checkers.has(tag) && checkers.get(tag)(val)) {
                return tag.toLowerCase()
            }
        }
        catch (err) {
            //不是該內建物件, 或無法讀取其標籤, 視為一般物件
        }
        return 'object'
    }


    /**
     * Return whether the type has children
     * @param {String} type
     * @return {Boolean}
     */
    function isBranch(type) {
        return ['object', 'array', 'map', 'set'].includes(type)
    }


    /**
     * Return whether the children are listed by order instead of by enumerable keys
     * @param {String} type
     * @return {Boolean}
     */
    function isList(type) {
        return type === 'map' || type === 'set'
    }


    /**
     * Return text of a value that has no children
     * @param {String} type
     * @param {*} val
     * @return {String}
     */
    function getText(type, val) {
        if (type === 'bigint') {
            return `${val}n`
        }
        if (type === 'date') {
            return Number.isNaN(Date.prototype.getTime.call(val)) ? 'Invalid Date' : Date.prototype.toISOString.call(val)
        }
        if (type === 'regexp') {
            return tryRead(() => RegExp.prototype.toString.call(val))
        }
        if (type === 'error') {
            return tryRead(() => Error.prototype.toString.call(val))
        }
        return Object.is(val, -0) ? '-0' : String(val)
    }


    /**
     * Return the object whose keys and values are listed as children, an array of the content for Map and Set
     * @param {String} type
     * @param {Object} source
     * @return {Object}
     */
    function getItems(type, source) {
        let items = []
        if (type === 'map') {
            Map.prototype.forEach.call(source, (value, key) => {
                items.push(Object.setPrototypeOf([key, value], null)) //不繼承Array.prototype: 頁面可能於其加入可列舉屬性, 不屬於內容
            })
            return items
        }
        if (type === 'set') {
            Set.prototype.forEach.call(source, (value) => {
                items.push(value)
            })
            return items
        }
        return source
    }


    /**
     * Return keys of the listed items: orders for Map and Set, names including inherited ones for the others
     * @param {String} type
     * @param {Object} items
     * @return {Array}
     */
    function getKeys(type, items) {
        if (isList(type)) {
            return items.map((v, i) => String(i))
        }
        let keys = []
        for (let key in items) {
            keys.push(key)
        }
        return keys
    }


    /**
     * Return the value of a key
     * @param {Object} items
     * @param {String} key
     * @return {*}
     */
    function getItem(items, key) {
        return items[key]
    }


    /**
     * Return the number of children without reading their values
     * @param {String} type
     * @param {Object} source
     * @return {Number}
     */
    function countChildren(type, source) {
        if (type === 'map') {
            return getMapSize.call(source)
        }
        if (type === 'set') {
            return getSetSize.call(source)
        }
        return getKeys(type, source).length
    }


    /**
     * Set and show the number of children
     * @param {Object} node
     * @param {Number|Symbol} size
     */
    function setSize(node, size) {
        node.size = size === UNREADABLE ? 0 : size
        if (size === UNREADABLE) {
            node.sizeElem.innerText = TEXT_UNREADABLE
        }
        else if (node.type === 'array') {
            node.sizeElem.innerText = '[' + size + ']'
        }
        else {
            node.sizeElem.innerText = '{' + size + '}'
        }
    }


    /**
     * Return whether an object is contained by itself
     * @param {Object} node node of the object
     * @param {Object} source
     * @return {Boolean}
     */
    function hasAncestor(node, source) {
        let p = node.parent
        while (p !== null && p.source !== source) {
            p = p.parent
        }
        return p !== null
    }


    /**
     * Set a node which has no children
     * @param {Object} node
     * @param {String|Symbol} type
     * @param {String|Symbol} text shown value
     */
    function setText(node, type, text) {
        let failed = type === UNREADABLE || text === UNREADABLE
        node.type = failed ? 'unreadable' : type
        node.elem = createNotExpandedElement(node, failed ? TEXT_UNREADABLE : text)
    }


    /**
     * Set value of a node and create all nodes below it
     * @param {Object} node
     * @param {*} val
     * @return {Object} the node
     */
    function setNodeValue(node, val) {
        let type = getType(val)
        if (isBranch(type)) {
            node.type = type
            traverseObject(val, node)
        }
        else {
            setText(node, type, getText(type, val))
        }
        return node
    }


    /**
     * Recursively traverse json object
     * @param {Object} obj parsed json object
     * @param {Object} parent of object tree
     */
    function traverseObject(obj, parent) {
        if (hasAncestor(parent, obj)) {
            throw new Error('invalid jsonObj: must not contain circular references')
        }
        parent.source = obj
        parent.children = []
        let items = getItems(parent.type, obj)
        if (isList(parent.type)) {
            for (let i = 0; i < items.length; i++) {
                parent.children.push(setNodeValue(createNode(String(i), parent), items[i]))
            }
        }
        else {
            for (let key in items) {
                parent.children.push(setNodeValue(createNode(key, parent), items[key]))
            }
        }
        parent.source = null //其下已全部建立, 不再需要來源物件
        parent.elem = createExpandedElement(parent)
        setSize(parent, parent.children.length)
    }


    /**
     * Set value of a node without creating nodes below it, errors of reading are shown instead of thrown
     * @param {Object} node
     * @param {*} val value or UNREADABLE
     */
    function setLazyNodeValue(node, val) {
        let type = val === UNREADABLE ? UNREADABLE : tryRead(getType, val)
        if (!isBranch(type)) {
            setText(node, type, tryRead(getText, type, val))
        }
        else if (hasAncestor(node, val)) {
            setText(node, 'circular', TEXT_CIRCULAR)
        }
        else {
            node.type = type
            node.source = val
            node.elem = createExpandedElement(node)
            setSize(node, tryRead(countChildren, type, val))
        }
    }


    /**
     * Create children of a node, only one level
     * @param {Object} node
     */
    function buildLazyChildren(node) {
        let items = getItems(node.type, node.source)
        let keys = tryRead(getKeys, node.type, items)
        let failed = keys === UNREADABLE
        setSize(node, failed ? UNREADABLE : keys.length)
        node.children = (failed ? [] : keys).map((key) => {
            let child = createNode(key, node)
            setLazyNodeValue(child, tryRead(getItem, items, key))
            return child
        })
    }


    /**
     * Create nodes of expanded levels from top to bottom, a node whose children do not fit in the maximum number of nodes is collapsed instead,
     * not recursive: running out of the call stack must not be taken as an error of reading
     * @param {Object} tree
     */
    function buildLazyLevels(tree) {
        let nodes = [tree] //全部已建立之節點
        for (let i = 0; i < nodes.length; i++) {
            let node = nodes[i]
            if (!node.expanded || !isBranch(node.type)) {
                continue
            }
            if (nodes.length + node.size > _maxNodes) {
                node.expanded = false
                node.setCaretIconRight()
                continue
            }
            buildLazyChildren(node)
            node.children.forEach((item) => {
                nodes.push(item)
            })
        }
    }


    /**
     * Insert elements of children, which are created after the tree has been rendered, below the element of a node
     * @param {Object} node
     */
    function insertChildren(node) {
        let box = rootElem.ownerDocument.createDocumentFragment()
        node.children.forEach((item) => {
            box.appendChild(item.elem)
        })
        node.elem.after(box)
    }


    /**
     * Create root of a tree
     * @param {*} obj Json object
     * @return {Object}
     */
    function createTree(obj) {
        let tree = createNode(null, null)
        if (_lazy) {
            setLazyNodeValue(tree, obj)
            buildLazyLevels(tree)
            _levels = 0 //其後由點選建立, 一次只建立一層, 其各列皆為收合
        }
        else {
            setNodeValue(tree, obj)
        }
        return tree
    }


    /**
     * Call a function for each of the nodes and the nodes below them in the shown order, not recursive: levels are not limited by the call stack
     * @param {Array} nodes
     * @param {Callback} callback
     * @param {Boolean} onlyExpanded whether to skip the nodes below a collapsed node
     */
    function traverseTree(nodes, callback, onlyExpanded) {
        let rest = [] //待走訪者, 末項為下一個
        let add = (items) => {
            for (let i = items.length - 1; i >= 0; i--) {
                rest.push(items[i])
            }
        }
        add(nodes)
        while (rest.length > 0) {
            let node = rest.pop()
            callback(node)
            if (node.children !== null && (node.expanded || !onlyExpanded)) {
                add(node.children)
            }
        }
    }


    /**
     * Render Tree object
     * @param {Object} tree
     * @return {Array} elements of all lines
     */
    function render(tree) {
        let elems = []
        traverseTree([tree], (node) => {
            if (!node.expanded) {
                node.hideChildren()
            }
            elems.push(node.elem)
        }, false)
        return elems
    }


}


export default WJsonviewTree
