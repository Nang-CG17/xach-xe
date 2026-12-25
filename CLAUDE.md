# Xách Xe

Web app gợi ý chỗ đi chơi cuối tuần cho người ở TP.HCM đi xe máy: chọn vài thứ là ra 3 "kèo" kèm lịch trình, thời tiết và đường đi. Chạy hoàn toàn trên trình duyệt (không đăng nhập, không backend), ưu tiên điện thoại, giao diện tiếng Việt, đăng bằng GitHub Pages từ một repo công khai.

## Lệnh

- `npm run dev`: chạy app bằng Vite (cổng 5173).
- `npm run build`: `tsc -b` rồi `vite build`. Lỗi kiểu là build hỏng.
- `npm run preview`: xem bản build. PWA và chế độ mất mạng chỉ thử được ở đây, không thử được ở `dev`.
- `npm test`: Vitest chạy một lần. Một file: `npx vitest run src/lib/time.test.ts`.
- `npx tsc --noEmit`: chỉ kiểm tra kiểu, nhanh.
- `npm run typecheck`, `npm run lint`: kiểm tra kiểu và Biome. `npm run format`: tự sửa format.
- `npm run check:privacy`: quét email, đường dẫn máy, từ riêng trong file và lịch sử commit. Chạy trước mỗi lần đẩy.
- CI (`.github/workflows/deploy.yml`) chạy hết các lệnh trên rồi mới đưa lên Pages.

## Luật cứng

1. **Plan được duyệt rồi mới code.** Việc mới thì tóm tắt yêu cầu, đưa plan, chờ duyệt. Được "toàn quyền" vẫn vậy. Plan hiện hành: `docs/PLAN.md`.
2. **Chưa chạy thử thì không được báo là xong.** Logic: test qua. Giao diện: mở app lên xem ở khổ điện thoại 375×812 rồi soát bằng `/soat-man-hinh` (hoặc giao subagent `soat-giao-dien`). Đọc code không tính là đã thử.
3. **Báo cáo trung thực.** Cái gì chưa làm, chưa kiểm tra, hoặc không kiểm tra được (ví dụ trên điện thoại thật) thì nói rõ. Test hỏng thì dán kết quả, không sửa test cho qua.
4. **Chỉ commit khi được bảo.** Repo công khai: không đưa tên, email, địa chỉ nhà hay thông tin cá nhân vào code, dữ liệu, tài liệu, commit. Trước khi commit hay push, đọc mục riêng tư trong `docs/PLAN.md`.
5. **Chữ trên giao diện là tiếng Việt tự nhiên, thân mật.** Không dịch máy, không để lộ `null`, `undefined`, mã lỗi. Giọng chữ: `docs/DESIGN.md`.
6. **Không thêm thư viện khi chưa nêu lý do** và chưa được đồng ý. Kể cả công cụ dev, lệnh `npx` tải gói mới về, cài toàn cục.
7. **Dữ liệu địa điểm theo `data/SCHEMA.md`.** Không bịa, thiếu thì `null`. Toạ độ chỉ là ước lượng nên dẫn đường bằng tên và địa chỉ, không bằng toạ độ.

## Điều dễ sai trong dự án này

- Thư viện đều là bản rất mới: Vite 8, React 19, TypeScript 7, Tailwind 4, Vitest 5, vite-plugin-pwa 2, react-router 7, motion 15. Đừng viết theo trí nhớ về bản cũ; xem kiểu và mã trong `node_modules` hoặc tài liệu chính thức trước.
- Tailwind 4 chạy qua plugin `@tailwindcss/vite`, cấu hình bằng CSS (`@import "tailwindcss"` và `@theme`). Không có `tailwind.config.js`, đừng tạo.
- App nằm trong thư mục con trên GitHub Pages nên dùng `base: './'` và `HashRouter`. Đường dẫn tài nguyên phải tương đối, không bắt đầu bằng `/`.
- Không có server: mọi dữ liệu cá nhân nằm trên trình duyệt. Không thêm theo dõi hay thống kê.
- Code trong `src/lib/` là bản nháp, biên dịch được nhưng chưa từng chạy và chưa có test. Đừng coi nó là đúng.
- Vitest đang đặt `environment: 'node'` và chỉ lấy `src/**/*.test.ts`. Phần logic nên là hàm thuần, không đụng DOM, để test được ở môi trường này.

## Tìm đường trong repo

- `docs/PLAN.md`: plan và tiến độ. `docs/xach-xe-tom-tat.html`: tóm tắt sản phẩm (chỉ đọc).
- `docs/DESIGN.md`: chuẩn giao diện, trạng thái màn hình, checklist tự soát. Đọc trước khi làm bất kỳ màn hình nào.
- `data/SCHEMA.md`: định dạng dữ liệu. `src/types.ts` phải khớp với nó.
- `.claude/rules/`: quy ước theo mảng, tự nạp khi mở file liên quan. `.claude/skills/`: skill của dự án. `docs/SETUP-CLAUDE.md`: nguồn gốc từng thứ và cách gỡ.
- Nếu session có công cụ `code-review-graph` thì dùng nó trước Grep/Glob/Read khi tìm hiểu code; đồ thị trống hoặc không có câu trả lời thì mới đọc file.
