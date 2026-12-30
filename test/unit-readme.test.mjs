import assert from 'assert/strict'
import fs from 'fs'
import { WJsonviewTree, createElement, visibleRows } from './tools/viewKit.mjs'


//取README內全部呼叫本套件之程式碼區塊, 逐段實跑(R6)
let readme = fs.readFileSync(new URL('../README.md', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
let blocks = [...readme.matchAll(/```alias\n([\s\S]*?)```/g)].map((m) => m[1]).filter((c) => c.includes('jv('))


//toCode, 去除匯入列與script、div標籤, 只留可執行之程式碼
let toCode = (block) => {
    return block
        .replace(/^import jv from 'w-jsonview-tree'$/m, '')
        .replace(/^<script src=.*$/m, '')
        .replace(/^<div .*$/m, '')
        .replace(/^<\/?script>$/gm, '')
}


describe('README', function() {

    it('should have five examples: npm, browser, usage, lazy and maxNodes', function() {
        assert.equal(blocks.length, 5)
        assert.ok(blocks[0].includes(`import jv from 'w-jsonview-tree'`))
        assert.ok(blocks[1].includes(`window['w-jsonview-tree']`))
        assert.ok(blocks[2].includes('<script>'))
        assert.ok(blocks[3].includes('{ expanded: 1, lazy: true }'))
        assert.ok(blocks[4].includes('{ expanded: true, lazy: true, maxNodes: 200 }'))
    })

    blocks.forEach((block, i) => {
        it(`should draw the data into the selected element by example ${i + 1}`, function() {
            let root = createElement('div')
            let sels = []
            let document = {
                querySelector: (sel) => {
                    sels.push(sel)
                    return root
                },
            }

            //npm範例之jv由匯入取得, 瀏覽器範例之jv由window取得
            let names = block.includes('import jv') ? ['jv', 'document'] : ['window', 'document']
            let args = block.includes('import jv') ? [WJsonviewTree, document] : [{ 'w-jsonview-tree': WJsonviewTree }, document]
            let run = new Function(...names, `'use strict'\n${toCode(block)}`) // eslint-disable-line no-new-func
            run(...args)

            assert.equal(sels.length, 1)
            let r = visibleRows(root)
            assert.equal(r[0], 'v|object|{4}')
            if (i === 3) {
                assert.deepEqual(r.slice(1), ['  -|a1|:|123', '  -|b1|:|xyz', '  >|c1|[4]', '  >|d1|{3}'])
                assert.equal(root.children.length, 5) //其下之列尚未建立
                return
            }
            assert.equal(r.length, 12)
            assert.equal(r[11], '    -|unique|:|false')
        })
    })

})
