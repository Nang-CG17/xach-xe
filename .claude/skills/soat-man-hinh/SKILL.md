---
name: soat-man-hinh
description: Soát một màn hình của app Xách Xe ở khổ điện thoại 375×812 theo checklist trong docs/DESIGN.md rồi báo cáo từng mục là đạt, lỗi hay chưa kiểm được, kèm bằng chứng. Dùng sau khi làm xong hoặc sửa một màn hình và trước khi báo là xong, hoặc khi được bảo soát giao diện, kiểm tra màn hình, xem thử trên điện thoại.
argument-hint: "[màn hình cần soát, ví dụ #/kham-pha; bỏ trống là màn hình vừa sửa]"
---

# Soát màn hình

Soát màn hình: $ARGUMENTS

Việc của skill này là **nhìn app đang chạy và báo cáo đúng những gì thấy**. Không sửa code trong lúc soát. Không suy ra kết quả từ việc đọc code.

## 1. Mở app

1. Đọc mục 10 "Checklist tự soát mỗi màn hình" trong `docs/DESIGN.md`. Đó là danh sách phải đi hết.
2. Chạy app:
   - Trong app Claude trên máy tính: mở preview bằng cấu hình `xach-xe-dev` trong `.claude/launch.json`.
   - Trong terminal: chạy `npm run dev` ở nền rồi mở địa chỉ nó in ra bằng công cụ trình duyệt đang có (Claude in Chrome hoặc tương đương).
3. Đặt khổ màn hình **375×812** (chế độ điện thoại).
4. Đi tới màn hình cần soát. App dùng `HashRouter` nên đường dẫn có dạng `#/ten-trang`.

Nếu app không chạy được (chưa có `src/main.tsx`, lỗi biên dịch, không có công cụ trình duyệt): **dừng**, báo đúng lý do và dán thông báo lỗi. Khi đó có thể đọc code để góp ý, nhưng phải ghi rõ ở đầu báo cáo: "Chỉ đọc code, chưa xem trên màn hình", và mọi mục cần nhìn mới biết đều ghi là chưa kiểm được.

## 2. Nhìn và đo

Với màn hình cần soát, lần lượt:

1. Chụp màn hình ở 375×812, chế độ sáng. Nhìn ảnh thật kỹ trước khi kết luận bất cứ điều gì.
2. Đọc console. Lỗi và cảnh báo của React đều ghi lại nguyên văn.
3. Chạy đoạn đo ở mục 3 và đọc kết quả.
4. Bấm qua luồng chính của màn hình như một người dùng: nút chính, quay lại, mở và đóng tấm trượt.
5. Đổi sang chế độ tối, chụp lại.
6. Thu khổ còn 320 rộng, kiểm tra cuộn ngang và vỡ bố cục.
7. Tạo từng trạng thái: rỗng, đang tải, lỗi, mất mạng, dữ liệu thiếu. Dùng tham số dev của app nếu đã có (xem `docs/PLAN.md`), hoặc dữ liệu thử. Mất mạng chỉ thử được trên bản build (`npm run build` rồi `npm run preview`). Trạng thái nào không tạo ra được thì ghi là chưa kiểm được, không đoán.
8. Bật giảm chuyển động nếu công cụ cho phép; không thì đọc code phần chuyển động và ghi rõ là chỉ đọc code.

## 3. Đoạn đo

Chạy trong trang bằng công cụ chạy JavaScript của trình duyệt. Chỉ đọc, không đổi gì trên trang.

