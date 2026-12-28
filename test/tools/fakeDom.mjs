//fakeDom, 供單元測試使用之最小假DOM, 只提供本套件用到之介面: createElement、className、classList、textContent、innerText、innerHTML、
//  appendChild、setAttribute、getAttribute、addEventListener、click、querySelector(只支援單一類別)、nodeType
//比真實瀏覽器少者: 樣式與排版(隱藏與否只看類別)、HTML解析(innerHTML只收空字串)、事件冒泡


class El {

    constructor(tag) {
        this.nodeType = 1
        this.tagName = String(tag).toUpperCase()
        this.className = ''
        this.children = []
        this.parentNode = null
        this.attrs = {}
        this.listeners = {}
        this.text = ''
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

    setAttribute(k, v) {
        this.attrs[k] = String(v)
    }

    getAttribute(k) {
        return Object.hasOwn(this.attrs, k) ? this.attrs[k] : null
    }

    addEventListener(name, fun) {
        this.listeners[name] = [...(this.listeners[name] || []), fun]
    }

    click() {
        (this.listeners.click || []).forEach((fun) => fun({ type: 'click', target: this }))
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


function createElement(tag) {
    return new El(tag)
}


export {
    createElement
}
