---
paths:
  - "src/**/*.test.ts"
  - "src/**/*.test.tsx"
  - "vite.config.ts"
---

# Kiểm thử

## Chạy

- `npm test` chạy hết một lần. Một file: `npx vitest run src/lib/time.test.ts`. Theo tên: thêm `-t "tên test"`.
- Cấu hình nằm trong `vite.config.ts`, khoá `test`: môi trường `node`, chỉ lấy `src/**/*.test.ts`. File `.test.tsx` hiện **không** được chạy.
- Test component cần môi trường có DOM (`jsdom` hoặc `happy-dom`) và thư viện test cho React. Chưa cài cái nào. Cần thì đề xuất, đừng tự cài. Cho tới lúc đó giao diện được kiểm bằng cách mở app và chạy `/soat-man-hinh`.

## Viết

- File test nằm cạnh file được test: `time.ts` đi với `time.test.ts`. Nhập `describe`, `test`, `expect`, `vi` từ `vitest` (không bật `globals`).
- Tên test bằng tiếng Việt, nói hành vi mong đợi: `test('trời mưa thì kèo đầu không ở ngoài trời', ...)`.
- Test hành vi nhìn từ ngoài, không test chi tiết cài đặt. Ưu tiên chỗ dễ sai mà mắt khó thấy: giờ mở cửa qua đêm (`[18, 2]`), ranh giới các khung giờ, dữ liệu `null`, khoảng cách, chấm điểm, ngưỡng mưa 40%.
- **Không phụ thuộc bên ngoài.** Không gọi mạng thật, không dùng giờ thật, không ngẫu nhiên thật. Truyền `now` và hạt giống qua tham số; hoặc dùng `vi.useFakeTimers()` với `vi.setSystemTime(...)`, và `vi.stubGlobal('fetch', ...)`.
- **Múi giờ.** Code nháp tính giờ theo giờ của máy (`Date#getHours`). Máy dev ở giờ Việt Nam, máy CI thường ở UTC, nên test về giờ có thể qua ở máy này mà hỏng ở máy kia. Ghim múi giờ cho test, và thử lại bằng `TZ=UTC npm test` trước khi tin.

## Vitest 5 khác bản cũ

- `clearMocks` mặc định là `true`: lịch sử gọi của mock bị xoá trước mỗi test.
- `vi.mock` và `vi.hoisted` phải nằm ở đầu file; đặt trong hàm là lỗi.
- Quên `await` trước `resolves`, `rejects`, `expect.poll` làm test hỏng.
- `-t` khớp với tên đầy đủ nối bằng ` > ` (`'time > mở qua đêm'`).
- Chạy trong Claude Code thì Vitest tự chọn kiểu báo cáo gọn, chỉ in test hỏng. Không thấy danh sách test qua là bình thường.
- Chi tiết API: skill `vitest`.

## Kỷ luật

- Test hỏng thì sửa code, hoặc sửa test nếu chính test sai. Không xoá, không `skip`, không nới điều kiện cho qua. Buộc phải `skip` thì ghi lý do và báo.
- Không để lại `test.only`.
- Sửa lỗi thì viết test tái hiện lỗi trước.
- Báo kết quả thật: bao nhiêu test, bao nhiêu hỏng, dán phần lỗi. Chỉ nói "test qua" khi vừa chạy xong và thấy qua.