```js
(() => {
  const vw = document.documentElement.clientWidth
  const hien = (el) => {
    const r = el.getBoundingClientRect()
    const s = getComputedStyle(el)
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none'
  }
  const ten = (el) =>
    (el.getAttribute('aria-label') || el.innerText || el.getAttribute('title') || el.getAttribute('placeholder') || '').trim().slice(0, 40)
  const kq = {
    kho: [innerWidth, innerHeight],
    cuonNgang: document.documentElement.scrollWidth > vw,
    tranRaNgoai: [],
    vungChamNho: [],
    khongCoTen: [],
    oNhapChuNho: [],
    chuNho: [],
    anhThieuAlt: [],
    loGiaTriTho: [],
    soH1: document.querySelectorAll('h1').length,
  }
  for (const el of document.querySelectorAll('body *')) {
    if (hien(el) && el.getBoundingClientRect().right > vw + 1 && kq.tranRaNgoai.length < 8) {
      kq.tranRaNgoai.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`)
    }
  }
  const bamDuoc = 'a[href], button, [role="button"], [role="tab"], [role="link"], input, select, textarea, summary, [tabindex]:not([tabindex="-1"])'
  for (const el of document.querySelectorAll(bamDuoc)) {
    if (!hien(el)) continue
    const r = el.getBoundingClientRect()
    if (r.width < 48 || r.height < 48) {
      kq.vungChamNho.push(`${el.tagName.toLowerCase()} "${ten(el)}" ${Math.round(r.width)}x${Math.round(r.height)}`)
    }
    const coNhan = ten(el) || (el.labels && el.labels.length) || el.getAttribute('aria-labelledby')
    if (!coNhan) kq.khongCoTen.push(el.outerHTML.slice(0, 80))
    if (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && parseFloat(getComputedStyle(el).fontSize) < 16) {
      kq.oNhapChuNho.push(`${el.tagName.toLowerCase()} "${ten(el)}" ${getComputedStyle(el).fontSize}`)
    }
  }
  const daXem = new Set()
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (w.nextNode()) {
    const chu = w.currentNode.textContent.trim()
    const cha = w.currentNode.parentElement
    if (!chu || !cha || daXem.has(cha) || !hien(cha)) continue
    daXem.add(cha)
    const co = parseFloat(getComputedStyle(cha).fontSize)
    if (co < 13) kq.chuNho.push(`"${chu.slice(0, 30)}" ${co}px`)
  }
  for (const anh of document.images) {
    if (!anh.hasAttribute('alt')) kq.anhThieuAlt.push(anh.currentSrc.slice(-40))
  }
  kq.loGiaTriTho = document.body.innerText.match(/\b(undefined|null|NaN|Invalid Date)\b|\[object Object\]/g) || []
  return kq
})()
```

Cách đọc kết quả:

- `vungChamNho` là danh sách **nghi vấn**. Vùng chạm thật có thể lớn hơn phần tử nhờ đệm của phần tử cha hoặc lớp phủ. Nhìn lại từng cái trước khi ghi là lỗi. Đường link nằm giữa câu văn được miễn.
- `tranRaNgoai` có thể gồm phần tử cố ý nằm ngoài màn hình (tấm trượt đang đóng). Chỉ là lỗi khi `cuonNgang` là `true` hoặc nội dung bị cắt.
- Đoạn đo không thấy được: tương phản màu, dấu tiếng Việt bị cắt, chữ có tự nhiên không, bố cục có cân không. Những thứ đó phải nhìn ảnh chụp.

## 4. Báo cáo

Dùng đúng mẫu này. Mỗi mục của checklist có một dòng, không gộp, không bỏ.

```
Soát màn hình: <tên màn hình> (<đường dẫn>)
Cách soát: <xem trên trình duyệt ở 375×812 | chỉ đọc code, chưa xem trên màn hình>
Kết quả: <số> đạt, <số> lỗi, <số> chưa kiểm được

LỖI (nặng trước)
- [mục 4] Nút "Đổi kèo" vùng chạm 36x36, cần 48x48. Bằng chứng: kết quả đo. File: src/...:<dòng>
- ...

CHƯA KIỂM ĐƯỢC
- [mục 14] Mất mạng: chưa có bản build để thử.
- [mục 29 đến 31] Cần thử trên điện thoại thật.

ĐẠT
- mục 1, 2, 3, ...
```

Quy tắc báo cáo:

- Lỗi nào cũng có bằng chứng: ảnh chụp, số đo, dòng console, hoặc file và dòng.
- Không ghi "đạt" cho mục chưa thật sự nhìn hoặc đo.
- Các mục 29 đến 31 (cầm một tay, đọc dưới nắng, bàn phím và vùng an toàn trên máy thật) luôn là "chưa kiểm được, cần người thử". Công cụ giả lập không thay được điện thoại thật.
- Mức nặng: chặn việc dùng (không bấm được, vỡ bố cục, lộ `null`, lỗi console) xếp trước; lệch chuẩn (cỡ chữ, khoảng cách, giọng chữ) xếp sau.
- Thấy vấn đề nằm ngoài checklist thì ghi vào cuối, dưới mục "NGOÀI CHECKLIST".

Soát xong thì dừng server đã tự bật. Sửa lỗi là bước riêng, làm sau khi đã báo cáo.
