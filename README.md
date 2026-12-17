# 竹里手作麻糬｜一頁式品牌官網（作品集示範）

> **本網站為網站設計作品集示範。** 品牌「竹里手作麻糬」、商品、價格、訂購規則與聯絡資料皆為虛構，非真實營業店家。

線上展示：https://keeseela.github.io/mochi-site/

| 電腦版 | 手機版 |
|---|---|
| ![電腦版首屏](screenshots/desktop.jpg) | ![手機版首屏](screenshots/mobile.jpg) |

## 功能
- 響應式版面：支援 320px 以上的手機、平板、電腦；手機有漢堡選單與底部快速行動條。
- 6 款口味＋3 款禮盒，直接在商品卡片用「＋／－」選盒數。
- **訂購試算器**：即時計算小計、運費（滿 NT$ 1,500 免運、自取免運）、免運差額提示；檢查取貨日下限（一般 3 天、禮盒 7 天、自取避開公休日）與手機格式。
- 產生 **LINE 預訂訊息** 並一鍵複製，顧客貼到官方 LINE 即可下單；不需要後端、不收集任何個資。
- 無障礙：鍵盤可完整操作、表單錯誤有文字說明與焦點引導、金額變動會通知螢幕閱讀器、色彩對比符合 WCAG AA。
- 關閉 JavaScript 時仍可瀏覽全部商品與資訊。

## 技術
- 原生 HTML／CSS／JavaScript，不需要建置工具或框架，任何靜態主機都能放（GitHub Pages、Netlify、一般虛擬主機）。
- 圖片為 WebP，每張 150 KB 以內，非首屏圖片延遲載入。
- 試算邏輯寫成純函式，另有 19 項自動化測試（不在此公開版本內）。

## 修改方式（套用到其他店家）
| 要改的東西 | 位置 |
|---|---|
| 品牌色、字型 | `assets/css/style.css` 最上方的變數 |
| 文案、商品、價格 | `index.html`（商品卡片的 `data-name`、`data-price` 決定試算金額） |
| 運費與免運門檻 | `assets/js/main.js` 最上方的 `FREE_SHIPPING_THRESHOLD`、`DELIVERY_FEE` |
| 預訂天數、公休日 | `assets/js/main.js` 的 `getMinDate`、`dateError` |
| 照片 | 替換 `assets/images/` 內同檔名的 WebP（主視覺 1600×900，其他 800×600） |

## 部署
推到 GitHub 後，在 repository 的 **Settings → Pages** 選擇 `main` 分支根目錄即可。換網址時記得同步修改 `index.html` 的 `og:url`、`canonical`、`og:image` 與 `404.html` 的路徑。

## 素材來源
- 照片：以 AI（OpenAI GPT 影像生成）製作的示意圖，非真實商品照片。
- 標題字型：[霞鶩文楷 TC（LXGW WenKai TC）](https://github.com/lxgw/LxgwWenkaiTC)，SIL Open Font License，經 Google Fonts 載入。
- 圖示：自行繪製的 SVG。
