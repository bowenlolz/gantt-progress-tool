# 工程進度表（甘特圖與 S 曲線）

類似 Microsoft Project 的工程預定進度表工具，單一網頁、不需安裝，資料存在自己的瀏覽器裡。

線上使用：<https://bowenlolz.github.io/gantt-progress-tool/>

## 功能

- **工項表**：項次、工項（可升降階成摘要列）、工期、權重%、金額、開始日期、完成日期、前置、完成%、浮時
- **甘特圖**：年／半年／月時間軸、關聯線、里程碑、資料日期線，長條顏色可依要徑、依大項分類或單一顏色
- **要徑**：依前置關係（FS／SS／FF／SF 加延遲天數）自動計算，總浮時為 0 的工項以紅色標示
- **預定進度曲線、實際進度曲線**：下方列出每月單月預定、累計預定、累計實際
- **自動計算**：開始＋工期算完成、開始＋完成算工期、完成＋工期回推開始，三種方式可切換
- **工期管理表**：月曆格式編輯每天計入（1）或不計（0）工期，星期日、假日、審查期等會被跳過；可匯入、匯出 Excel
- **權重計算**：權重＝工項金額 ÷（契約總價 − 稅金），填金額即自動換算
- **匯出**：PNG 圖片、PDF（向量、文字可選取、自動分頁）、Excel（.xlsx，含旬別甘特圖、每月進度、工期管理表、權重計算）
- **存檔／開啟**：整個專案存成 .json，可在其他電腦開啟

## 使用方式

直接開啟上面的網址即可。要在本機使用，下載整個資料夾後用本機網頁伺服器開啟（匯出 PDF 需要讀取 `lib/` 裡的字型，直接點兩下 `index.html` 時 PDF 會改用圖片方式產生）：

```
python -m http.server 8000
```

然後瀏覽 <http://localhost:8000/>。

日期可輸入 `2026/4/30`、民國 `115/4/30`，或只打 `4/30`。前置填項次，例如 `9`、`9+14`、`9SS+5`、`19,23`。

## 資料保存

資料自動存在目前這台電腦的瀏覽器（localStorage），不會上傳到任何伺服器。換電腦或要備份時，請按「存檔」存成 .json，再用「開啟檔案」讀回。

## 檔案

| 檔案 | 說明 |
|---|---|
| `index.html` | 整個工具（HTML、CSS、JavaScript 都在這一個檔） |
| `lib/exceljs.min.js` | [ExcelJS](https://github.com/exceljs/exceljs) 4.4.0，讀寫 .xlsx（MIT） |
| `lib/jspdf.umd.min.js` | [jsPDF](https://github.com/parallax/jsPDF) 2.5.1，產生 PDF（MIT） |
| `lib/svg2pdf.umd.min.js` | [svg2pdf.js](https://github.com/yWorks/svg2pdf.js) 2.2.4，把圖轉成向量 PDF（MIT） |
| `lib/NotoSansTC-*.ttf` | Noto Sans TC 字型，PDF 內嵌中文用（SIL Open Font License，見 `lib/NotoSansTC-OFL.txt`） |

內建的範例工程為虛構資料。
