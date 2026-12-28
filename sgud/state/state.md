# 狀態

本檔記已開發功能之最新狀態(只記現況;過程見 `sgud/exp/experience.md`).規則見 `sgud/rule/rulebook.md`.

## 功能現況

| 功能 | 狀態 | 規則 | 測試檔 |
|---|---|---|---|
| 物件與陣列之可展開列、其餘值(含 `null`)之顯示、頂層為單一值 | 完成(`null` 與頂層單一值為 1.0.60 起) | R1 | `unit-WJsonviewTree` |
| 預先展開、點選展開與收合 | 完成 | R2 | `unit-WJsonviewTree` |
| 輸入檢查、循環參照、失敗時不更動元素 | 完成(1.0.60 起) | R3 | `unit-WJsonviewTree` |
| 每個鍵只讀取一次 | 完成(1.0.60 起) | R4 | `unit-WJsonviewTree` |
| README 範例可照抄執行 | 完成(npm 範例之修正為 1.0.60 起) | R6 | `unit-readme` |
| 元素在 iframe、Shadow DOM 內,或沒有載入樣式時之展開與收合;啟用 Trusted Types 或不允許行內樣式之頁面 | 完成(晚於 1.0.60) | R8 | `unit-WJsonviewTree` |

## 已知缺口與待辦

- 刻意不做者見 R5(繼承屬性、稀疏陣列、`Date` 等內建物件、巢狀過深)與 R8 第 5 點(不代為載入樣式).
- 沒有真瀏覽器之測試檔;改動樣式、隱藏或點選之作法時依 R7 第 2 點人工確認.

## 最近一輪:jv1852(2026-12-29)

- 依外審之兩條發現新增 R8.
- 驗證:全套 `npm test` 56 passing、0 failing;與 1.0.60 之產物於無頭瀏覽器對拍,一般頁面除 `hidden` 屬性外相同;iframe、Shadow DOM(有無樣式各一)與啟用 Trusted Types 之頁面以滑鼠點選確認;CSP 不允許行內樣式之頁面以各列左緣確認縮排.
