import './WJsonviewTree.css'


/**
 * 前端通過元素展示Json樹狀資料，因 [Fork: {@link https://github.com/pgrabovets/json-view json-view}] 沒有加入預先展開數據功能，自己下載來修改
 *
 * 物件與陣列以可展開收合之列顯示，其餘之值(含null)以單列顯示其值
 *
 * @export
 * @param {Object} jsonObj 輸入Json物件，亦可為陣列或單一值(字串不解析，直接顯示)，不可含循環參照
 * @param {Element} rootElem 輸入初始化元素，成功時取代其原有內容，位於iframe或Shadow DOM內時須另於該處載入WJsonviewTree.css，否則沒有圖示與顏色
 * @param {Object} [option={}] 輸入設定物件，預設為空物件
 * @param {Boolean} [option.expanded=false] 輸入是否預先展開，非true者視為false，預設為false
 * @throws {Error} rootElem非元素拋出Error('invalid rootElem: must be an element')，jsonObj含循環參照拋出Error('invalid jsonObj: must not contain circular references')，拋錯時皆不更動rootElem
 */
function WJsonviewTree(jsonObj, rootElem, option = {}) {


    //default expanded
    let _expanded = false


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

        //get expanded
        if (option) {
            _expanded = option['expanded'] === true
        }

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

        let typeElem = createElement('div', {
            className: 'wjv-json-type',
            content: node.type,
        })

        let keyElem = createElement('div', {
            className: 'wjv-json-key',
            content: node.key,
        })

        let sizeElem = createElement('div', {
            className: 'wjv-json-size'
        })

        if (node.type === 'array') {
            sizeElem.innerText = '[' + node.children.length + ']'
        }
        else if (node.type === 'object') {
            sizeElem.innerText = '{' + node.children.length + '}'
        }

        let lineChildren
        if (node.key === null) {
            lineChildren = [caretElem, typeElem, sizeElem]
        }
        else if (node.parent.type === 'array') {
            lineChildren = [caretElem, indexElem, sizeElem]
        }
        else {
            lineChildren = [caretElem, keyElem, sizeElem]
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
     * @return {HTMLElement}
     */
    function createNotExpandedElement(node) {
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
        let valueContent = String(node.value)
        let valueElement = createElement('div', {
            className: 'wjv-json-value' + valueType,
            content: valueContent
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
     * @return {Object}
     */
    function createNode() {
        return {
            key: null,
            parent: null,
            value: null,
            expanded: _expanded,
            type: null,
            children: null,
            elem: null,
            depth: 0,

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
                    this.children.forEach((item) => {
                        item.elem.classList.add('wjv-json-hide')
                        item.elem.hidden = true
                        if (item.expanded) {
                            item.hideChildren()
                        }
                    })
                }
            },

            showChildren() {
                if (this.children !== null) {
                    this.children.forEach((item) => {
                        item.elem.classList.remove('wjv-json-hide')
                        item.elem.hidden = false
                        if (item.expanded) {
                            item.showChildren()
                        }
                    })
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
        return type
    }


    /**
     * Set value of a node, only object and array have children
     * @param {Object} node
     * @param {*} val
     * @param {Set} ancestors objects and arrays which contain val
     */
    function setNodeValue(node, val, ancestors) {
        node.type = getType(val)
        if (node.type === 'object' || node.type === 'array') {
            node.children = []
            traverseObject(val, node, ancestors)
            node.elem = createExpandedElement(node)
        }
        else {
            node.value = val
            node.elem = createNotExpandedElement(node)
        }
    }


    /**
     * Recursively traverse json object
     * @param {Object} obj parsed json object
     * @param {Object} parent of object tree
     * @param {Set} ancestors objects and arrays which contain obj
     */
    function traverseObject(obj, parent, ancestors) {
        if (ancestors.has(obj)) {
            throw new Error('invalid jsonObj: must not contain circular references')
        }
        ancestors.add(obj)
        for (let key in obj) {
            let child = createNode()
            child.parent = parent
            child.key = key
            child.depth = parent.depth + 1
            parent.children.push(child)
            setNodeValue(child, obj[key], ancestors)
        }
        ancestors.delete(obj)
    }


    /**
     * Create root of a tree
     * @param {*} obj Json object
     * @return {Object}
     */
    function createTree(obj) {
        let tree = createNode()
        setNodeValue(tree, obj, new Set())
        return tree
    }


    /**
     * Recursively traverse Tree object
     * @param {Object} node
     * @param {Callback} callback
     */
    function traverseTree(node, callback) {
        callback(node)
        if (node.children !== null) {
            node.children.forEach((item) => {
                traverseTree(item, callback)
            })
        }
    }


    /**
     * Render Tree object
     * @param {Object} tree
     * @return {Array} elements of all lines
     */
    function render(tree) {
        let elems = []
        traverseTree(tree, (node) => {
            if (!node.expanded) {
                node.hideChildren()
            }
            elems.push(node.elem)
        })
        return elems
    }


}


export default WJsonviewTree
