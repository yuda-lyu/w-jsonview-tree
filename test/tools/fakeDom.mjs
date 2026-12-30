//fakeDom, 供單元測試使用之最小假DOM, 只提供本套件用到之介面: createElement、createElementNS、ownerDocument、className、classList、hidden、
//  createDocumentFragment、after(只收DocumentFragment)、
//  textContent、innerText、innerHTML、style(只有marginLeft)、appendChild、contains、setAttribute、getAttribute、addEventListener、click(含冒泡)、
//  querySelector(只支援單一類別)、getClientRects(只有高度)、nodeType、namespaceURI
//比真實瀏覽器少者: 樣式與排版(只以createDocument之opt.styled表示有無載入樣式)、HTML解析(innerHTML只收空字串)


let NS_HTML = 'http://www.w3.org/1999/xhtml'


class El {

    constructor(tag, doc, namespaceURI) {
        this.nodeType = 1
        this.doc = doc
        this.namespaceURI = namespaceURI
        this.tagName = String(tag).toUpperCase()
        this.className = ''
        this.children = []
        this.parentNode = null
        this.attrs = {}
        this.listeners = {}
        this.text = ''
    }

    //放入其他文件之元素內時, 所屬文件隨之改變
    get ownerDocument() {
        return this.parentNode ? this.parentNode.ownerDocument : this.doc
    }

    get hidden() {
        return Object.hasOwn(this.attrs, 'hidden')
    }

    set hidden(v) {
        if (v) {
            this.attrs.hidden = ''
        }
        else {
            delete this.attrs.hidden
        }
    }

    get classList() {
        let read = () => this.className.split(/\s+/).filter(Boolean)
        let write = (cs) => {
            this.className = cs.join(' ')
        }
        return {
            add: (c) => {
                if (!read().includes(c)) {
                    write([...read(), c])
                }
            },
            remove: (c) => {
                write(read().filter((v) => v !== c))
            },
            replace: (from, to) => {
                write(read().map((v) => v === from ? to : v))
            },
            contains: (c) => read().includes(c),
        }
    }

    get textContent() {
        return this.text + this.children.map((v) => v.textContent).join('')
    }

    set textContent(v) {
        this.removeChildren()
        this.text = String(v)
    }

    get innerText() {
        return this.textContent
    }

    set innerText(v) {
        this.textContent = v
    }

    get innerHTML() {
        throw new Error('fakeDom: innerHTML can not be read')
    }

    set innerHTML(v) {
        if (this.ownerDocument.trustedTypes) {
            throw new TypeError(`This document requires 'TrustedHTML' assignment.`)
        }
        if (v !== '') {
            throw new Error('fakeDom: innerHTML supports an empty string only')
        }
        this.textContent = ''
    }

    removeChildren() {
        this.children.forEach((v) => {
            v.parentNode = null
        })
        this.children = []
    }

    appendChild(el) {
        el.parentNode = this
        this.children.push(el)
        return el
    }

    //after, 只收DocumentFragment: 其內之元素依序移至本元素之後, 本元素沒有上層時同瀏覽器不做任何事
    after(box) {
        if (box.nodeType !== 11) {
            throw new Error('fakeDom: after supports a document fragment only')
        }
        let p = this.parentNode
        if (p === null) {
            return
        }
        box.children.forEach((el) => {
            el.parentNode = p
        })
        p.children = p.children.toSpliced(p.children.indexOf(this) + 1, 0, ...box.children)
        box.children = []
    }

    //頁面之CSP不允許行內樣式時, 以屬性設定之style不生效
    setAttribute(k, v) {
        this.attrs[k] = String(v)
        if (k === 'style' && !this.ownerDocument.inlineStyle) {
            this.attrs[k] = ''
        }
    }

    //style, 只有marginLeft; 指派後之style屬性文字同瀏覽器, 不受CSP管制
    get style() {
        let el = this
        return {
            get marginLeft() {
                throw new Error('fakeDom: style can not be read')
            },
            set marginLeft(v) {
                el.attrs.style = `margin-left: ${v};`
            },
        }
    }

    getAttribute(k) {
        return Object.hasOwn(this.attrs, k) ? this.attrs[k] : null
    }

    addEventListener(name, fun) {
        this.listeners[name] = [...(this.listeners[name] || []), fun]
    }

    click() {
        let e = { type: 'click', target: this }
        for (let el = this; el; el = el.parentNode) {
            (el.listeners.click || []).forEach((fun) => fun(e))
        }
    }

    contains(el) {
        while (el && el !== this) {
            el = el.parentNode
        }
        return Boolean(el)
    }

    //未載入樣式時, 沒有文字之元素高度為0
    getClientRects() {
        return [{ height: this.ownerDocument.styled || this.textContent !== '' ? 20 : 0 }]
    }

    querySelector(sel) {
        for (let el of this.children) {
            let r = el.classList.contains(sel.slice(1)) ? el : el.querySelector(sel)
            if (r) {
                return r
            }
        }
        return null
    }

}


//createDocument, 產生一份假文件, 其created為由該文件建立之元素, fragments為由該文件建立之DocumentFragment
//  opt.styled: 是否已載入本套件之樣式, 預設true
//  opt.trustedTypes: 是否啟用Trusted Types, 預設false, 啟用時指派innerHTML即拋錯
//  opt.inlineStyle: 頁面之CSP是否允許行內樣式, 預設true, 不允許時以屬性設定之style不生效
//  opt.html: 是否為HTML文件, 預設true, 非HTML文件(例如SVG)之createElement所建立者不是HTML元素
function createDocument({ styled = true, trustedTypes = false, inlineStyle = true, html = true } = {}) {
    let doc = {
        styled,
        trustedTypes,
        inlineStyle,
        created: [],
        fragments: [],
        createElementNS(namespaceURI, tag) {
            let el = new El(tag, doc, namespaceURI)
            doc.created.push(el)
            return el
        },
        createElement(tag) {
            return doc.createElementNS(html ? NS_HTML : null, tag)
        },
        createDocumentFragment() {
            let box = new El('#document-fragment', doc, null)
            box.nodeType = 11
            doc.fragments.push(box)
            return box
        },
    }
    return doc
}


export {
    NS_HTML,
    createDocument
}
