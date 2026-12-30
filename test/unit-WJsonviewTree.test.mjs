import assert from 'assert/strict'
import fs from 'fs'
import vm from 'vm'
import { WJsonviewTree, loadFresh, NS_HTML, createDocument, createElement, rows, visibleRows, clickRow, clickText, view } from './tools/viewKit.mjs'


//rows之格式見tools/viewKit.mjs: 'v'展開、'>'收合、'-'不可展開, 縮排為層數


//有原內容之元素
let genUsedRoot = () => {
    let root = createElement('div')
    root.className = 'mine'
    root.appendChild(createElement('p'))
    return root
}


//斷言元素維持genUsedRoot之原樣
let assertUntouched = (root) => {
    assert.equal(root.children.length, 1)
    assert.equal(root.children[0].tagName, 'P')
    assert.equal(root.className, 'mine')
}


//斷言元素內有n列, 且各列與其內之元素皆由該元素所在之文件建立, 皆為HTML元素
let assertCreated = (root, n) => {
    let created = root.ownerDocument.created
    let els = (el) => [el, ...el.children.flatMap(els)]
    let inRoot = root.children.flatMap(els)
    assert.equal(root.children.length, n)
    assert.ok(created.length > 1)
    assert.ok(inRoot.length > n)
    assert.ok(inRoot.every((el) => created.includes(el)))
    created.forEach((el) => {
        assert.equal(el.namespaceURI, NS_HTML)
    })
}


//valueClasses, 顯示一個陣列, 回傳各元素之值之類別
let valueClasses = (data) => {
    let root = createElement('div')
    WJsonviewTree(data, root)
    return root.children.slice(1).map((line) => line.querySelector('.wjv-json-value').className)
}


//造k層之巢狀物件
let genDeep = (k) => {
    let v = 1
    for (let i = 0; i < k; i++) {
        v = { a: v }
    }
    return v
}


