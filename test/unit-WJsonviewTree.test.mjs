import assert from 'assert/strict'
import { WJsonviewTree, createElement, rows, visibleRows, clickRow, view } from './tools/viewKit.mjs'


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

        it('should mark each value with the class of its type', function() {
            let root = createElement('div')
            WJsonviewTree([1, 's', true, null, undefined, () => 1], root)
            let cs = root.children.slice(1).map((line) => line.querySelector('.wjv-json-value').className)
            assert.deepEqual(cs, ['number', 'string', 'boolean', 'null', 'undefined', 'function'].map((v) => `wjv-json-value wjv-json-${v}`))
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
            ['a bigint', 10n, '10'],
            ['a symbol', Symbol('s'), 'Symbol(s)'],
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

        let kpOption = [['null', null], ['an empty object', {}], [`'true'`, { expanded: 'true' }], ['1', { expanded: 1 }]]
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

        it('should show Date, RegExp, Map, Set and Error as objects without content', function() {
            let data = [new Date(0), /a/, new Map([['k', 1]]), new Set([1]), new Error('e')]
            assert.deepEqual(view(data), ['v|array|[5]', '  v|0|{0}', '  v|1|{0}', '  v|2|{0}', '  v|3|{0}', '  v|4|{0}'])
        })

    })

})
