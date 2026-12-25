---
paths:
  - "src/**/*.{ts,tsx}"
---

# TypeScript và React

## TypeScript 7, chế độ strict

- Không `any`, không `as` để ép cho qua, không `@ts-ignore`, không `!` để bỏ qua `null`. Buộc phải dùng `@ts-expect-error` thì kèm một dòng lý do.
- `noUnusedLocals` và `noUnusedParameters` đang bật: biến thừa là lỗi build. Xoá đi.
- Kiểu dùng chung nằm ở `src/types.ts` và phải khớp `data/SCHEMA.md`. Import kiểu bằng `import type`.
- Trường có thể `null` trong dữ liệu (`hours`, `open`, `cost`, `address`, `tips`, `months`) phải được xử lý ở mọi chỗ dùng.
- Viết theo kiểu của code đang có: thụt 2 dấu cách, nháy đơn, không dấu chấm phẩy, import không kèm đuôi file.
- Sửa xong chạy `npx tsc --noEmit` trước khi báo.

## React 19

- Component là hàm, props có kiểu rõ ràng. Không `React.FC`. Không cần `forwardRef`: React 19 nhận `ref` như một prop.
- Không định nghĩa component bên trong component khác.
- Thứ gì tính được từ props và state thì tính lúc render, không cất vào state rồi đồng bộ bằng `useEffect`. Việc do người dùng bấm thì làm trong hàm xử lý sự kiện.
- `useEffect` chỉ để đồng bộ với thứ nằm ngoài React (bản đồ Leaflet, kết nối mạng, đồng hồ) và luôn có hàm dọn dẹp.
- Render có điều kiện với số: viết `count > 0 ? ... : null`, không viết `count && ...`.
- React Compiler chưa bật. `memo`, `useMemo`, `useCallback` chỉ thêm khi đã đo thấy chậm.
- Skill `vercel-react-best-practices` có phần lớn viết cho Next.js; bỏ qua nhóm `server-*` và hydration (ghi chú ở cuối `SKILL.md` của skill đó).

## Trạng thái và lưu trữ

- Trạng thái dùng chung: `zustand`. Lấy đúng lát cần dùng bằng selector; selector trả về object hay mảng mới thì bọc `useShallow` (từ `zustand/react/shallow`).
- Dữ liệu cá nhân (nơi ở, hộ chiếu, kèo đã lưu) chỉ nằm trên máy người dùng, qua `idb-keyval`. Mọi lần đọc ghi bọc `try/catch`: chế độ ẩn danh và máy hết chỗ đều làm nó hỏng. Dữ liệu lưu kèm số phiên bản để sau này đổi cấu trúc được.
- Không gửi dữ liệu cá nhân đi đâu. Không thêm theo dõi hay thống kê.

## Định tuyến và đường dẫn

- `HashRouter` của `react-router-dom`. Không dùng `BrowserRouter`: GitHub Pages không viết lại đường dẫn được.
- Tài nguyên tĩnh: import qua Vite, hoặc ghép từ `import.meta.env.BASE_URL`. Không viết đường dẫn tuyệt đối kiểu `/data/...`.

## Logic thuần

- Phần tính toán (thời gian, khoảng cách, chấm điểm, thời tiết) là hàm thuần: nhận `now`, dữ liệu và hạt giống ngẫu nhiên qua tham số. Không tự gọi `Date.now()`, `Math.random()`, `fetch` hay kho lưu trữ ở bên trong. Nhờ vậy mới test được ở môi trường `node`.
- Thời gian là epoch mili giây. Tiền là nghìn đồng. Quãng đường là km. Đổi sang chữ ở tầng hiển thị bằng hàm dùng chung, theo mục "Giọng chữ" của `docs/DESIGN.md`.
- Gọi mạng (Open-Meteo, kênh phòng chơi chung) luôn có giới hạn thời gian chờ. Hỏng là chuyện bình thường khi đi đường: trả về "chưa có" để giao diện hiện đúng trạng thái, không ném lỗi làm trắng trang.

## Thư viện

- `motion`: nhập từ `motion/react`.
- `lucide-react`: nhập có tên (`import { MapPin } from 'lucide-react'`), không nhập đường dẫn sâu.
- `leaflet` nặng: trang có bản đồ nên tải lười bằng `React.lazy` và `import()`. Nhớ nhập `leaflet/dist/leaflet.css`.
- Phông: nhập từng độ đậm cần dùng từ `@fontsource/be-vietnam-pro` (ví dụ `@fontsource/be-vietnam-pro/400.css`).
- Thư viện đều là bản rất mới. Không chắc API thì đọc file `.d.ts` trong `node_modules`, đừng viết theo trí nhớ.