describe('WJsonviewTree', function() {

    describe('各種值之列(R1)', function() {

        it('should show objects and arrays with their sizes, and other values as key : value', function() {
            let data = { a1: 123, b1: 'xyz', c1: [1.2, '5.6', false], d1: { name: 'peter', sub: {} }, e1: [] }
            assert.deepEqual(view(data), [
                'v|object|{5}',
                '  -|a1|:|123',
                '  -|b1|:|xyz',
                '  v|c1|[3]',
                '    -|0|:|1.2',
                '    -|1|:|5.6',
                '    -|2|:|false',
                '  v|d1|{2}',
                '    -|name|:|peter',
                '    v|sub|{0}',
                '  v|e1|[0]',
            ])
        })

        it('should show null in an object and in an array as a value that can not be expanded', function() {
            assert.deepEqual(view({ a: null, b: [null], c: {} }), [
                'v|object|{3}',
                '  -|a|:|null',
                '  v|b|[1]',
                '    -|0|:|null',
                '  v|c|{0}',
            ])
        })

        it('should show 0, false, an empty string, undefined and a function as values', function() {
            assert.deepEqual(view({ a: 0, b: false, c: '', d: undefined, e: () => 1 }), [
                'v|object|{5}',
                '  -|a|:|0',
                '  -|b|:|false',
                '  -|c|:|',
                '  -|d|:|undefined',
                '  -|e|:|() => 1',
            ])
        })

        it('should show -0 and bigint values as in the console of browsers, so that they differ from 0 and 5', function() {
            assert.deepEqual(view([-0, 0, 5n, 5, -5n, 0n]), [
                'v|array|[6]',
                '  -|0|:|-0',
                '  -|1|:|0',
                '  -|2|:|5n',
                '  -|3|:|5',
                '  -|4|:|-5n',
                '  -|5|:|0n',
            ])
        })

        it('should mark each value with the class of its type', function() {
            let data = [1, 's', true, null, undefined, () => 1, 1n, Symbol('s'), new Date(0), /a/, new Error('e')]
            let types = ['number', 'string', 'boolean', 'null', 'undefined', 'function', 'bigint', 'symbol', 'date', 'regexp', 'error']
            assert.deepEqual(valueClasses(data), types.map((v) => `wjv-json-value wjv-json-${v}`))
        })

        it('should keep line breaks, tabs and spaces of a string and of the source of a function', function() {
            let s = ' a\r\nb\tc   d\n'
            let f = new Function('a', 'if (a) {\n\treturn  1\n}') // eslint-disable-line no-new-func
            let root = createElement('div')
            WJsonviewTree([s, f], root)
            let texts = root.children.slice(1).map((line) => line.querySelector('.wjv-json-value').textContent)
            assert.deepEqual(texts, [s, String(f)])
            assert.ok(texts[1].includes('{\n\treturn  1\n}'))
        })

        //假DOM沒有樣式, 故直接讀樣式檔; 畫面與複製所得以真瀏覽器確認(R7第2點)
        it('should set white-space: pre-wrap to strings, functions, regular expressions and errors by the stylesheet', function() {
            let css = fs.readFileSync(new URL('../src/WJsonviewTree.css', import.meta.url), 'utf8')
            let rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => /white-space:\s*pre-wrap;/.test(m[2]))
            let sels = rules.flatMap((m) => m[1].split(',').map((v) => v.trim()))
            assert.deepEqual(sels.sort(), ['error', 'function', 'regexp', 'string'].map((v) => `.CompCssDJsonViewTree .wjv-json-${v}`))
        })

        it('should show HTML in a key and in a value as text', function() {
            assert.deepEqual(view({ '<b>k</b>': '<i>v</i>' }), ['v|object|{1}', '  -|<b>k</b>|:|<i>v</i>'])
        })

    })

    describe('頂層為單一值(R1)', function() {

        let kpCase = [
            ['null', null, 'null'],
            ['undefined', undefined, 'undefined'],
            ['a number', 123, '123'],
            ['0', 0, '0'],
            ['a boolean', false, 'false'],
            ['a string', 'abc', 'abc'],
            ['a JSON text (not parsed)', '{"a":1}', '{"a":1}'],
            ['-0', -0, '-0'],
            ['a bigint', 10n, '10n'],
            ['a symbol', Symbol('s'), 'Symbol(s)'],
            ['a Date', new Date(0), '1970-01-01T00:00:00.000Z'],
            ['a RegExp', /a/g, '/a/g'],
            ['an Error', new Error('e'), 'Error: e'],
        ]
        kpCase.forEach(([name, value, text]) => {
            it(`should show ${name} in one row that can not be expanded`, function() {
                assert.deepEqual(view(value), [`-|${text}`])
            })
        })

        it('should show the value when it is not expanded by default', function() {
            let root = createElement('div')
            WJsonviewTree(null, root)
            assert.deepEqual(visibleRows(root), ['-|null'])
        })

        it('should keep showing an empty object and an empty array as expandable rows', function() {
            assert.deepEqual(view({}), ['v|object|{0}'])
            assert.deepEqual(view([]), ['v|array|[0]'])
        })

    })

    describe('展開與收合(R2)', function() {

        let data = { a: { b: { c: 1 } }, d: 2 }

        it('should show only the top row by default', function() {
            let root = createElement('div')
            WJsonviewTree(data, root)
            assert.deepEqual(visibleRows(root), ['>|object|{2}'])
        })

        it('should show all rows when option.expanded is true', function() {
            let root = createElement('div')
            WJsonviewTree(data, root, { expanded: true })
            assert.deepEqual(visibleRows(root), ['v|object|{2}', '  v|a|{1}', '    v|b|{1}', '      -|c|:|1', '  -|d|:|2'])
        })

        let kpOption = [['null', null], ['an empty object', {}], [`'true'`, { expanded: 'true' }]]
        kpOption.forEach(([name, option]) => {
            it(`should not expand when option or option.expanded is ${name}`, function() {
                let root = createElement('div')
                WJsonviewTree(data, root, option)
                assert.deepEqual(visibleRows(root), ['>|object|{2}'])
            })
        })

        it('should show one more level for each click', function() {
            let root = createElement('div')
            WJsonviewTree(data, root)
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['v|object|{2}', '  >|a|{1}', '  -|d|:|2'])
            clickRow(root, 1)
            assert.deepEqual(visibleRows(root), ['v|object|{2}', '  v|a|{1}', '    >|b|{1}', '  -|d|:|2'])
        })

        it('should keep the state of the rows below when a row is collapsed and expanded again', function() {
            let root = createElement('div')
            WJsonviewTree(data, root, { expanded: true })
            clickRow(root, 2)
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['>|object|{2}'])
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['v|object|{2}', '  v|a|{1}', '    >|b|{1}', '  -|d|:|2'])
        })

    })

    describe('放入元素與失敗時不更動(R3)', function() {

        it('should replace the content of the element, keep its class and add the class of this package once', function() {
            let root = genUsedRoot()
            WJsonviewTree({ a: 1 }, root)
            WJsonviewTree({ b: 2 }, root)
            assert.deepEqual(rows(root), ['>|object|{1}', '  -|b|:|2'])
            assert.equal(root.className, 'mine CompCssDJsonViewTree')
        })

        let kpRoot = [['undefined', undefined], ['null', null], ['a selector', '#id'], ['a number', 1], ['an object', {}], ['a text node', { nodeType: 3 }]]
        kpRoot.forEach(([name, rootElem]) => {
            it(`should throw when rootElem is ${name}`, function() {
                assert.throws(() => WJsonviewTree({ a: 1 }, rootElem), { name: 'Error', message: 'invalid rootElem: must be an element' })
            })
        })

        let genCircular = {
            'an object that contains itself': () => {
                let v = { a: 1 }
                v.self = v
                return v
            },
            'an array that contains itself': () => {
                let v = [1]
                v.push(v)
                return v
            },
            'a circular reference below the top level': () => {
                let v = { a: { b: [] } }
                v.a.b.push(v.a)
                return v
            },
        }
        Object.keys(genCircular).forEach((name) => {
            it(`should throw and leave the element untouched for ${name}`, function() {
                let root = genUsedRoot()
                let data = genCircular[name]()
                assert.throws(() => WJsonviewTree(data, root), { name: 'Error', message: 'invalid jsonObj: must not contain circular references' })
                assertUntouched(root)
            })
        })

        it('should show an object that is referred to several times without a circular reference', function() {
            let v = { x: 1 }
            assert.deepEqual(view({ p: v, q: [v, v] }), [
                'v|object|{2}',
                '  v|p|{1}',
                '    -|x|:|1',
                '  v|q|[2]',
                '    v|0|{1}',
                '      -|x|:|1',
                '    v|1|{1}',
                '      -|x|:|1',
            ])
        })

        it('should pass on the error of a getter and leave the element untouched', function() {
            let root = genUsedRoot()
            let data = {
                a: 1,
                get b() {
                    throw new Error('from getter')
                },
            }
            assert.throws(() => WJsonviewTree(data, root), { message: 'from getter' })
            assertUntouched(root)
        })

        it('should pass on the error of a function whose source can not be read and leave the element untouched', function() {
            let f = () => 1
            f.toString = () => {
                throw new Error('from toString')
            }
            let datas = [f, { a: 1, f }]
            datas.forEach((data) => {
                let root = genUsedRoot()
                assert.throws(() => WJsonviewTree(data, root), { message: 'from toString' })
                assertUntouched(root)
            })
        })

        it('should leave the element untouched when the data is nested too deeply to be shown', function() {
            let root = genUsedRoot()
            let data = genDeep(50000)
            assert.throws(() => WJsonviewTree(data, root), RangeError)
            assertUntouched(root)
        })

        it('should show data of 1000 levels', function() {
            let r = view(genDeep(1000))
            assert.equal(r.length, 1001)
            assert.equal(r[1000].trim(), '-|a|:|1')
        })

    })

    describe('讀取(R4)', function() {

        it('should read each key once, so that the type and the shown value are of the same read', function() {
            let n = 0
            let data = {
                get k() {
                    n += 1
                    return n === 1 ? [7] : 123
                },
            }
            assert.deepEqual(view(data), ['v|object|{1}', '  v|k|[1]', '    -|0|:|7'])
            assert.equal(n, 1)
        })

    })

    describe('非JSON資料之界限(R5)', function() {

        it('should list inherited enumerable properties, which hold all the fields of platform objects such as URL', function() {
            let u = new URL('http://a.b/c?d=1')
            assert.equal(Object.keys(u).length, 0)
            let r = view(u)
            assert.ok(r.includes('  -|host|:|a.b'))
            assert.ok(r.includes('  -|pathname|:|/c'))
        })

        it('should list only the existing items of a sparse array and count the listed items', function() {
            let v = [1]
            v[3] = 4
            assert.deepEqual(view({ v }), ['v|object|{1}', '  v|v|[2]', '    -|0|:|1', '    -|3|:|4'])
        })

        it('should show Date, RegExp and Error in one row that can not be expanded', function() {
            let err = new RangeError('too\nlong')
            err.code = 'E1'
            let data = [new Date(1.5e12), new Date(NaN), /a\/b {2}c/gi, err, new Error(''), Object.assign(new Error('m'), { name: 'MyError' })]
            assert.deepEqual(view(data), [
                'v|array|[6]',
                '  -|0|:|2017-07-14T02:40:00.000Z',
                '  -|1|:|Invalid Date',
                '  -|2|:|/a\\/b {2}c/gi',
                '  -|3|:|RangeError: too\nlong',
                '  -|4|:|Error',
                '  -|5|:|MyError: m',
            ])
        })

        it('should list the entries of a Map as [key, value] and the values of a Set by their order', function() {
            assert.deepEqual(view(new Map([['k', 1]])), ['v|Map|{1}', '  v|0|[2]', '    -|0|:|k', '    -|1|:|1'])
            assert.deepEqual(view(new Set([7])), ['v|Set|{1}', '  -|0|:|7'])
            let data = { m: new Map([['k', 1], [{ x: 1 }, null]]), s: new Set(['p', [2]]), e: new Map(), f: new Set() }
            assert.deepEqual(view(data), [
                'v|object|{4}',
                '  v|m|Map|{2}',
                '    v|0|[2]',
                '      -|0|:|k',
                '      -|1|:|1',
                '    v|1|[2]',
                '      v|0|{1}',
                '        -|x|:|1',
                '      -|1|:|null',
                '  v|s|Set|{2}',
                '    -|0|:|p',
                '    v|1|[1]',
                '      -|0|:|2',
                '  v|e|Map|{0}',
                '  v|f|Set|{0}',
            ])
        })

        let lazys = [false, true]
        lazys.forEach((lazy) => {
            it(`should list only the content of a Map and a Set when the page has extended Array.prototype and option.lazy is ${lazy}`, function() {
                let root = createElement('div')
                let data = { m: new Map([['k', 1]]), s: new Set([7]), a: [1] }
                Object.defineProperty(Array.prototype, 'extra', { value: 'x', enumerable: true, configurable: true }) // eslint-disable-line no-extend-native
                try {
                    WJsonviewTree(data, root, { expanded: true, lazy })
                }
                finally {
                    delete Array.prototype.extra
                }
                assert.deepEqual(rows(root), [
                    'v|object|{3}',
                    '  v|m|Map|{1}',
                    '    v|0|[2]',
                    '      -|0|:|k',
                    '      -|1|:|1',
                    '  v|s|Set|{1}',
                    '    -|0|:|7',
                    '  v|a|[2]', //一般陣列之繼承屬性照列
                    '    -|0|:|1',
                    '    -|extra|:|x',
                ])
            })
        })

        it('should mark names of an object as keys, and orders of an array, a Map and a Set as indexes', function() {
            let root = createElement('div')
            WJsonviewTree({ o: {}, a: [[]], m: new Map([[1, 2]]), s: new Set([{}]) }, root)
            let cs = root.children.slice(1).filter((line) => line.querySelector('.wicon')).map((line) => line.children[1].className)
            assert.deepEqual(cs, ['key', 'key', 'index', 'key', 'index', 'key', 'index'].map((v) => `wjv-json-${v}`))
        })

        it('should show the built-in objects of another realm in the same way', function() {
            let data = vm.runInNewContext(`[new Date(0), /a/g, new Error('e'), new Map([['k', 1]]), new Set([1])]`)
            assert.deepEqual(view(data), [
                'v|array|[5]',
                '  -|0|:|1970-01-01T00:00:00.000Z',
                '  -|1|:|/a/g',
                '  -|2|:|Error: e',
                '  v|3|Map|{1}',
                '    v|0|[2]',
                '      -|0|:|k',
                '      -|1|:|1',
                '  v|4|Set|{1}',
                '    -|0|:|1',
            ])
        })

        let tags = ['Date', 'RegExp', 'Error', 'Map', 'Set', 'Object']
        tags.forEach((tag) => {
            it(`should list the keys of an object whose tag is set to ${tag} by itself`, function() {
                assert.deepEqual(view({ [Symbol.toStringTag]: tag, a: 1 }), ['v|object|{1}', '  -|a|:|1'])
            })
        })

        it('should list the keys of an Error whose tag is set by itself', function() {
            let e = Object.defineProperty(new Error('m'), Symbol.toStringTag, { value: 'Error' })
            e.code = 'E1'
            assert.deepEqual(view({ e }), ['v|object|{1}', '  v|e|{1}', '    -|code|:|E1'])
        })

        it('should list the keys of an object whose tag can not be read', function() {
            let data = new Proxy({ a: 1 }, {
                get(target, key) {
                    if (typeof key === 'symbol') {
                        throw new Error('from proxy')
                    }
                    return target[key]
                },
            })
            assert.deepEqual(view(data), ['v|object|{1}', '  -|a|:|1'])
        })

        it('should list the fields of a DOMException, whose tag is not Error', function() {
            let r = view(new DOMException('m', 'AbortError'))
            assert.ok(r.includes('  -|name|:|AbortError'))
            assert.ok(r.includes('  -|message|:|m'))
        })

        it('should show a fixed text for a RegExp and an Error that can not be read, and show the others', function() {
            let failed = (v, key) => Object.defineProperty(v, key, {
                get: () => {
                    throw new Error('from getter')
                }
            })
            let data = [failed(/a/, 'flags'), failed(new Error('e'), 'message'), Object.assign(new Error('e'), { message: Symbol('m') }), 1]
            assert.deepEqual(view(data), ['v|array|[4]', '  -|0|:|[Unreadable]', '  -|1|:|[Unreadable]', '  -|2|:|[Unreadable]', '  -|3|:|1'])
            assert.deepEqual(valueClasses(data).slice(0, 3), Array(3).fill('wjv-json-value wjv-json-unreadable'))
        })

    })

    describe('展開之層數(R9)', function() {

        let data = { a: { b: { c: 1 } }, m: new Map([['k', 1]]), d: 2 }
        let kpLevel = {
            0: ['>|object|{3}'],
            1: ['v|object|{3}', '  >|a|{1}', '  >|m|Map|{1}', '  -|d|:|2'],
            2: ['v|object|{3}', '  v|a|{1}', '    >|b|{1}', '  v|m|Map|{1}', '    >|0|[2]', '  -|d|:|2'],
            3: ['v|object|{3}', '  v|a|{1}', '    v|b|{1}', '      -|c|:|1', '  v|m|Map|{1}', '    v|0|[2]', '      -|0|:|k', '      -|1|:|1', '  -|d|:|2'],
        }
        let kpCase = [
            ['1', 1, 1],
            ['2', 2, 2],
            ['3', 3, 3],
            ['more than the levels of the data', 99, 3],
            ['the largest safe integer', Number.MAX_SAFE_INTEGER, 3],
            ['a numeric string', '2', 2],
            ['a numeric string with spaces around', ' 1e0 ', 1],
            ['0', 0, 0],
            ['a negative integer', -1, 0],
            ['a number that is not an integer', 1.5, 0],
            ['an integer that is not safe', 2 ** 53, 0],
            ['Infinity', Infinity, 0],
            ['NaN', NaN, 0],
            ['an empty string', '', 0],
            ['a hexadecimal string', '0x2', 0],
            ['an array', [2], 0],
            ['a bigint', 2n, 0],
            ['null', null, 0],
        ]
        kpCase.forEach(([name, expanded, level]) => {
            [false, true].forEach((lazy) => {
                it(`should expand ${level} levels when option.expanded is ${name} and option.lazy is ${lazy}`, function() {
                    let root = createElement('div')
                    WJsonviewTree(data, root, { expanded, lazy })
                    assert.deepEqual(visibleRows(root), kpLevel[level])
                })
            })
        })

        it('should create all rows when option.lazy is not true, and hide the rows below the expanded levels', function() {
            let root = createElement('div')
            WJsonviewTree(data, root, { expanded: 1 })
            assert.equal(root.children.length, 9)
            clickRow(root, 1)
            assert.deepEqual(visibleRows(root), ['v|object|{3}', '  v|a|{1}', '    >|b|{1}', '  >|m|Map|{1}', '  -|d|:|2'])
        })

    })

    describe('延後建立(R9)', function() {

        //draw, 以延後建立顯示資料
        let draw = (data, expanded) => {
            let root = createElement('div')
            WJsonviewTree(data, root, { expanded, lazy: true })
            return root
        }

        it('should create only the rows of expanded levels, and the others when they are expanded for the first time', function() {
            let data = { a: { b: { c: 1 } }, d: 2 }
            assert.equal(draw(data).children.length, 1)
            assert.equal(draw(data, 2).children.length, 4)
            let root = draw(data, 1)
            assert.deepEqual(rows(root), ['v|object|{2}', '  >|a|{1}', '  -|d|:|2'])
            clickRow(root, 1)
            assert.deepEqual(rows(root), ['v|object|{2}', '  v|a|{1}', '    >|b|{1}', '  -|d|:|2'])
            clickRow(root, 2)
            assert.deepEqual(rows(root), ['v|object|{2}', '  v|a|{1}', '    v|b|{1}', '      -|c|:|1', '  -|d|:|2'])
            assert.deepEqual(visibleRows(root), rows(root))
        })

        it('should keep the rows and the states below when a row is collapsed and expanded again', function() {
            let root = draw({ a: { b: 1 }, c: { d: 2 } }, 1)
            clickRow(root, 1)
            let lines = [...root.children]
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['>|object|{2}'])
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['v|object|{2}', '  v|a|{1}', '    -|b|:|1', '  >|c|{1}'])
            assert.equal(root.children.length, lines.length)
            assert.ok(root.children.every((line, i) => line === lines[i]))
        })

        it('should create all rows, the same as option.lazy is false, when option.expanded is true', function() {
            let data = { a: [1, { b: null }], m: new Map([['k', new Set([1])]]), s: 'x', f: [], n: -0, g: new Date(0) }
            let root = draw(data, true)
            assert.deepEqual(rows(root), view(data))
            assert.deepEqual(visibleRows(root), view(data))
        })

        it('should collapse all rows below the top row by one click after all of them are created', function() {
            let root = draw({ a: { b: { c: 1 } }, d: 2 }, true)
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['>|object|{2}'])
        })

        it('should read a value once, when the row that contains it is expanded for the first time', function() {
            let reads = []
            let gen = (name, value) => ({
                get: () => {
                    reads.push(name)
                    return value
                },
                enumerable: true,
            })
            let data = Object.defineProperties({}, { a: gen('a', Object.defineProperties({}, { b: gen('b', 1) })) })
            let root = draw(data)
            assert.deepEqual(reads, [])
            clickRow(root, 0)
            assert.deepEqual(reads, ['a'])
            clickRow(root, 1)
            clickRow(root, 1)
            clickRow(root, 1)
            assert.deepEqual(reads, ['a', 'b'])
        })

        it('should show the content and the size at the time of the first expansion', function() {
            let data = { a: { b: 1 }, list: [1], m: new Map([['k', 1]]), s: new Set([1]) }
            let root = draw(data, 1)
            assert.deepEqual(rows(root), ['v|object|{4}', '  >|a|{1}', '  >|list|[1]', '  >|m|Map|{1}', '  >|s|Set|{1}'])
            data.a.b = 2
            data.a.c = 3
            data.list.length = 0
            data.m.clear()
            data.s.add(2)
            clickRow(root, 4)
            clickRow(root, 3)
            clickRow(root, 2)
            clickRow(root, 1)
            let after = ['v|object|{4}', '  v|a|{2}', '    -|b|:|2', '    -|c|:|3', '  v|list|[0]', '  v|m|Map|{0}', '  v|s|Set|{2}', '    -|0|:|1', '    -|1|:|2']
            assert.deepEqual(rows(root), after)
            data.a.b = 4
            clickRow(root, 1)
            clickRow(root, 1)
            assert.deepEqual(rows(root), after)
        })

        it('should show a fixed text for a circular reference when the level is created', function() {
            let data = { a: { b: [] }, m: new Map(), s: new Set() }
            data.a.b.push(data.a, data)
            data.m.set('k', data.m)
            data.s.add(data.s)
            let root = draw(data)
            assert.deepEqual(rows(root), ['>|object|{3}'])
            clickRow(root, 0)
            clickRow(root, 1)
            clickRow(root, 2)
            assert.deepEqual(rows(root), ['v|object|{3}', '  v|a|{1}', '    v|b|[2]', '      -|0|:|[Circular]', '      -|1|:|[Circular]', '  >|m|Map|{1}', '  >|s|Set|{1}'])
            assert.equal(root.children[3].querySelector('.wjv-json-value').className, 'wjv-json-value wjv-json-circular')
        })

        it('should end each path at a circular reference when option.expanded is true', function() {
            let data = { a: { b: [] }, m: new Map(), s: new Set() }
            data.a.b.push(data.a, 1)
            data.m.set('k', data.m)
            data.s.add(data.s)
            assert.deepEqual(rows(draw(data, true)), [
                'v|object|{3}',
                '  v|a|{1}',
                '    v|b|[2]',
                '      -|0|:|[Circular]',
                '      -|1|:|1',
                '  v|m|Map|{1}',
                '    v|0|[2]',
                '      -|0|:|k',
                '      -|1|:|[Circular]',
                '  v|s|Set|{1}',
                '    -|0|:|[Circular]',
            ])
        })

        it('should show an object that is referred to several times without a circular reference', function() {
            let v = { x: 1 }
            assert.deepEqual(rows(draw({ p: v, q: [v] }, true)), ['v|object|{2}', '  v|p|{1}', '    -|x|:|1', '  v|q|[1]', '    v|0|{1}', '      -|x|:|1'])
        })

        it('should throw for a circular reference below the expanded levels when option.lazy is false', function() {
            let data = { a: { b: {} } }
            data.a.b.c = data.a
            data.m = new Map([['k', 1]])
            assert.throws(() => WJsonviewTree(data, createElement('div'), { expanded: 1, lazy: false }), { message: 'invalid jsonObj: must not contain circular references' })
            let m = new Map()
            m.set('self', m)
            assert.throws(() => WJsonviewTree(m, createElement('div')), { message: 'invalid jsonObj: must not contain circular references' })
        })

        it('should show a fixed text for each value that can not be read, and show the others', function() {
            let revoked = Proxy.revocable({}, {})
            revoked.revoke()
            let f = () => 1
            f.toString = () => {
                throw new Error('from toString')
            }
            let data = {
                a: 1,
                get b() {
                    throw new Error('from getter')
                },
                c: revoked.proxy,
                f,
                d: { x: 1 },
            }
            let root = draw(data)
            clickRow(root, 0)
            assert.deepEqual(rows(root), ['v|object|{5}', '  -|a|:|1', '  -|b|:|[Unreadable]', '  -|c|:|[Unreadable]', '  -|f|:|[Unreadable]', '  >|d|{1}'])
            let cs = [2, 3, 4].map((i) => root.children[i].querySelector('.wjv-json-value').className)
            assert.deepEqual(cs, Array(3).fill('wjv-json-value wjv-json-unreadable'))
            assert.deepEqual(rows(draw(revoked.proxy)), ['-|[Unreadable]'])
        })

        it('should show a fixed text as the size when the keys can not be listed', function() {
            let bad = new Proxy({}, {
                ownKeys() {
                    throw new Error('from proxy')
                },
            })
            let later = Proxy.revocable({ x: 1 }, {})
            let root = draw({ bad, later: later.proxy, c: 1 }, 1)
            assert.deepEqual(rows(root), ['v|object|{3}', '  >|bad|[Unreadable]', '  >|later|{1}', '  -|c|:|1'])
            later.revoke()
            clickRow(root, 2)
            clickRow(root, 1)
            assert.deepEqual(rows(root), ['v|object|{3}', '  v|bad|[Unreadable]', '  v|later|[Unreadable]', '  -|c|:|1'])
        })

        it('should throw the error of a getter when option.lazy is false', function() {
            let data = {
                get b() {
                    throw new Error('from getter')
                },
            }
            assert.throws(() => WJsonviewTree(data, createElement('div'), { expanded: 1, lazy: false }), { message: 'from getter' })
        })

        //層數多於呼叫堆疊所容許者, 只比列數: 列數很多時不以deepEqual比對
        let nDeep = 12000
        let kpDeep = {
            'created at once': () => draw(genDeep(nDeep), true),
            'created by a click for each level': () => {
                let root = draw(genDeep(nDeep))
                for (let i = 0; i < nDeep; i++) {
                    clickRow(root, i)
                }
                return root
            },
        }
        Object.keys(kpDeep).forEach((name) => {
            it(`should show, collapse and expand ${nDeep} levels ${name}`, function() {
                let root = kpDeep[name]()
                assert.equal(root.children.length, nDeep + 1)
                assert.equal(visibleRows(root).length, nDeep + 1)
                assert.equal(rows(root)[nDeep].trim(), '-|a|:|1')
                clickRow(root, 0)
                assert.deepEqual(visibleRows(root), ['>|object|{1}'])
                clickRow(root, 0)
                assert.equal(visibleRows(root).length, nDeep + 1)
                assert.equal(rows(root)[0], 'v|object|{1}')
            })
        })

        it('should show the first levels of data nested too deeply to be shown at once', function() {
            let root = draw(genDeep(50000), 2)
            assert.deepEqual(rows(root), ['v|object|{1}', '  v|a|{1}', '    >|a|{1}'])
        })

        it('should create the rows of a level with the document of the element, and by a click on the text where the stylesheet is not loaded', function() {
            let root = createDocument({ styled: false, trustedTypes: true, inlineStyle: false, html: false }).createElementNS(NS_HTML, 'div')
            let n = document.created.length
            let nf = document.fragments.length
            WJsonviewTree({ a: { b: 1 }, c: 2 }, root, { lazy: true })
            clickText(root, 0)
            clickText(root, 1)
            assert.deepEqual(visibleRows(root), ['v|object|{2}', '  v|a|{1}', '    -|b|:|1', '  -|c|:|2'])
            assert.equal(document.created.length, n)
            assertCreated(root, 4)
            assert.equal(document.fragments.length, nf)
            assert.equal(root.ownerDocument.fragments.length, 2)
        })

        it('should not throw nor change the element when a row that is no longer in the page is clicked', function() {
            let root = draw({ a: 1 })
            let line = root.children[0]
            WJsonviewTree({ b: 2 }, root)
            line.querySelector('.wjv-caret-icon').click()
            assert.deepEqual(rows(root), ['>|object|{1}', '  -|b|:|2'])
        })

        let kpLazy = [['undefined', undefined], ['null', null], [`'true'`, 'true'], ['1', 1], ['false', false]]
        kpLazy.forEach(([name, lazy]) => {
            it(`should create all rows when option.lazy is ${name}`, function() {
                let root = createElement('div')
                WJsonviewTree({ a: { b: 1 } }, root, { lazy })
                assert.equal(root.children.length, 3)
            })
        })

    })

    describe('建立之節點數上限(R9)', function() {

        //draw, 以延後建立與全部展開顯示資料, option可覆寫
        let draw = (data, option) => {
            let root = createElement('div')
            WJsonviewTree(data, root, { expanded: true, lazy: true, ...option })
            return root
        }

        //共7個節點, 依展開之次序為: 頂層、a與b與c、a.x、b.y、a.x.p
        let data = { a: { x: { p: 1 } }, b: { y: 1 }, c: 2 }
        let all = ['v|object|{3}', '  v|a|{1}', '    v|x|{1}', '      -|p|:|1', '  v|b|{1}', '    -|y|:|1', '  -|c|:|2']
        let kpMax = {
            8: all,
            7: all,
            6: ['v|object|{3}', '  v|a|{1}', '    >|x|{1}', '  v|b|{1}', '    -|y|:|1', '  -|c|:|2'],
            5: ['v|object|{3}', '  v|a|{1}', '    >|x|{1}', '  >|b|{1}', '  -|c|:|2'],
            4: ['v|object|{3}', '  >|a|{1}', '  >|b|{1}', '  -|c|:|2'],
            3: ['>|object|{3}'],
            1: ['>|object|{3}'],
        }
        Object.keys(kpMax).forEach((maxNodes) => {
            it(`should create ${kpMax[maxNodes].length} of 7 nodes from top to bottom when option.maxNodes is ${maxNodes}`, function() {
                let root = draw(data, { maxNodes: Number(maxNodes) })
                assert.deepEqual(rows(root), kpMax[maxNodes])
                assert.deepEqual(visibleRows(root), kpMax[maxNodes])
            })
        })

        it('should create one level by a click, without the limit and with all rows of the level collapsed', function() {
            let root = draw(data, { maxNodes: 1 })
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['v|object|{3}', '  >|a|{1}', '  >|b|{1}', '  -|c|:|2'])
            clickRow(root, 1)
            assert.deepEqual(visibleRows(root), ['v|object|{3}', '  v|a|{1}', '    >|x|{1}', '  >|b|{1}', '  -|c|:|2'])
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['>|object|{3}'])
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['v|object|{3}', '  v|a|{1}', '    >|x|{1}', '  >|b|{1}', '  -|c|:|2'])
        })

        it('should expand a later node that fits after a node that does not fit', function() {
            let root = draw({ big: [1, 2, 3, 4], small: { s: 1 } }, { maxNodes: 5 })
            assert.deepEqual(rows(root), ['v|object|{2}', '  >|big|[4]', '  v|small|{1}', '    -|s|:|1'])
        })

        it('should not expand more levels than option.expanded', function() {
            assert.deepEqual(rows(draw(data, { expanded: 2, maxNodes: 99 })), kpMax[6])
            assert.deepEqual(rows(draw(data, { expanded: 2, maxNodes: 5 })), kpMax[5])
            assert.deepEqual(rows(draw(data, { expanded: false, maxNodes: 99 })), ['>|object|{3}'])
        })

        it('should not read any value below a node that does not fit until it is clicked, and read the others once', function() {
            let reads = []
            let gen = (kp) => {
                let r = {}
                Object.keys(kp).forEach((key) => {
                    Object.defineProperty(r, key, {
                        get: () => {
                            reads.push(key)
                            return kp[key]
                        },
                        enumerable: true,
                    })
                })
                return r
            }
            let root = draw(gen({ big: gen({ b1: 1, b2: gen({ b3: 1 }) }), a: gen({ a1: 1 }) }), { maxNodes: 4 })
            assert.deepEqual(rows(root), ['v|object|{2}', '  >|big|{2}', '  v|a|{1}', '    -|a1|:|1'])
            assert.deepEqual(reads, ['big', 'a', 'a1'])
            clickRow(root, 1)
            clickRow(root, 1)
            clickRow(root, 1)
            assert.deepEqual(rows(root), ['v|object|{2}', '  v|big|{2}', '    -|b1|:|1', '    >|b2|{1}', '  v|a|{1}', '    -|a1|:|1'])
            assert.deepEqual(reads, ['big', 'a', 'a1', 'b1', 'b2'])
        })

        //20層而每層兩處為同一物件, 全部展開逾314萬個節點; 讀取逾5000次即改給null, 使不受限時不至耗盡記憶體
        it('should stop at the limit for objects that are referred to repeatedly', function() {
            let reads = 0
            let v = { end: 1 }
            for (let i = 0; i < 20; i++) {
                let next = v
                let gen = {
                    get: () => {
                        reads += 1
                        return reads > 5000 ? null : next
                    },
                    enumerable: true,
                }
                v = Object.defineProperties({}, { p: gen, q: gen })
            }
            let root = draw(v, { maxNodes: 1000 })
            assert.equal(root.children.length, 999) //前9層共511個, 其後每次加2個
            assert.equal(reads, 998)
            assert.equal(visibleRows(root).length, 999)
        })

        it('should show only the size of a Map of 20000 entries, and list all of them by a click', function() {
            let m = new Map(Array.from({ length: 20000 }, (v, i) => [`k${i}`, i]))
            let root = draw({ m, c: 1 }, { maxNodes: 200 })
            assert.equal(root.children.length, 3)
            assert.deepEqual(rows(root), ['v|object|{2}', '  >|m|Map|{20000}', '  -|c|:|1'])
            clickRow(root, 1)
            assert.equal(root.children.length, 20003)
            assert.deepEqual([...rows(root).slice(0, 3), ...rows(root).slice(-2)], ['v|object|{2}', '  v|m|Map|{20000}', '    >|0|[2]', '    >|19999|[2]', '  -|c|:|1'])
        })

        it('should take a node without children and a node whose keys can not be listed as fitting', function() {
            let bad = new Proxy({}, {
                ownKeys() {
                    throw new Error('from proxy')
                },
            })
            let root = draw({ e: {}, bad, a: { b: 1 }, f: [] }, { maxNodes: 5 })
            assert.deepEqual(rows(root), ['v|object|{4}', '  v|e|{0}', '  v|bad|[Unreadable]', '  >|a|{1}', '  v|f|[0]'])
            assert.deepEqual(rows(draw({}, { maxNodes: 1 })), ['v|object|{0}'])
        })

        it('should count a circular reference as a node', function() {
            let v = { b: { c: 1 } }
            v.b.self = v
            assert.deepEqual(rows(draw(v, { maxNodes: 4 })), ['v|object|{1}', '  v|b|{2}', '    -|c|:|1', '    -|self|:|[Circular]'])
            assert.deepEqual(rows(draw(v, { maxNodes: 3 })), ['v|object|{1}', '  >|b|{2}'])
        })

        let kpLazy = [['not given', {}], ['null', { lazy: null }], ['false', { lazy: false }], [`'true'`, { lazy: 'true' }], ['1', { lazy: 1 }]]
        kpLazy.forEach(([name, option]) => {
            it(`should have no effect when option.lazy is ${name}`, function() {
                let root = createElement('div')
                WJsonviewTree(data, root, { expanded: true, maxNodes: 1, ...option })
                assert.deepEqual(visibleRows(root), all)
            })
        })

        let kpValue = [
            ['a numeric string', '4', 4],
            ['a numeric string with spaces around', ' 4 ', 4],
            ['the largest safe integer', Number.MAX_SAFE_INTEGER, 7],
            ['undefined', undefined, 7],
            ['null', null, 7],
            ['0', 0, 7],
            ['a negative integer', -4, 7],
            ['a number that is not an integer', 4.5, 7],
            ['an integer that is not safe', 2 ** 53, 7],
            ['NaN', NaN, 7],
            ['Infinity', Infinity, 7],
            ['an empty string', '', 7],
            ['a string that is not a number', '4px', 7],
            ['true', true, 7],
            ['an array', [4], 7],
        ]
        kpValue.forEach(([name, maxNodes, n]) => {
            it(`should create ${n} of 7 nodes when option.maxNodes is ${name}`, function() {
                assert.equal(draw(data, { maxNodes }).children.length, n)
            })
        })

    })

    describe('選項之檢測(R9)', function() {

        let msgExpanded = '[w-jsonview-tree WJsonviewTree] invalid opt.expanded: must be a boolean or a positive integer, using default false'
        let msgLazy = '[w-jsonview-tree WJsonviewTree] invalid opt.lazy: must be a boolean, using default false'
        let msgMaxNodes = '[w-jsonview-tree WJsonviewTree] invalid opt.maxNodes: must be a positive integer, using default null'

        //run, 以新載入之本套件依序處理各設定, 回傳funLog與console.warn所收到之訊息
        let run = async (options) => {
            let jv = await loadFresh()
            let logs = []
            let warns = []
            let warn = console.warn
            console.warn = (...args) => {
                warns.push(args)
            }
            try {
                options.forEach((option) => {
                    jv({ a: 1 }, createElement('div'), option === null ? option : { funLog: (...args) => logs.push(args), ...option })
                })
            }
            finally {
                console.warn = warn
            }
            return { logs, warns }
        }

        it('should warn once for each invalid option when option.debug is true, without the given value', async function() {
            let r = await run([{ expanded: -5, lazy: 'yes', debug: true }, { expanded: 'abc', lazy: 1, debug: true }])
            assert.deepEqual(r, { logs: [[msgExpanded], [msgLazy]], warns: [] })
        })

        it('should warn once for an invalid option.maxNodes, only when option.lazy is true', async function() {
            let r = await run([{ maxNodes: 0, debug: true }, { maxNodes: 0, lazy: false, debug: true }, { maxNodes: 0, lazy: 1, debug: true }])
            assert.deepEqual(r, { logs: [[msgLazy]], warns: [] })
            r = await run([{ maxNodes: 0, lazy: true, debug: true }, { maxNodes: 'abc', lazy: true, debug: true }])
            assert.deepEqual(r, { logs: [[msgMaxNodes]], warns: [] })
        })

        it('should warn by console.warn when option.funLog is not a function', async function() {
            let r = await run([{ expanded: 0, debug: true, funLog: 'x' }, { lazy: 0, debug: true, funLog: undefined }])
            assert.deepEqual(r, { logs: [], warns: [[msgExpanded], [msgLazy]] })
        })

        it('should not warn when option.debug is not true', async function() {
            let r = await run([{ expanded: 'abc', lazy: 1 }, { expanded: 'abc', debug: 'true' }, { lazy: 1, debug: 1 }, { maxNodes: 0, lazy: true }])
            assert.deepEqual(r, { logs: [], warns: [] })
        })

        it('should not warn for valid options and options that are not given', async function() {
            let r = await run([null, { debug: true }, ...[true, false, 1, '2', null, undefined].map((expanded) => ({ expanded, debug: true })), ...[true, false, null, undefined].map((lazy) => ({ lazy, debug: true })), ...[1, '2', null, undefined].map((maxNodes) => ({ maxNodes, lazy: true, debug: true }))])
            assert.deepEqual(r, { logs: [], warns: [] })
        })

        it('should show the data when option.funLog throws', async function() {
            let jv = await loadFresh()
            let root = createElement('div')
            let funLog = () => {
                throw new Error('from funLog')
            }
            jv({ a: 1 }, root, { expanded: -1, debug: true, funLog })
            assert.deepEqual(visibleRows(root), ['>|object|{1}'])
        })

        //readKeys, 依序回傳所讀取之選項
        let readKeys = (option) => {
            let keys = []
            WJsonviewTree({ a: 1 }, createElement('div'), new Proxy(option, {
                get(target, key) {
                    keys.push(key)
                    return target[key]
                },
            }))
            return keys
        }

        it('should read each option once, and option.debug and option.funLog after the others', function() {
            let r = readKeys({ expanded: -1, lazy: true, maxNodes: 0, debug: true, funLog: () => {} })
            assert.deepEqual(r, ['expanded', 'lazy', 'maxNodes', 'debug', 'funLog'])
        })

        it('should not read option.debug nor option.funLog when the other options are valid', function() {
            let r = readKeys({ expanded: 1, lazy: true, maxNodes: 1, debug: true, funLog: () => {} })
            assert.deepEqual(r, ['expanded', 'lazy', 'maxNodes'])
        })

    })

    describe('元素所在之文件(R8)', function() {

        let data = { a: { b: 1 }, c: 'x' }
        let all = ['v|object|{2}', '  v|a|{1}', '    -|b|:|1', '  -|c|:|x']

        //genRoot, 於另一份文件(例如iframe)建立元素, optDoc見tools/fakeDom.mjs之createDocument
        let genRoot = (optDoc) => createDocument(optDoc).createElementNS(NS_HTML, 'div')

        it('should create the rows with the document of the element', function() {
            let root = genRoot()
            let n = document.created.length
            WJsonviewTree(data, root, { expanded: true })
            assert.deepEqual(visibleRows(root), all)
            assert.equal(document.created.length, n)
        })

        it('should create an i element for the icon and div elements for the others', function() {
            let root = genRoot()
            WJsonviewTree(data, root)
            assertCreated(root, 4)
            root.ownerDocument.created.forEach((el) => {
                assert.equal(el.tagName, el.classList.contains('wicon') ? 'I' : 'DIV')
            })
        })

        it('should create HTML elements when the document of the element is not an HTML document', function() {
            let root = genRoot({ html: false })
            WJsonviewTree(data, root, { expanded: true })
            assert.deepEqual(visibleRows(root), all)
            assertCreated(root, 4)
        })

        it('should replace the content of the element in a page that requires trusted types', function() {
            let root = genRoot({ trustedTypes: true })
            root.appendChild(root.ownerDocument.createElement('p'))
            WJsonviewTree(data, root, { expanded: true })
            assert.deepEqual(visibleRows(root), all)
        })

        it('should indent the rows in a page that does not allow inline styles', function() {
            let root = genRoot({ styled: false, inlineStyle: false })
            WJsonviewTree(data, root, { expanded: true })
            assert.deepEqual(visibleRows(root), all)
        })

        it('should show only the top row by default where the stylesheet is not loaded', function() {
            let root = genRoot({ styled: false })
            WJsonviewTree(data, root)
            assert.deepEqual(visibleRows(root), ['>|object|{2}'])
        })

        it('should expand and collapse by clicking the text of a row where the stylesheet is not loaded', function() {
            let root = genRoot({ styled: false })
            WJsonviewTree(data, root)
            clickText(root, 0)
            assert.deepEqual(visibleRows(root), ['v|object|{2}', '  >|a|{1}', '  -|c|:|x'])
            clickText(root, 1)
            assert.deepEqual(visibleRows(root), all)
            clickText(root, 3)
            assert.deepEqual(visibleRows(root), all)
            clickText(root, 0)
            assert.deepEqual(visibleRows(root), ['>|object|{2}'])
            clickText(root, 0)
            assert.deepEqual(visibleRows(root), all)
        })

        it('should switch a row once for a click on its icon where the stylesheet is not loaded', function() {
            let root = genRoot({ styled: false })
            WJsonviewTree(data, root)
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['v|object|{2}', '  >|a|{1}', '  -|c|:|x'])
            clickRow(root, 0)
            assert.deepEqual(visibleRows(root), ['>|object|{2}'])
        })

        it('should not switch a row by clicking its text where the stylesheet is loaded', function() {
            let root = genRoot()
            WJsonviewTree(data, root)
            clickText(root, 0)
            assert.deepEqual(visibleRows(root), ['>|object|{2}'])
        })

        it('should not switch a row by clicking its text when the icon is hidden by the page', function() {
            let root = genRoot({ styled: false })
            WJsonviewTree(data, root)
            root.children[0].querySelector('.wjv-caret-icon').getClientRects = () => []
            clickText(root, 0)
            assert.deepEqual(visibleRows(root), ['>|object|{2}'])
        })

    })

})
