# 狀態

本檔記已開發功能之最新狀態(只記現況;過程見 `sgud/exp/experience.md`).規則見 `sgud/rule/rulebook.md`.

## 功能現況

| 功能 | 狀態 | 規則 | 測試檔 |
|---|---|---|---|
| 物件與陣列之可展開列、其餘值(含 `null`)之顯示、頂層為單一值 | 完成(`null` 與頂層單一值為 1.0.60 起) | R1 | `unit-WJsonviewTree` |
| 字串與函數原始碼保留換行與連續空白;`-0`、`5n` | 完成(晚於 1.0.61) | R1 | `unit-WJsonviewTree` |
| 預先展開、點選展開與收合 | 完成 | R2 | `unit-WJsonviewTree` |
| 輸入檢查、循環參照、失敗時不更動元素 | 完成(1.0.60 起) | R3 | `unit-WJsonviewTree` |
| 每個鍵只讀取一次 | 完成(1.0.60 起) | R4 | `unit-WJsonviewTree` |
| `Date`、`RegExp`、`Error`、`Map`、`Set` 之顯示 | 完成(晚於 1.0.61) | R5 | `unit-WJsonviewTree` |
| README 範例可照抄執行 | 完成(npm 範例之修正為 1.0.60 起) | R6 | `unit-readme` |
| 元素在 iframe、Shadow DOM 內,或沒有載入樣式時之展開與收合;啟用 Trusted Types 或不允許行內樣式之頁面 | 完成(1.0.61 起) | R8 | `unit-WJsonviewTree` |
| 預設展開之層數(`expanded` 為正整數)、延後建立(`lazy`)、一次建立之節點數上限(`maxNodes`)、選項無效之警告(`debug`、`funLog`) | 完成(晚於 1.0.61) | R9 | `unit-WJsonviewTree`、`unit-readme` |
| `lazy` 為 `true` 時,顯示、收合、展開之層數不受呼叫堆疊限制 | 完成(晚於 1.0.61) | R9 第 7 點 | `unit-WJsonviewTree` |

## 已知缺口與待辦

- 刻意不做者見 R5(繼承屬性、稀疏陣列、`DOMException` 等其餘內建物件、巢狀過深)與 R8 第 5 點(不代為載入樣式).
- 選取複製字串時不含最末之一個換行,為瀏覽器之行為(R1 第 6 點).
- 沒有真瀏覽器之測試檔;改動樣式、隱藏或點選之作法時依 R7 第 5 點人工確認.

## 最近一輪:jt1931(2026-12-31)

- 新增 R9(含 `maxNodes`);改寫 R1、R5;R8 補隱藏圖示與 CSP 之實測結果.示範頁新增 `ex-lazy.html`.
- 驗證:全套 `npm test` 183 passing、0 failing;改動行之機械變異兩次共 540 項,存活者皆為等價.
- `lazy` 為 `false` 且 `expanded` 為布林值時,與 1.0.61 對拍 0 筆不同(R1、R5 所列之顯示改變除外);沒給 `maxNodes` 時,與加入該選項前之版本對拍 84,991 組,0 筆不同.
- 無頭瀏覽器以建置產物確認 93 項:R7 第 5 點各情形、CSP 兩種、複製文字、示範頁、`maxNodes`、巢狀 1 萬層之收合與展開.
- 尚未發布.w-consolelog 於本套件發布後改用 `expanded`、`lazy` 與 `maxNodes`(回饋 #5 之承接列).
