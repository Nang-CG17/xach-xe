# Bộ khung làm việc cho Claude Code trong dự án Xách Xe

Dựng ngày 25/12/2026, trên Claude Code 2.1.358. File này ghi lại: đã cài gì và lấy từ đâu, đã tự viết gì, gỡ từng thứ thế nào, và những thứ mới chỉ đề xuất.

## 1. Trạng thái

| Thứ | Trạng thái |
| --- | --- |
| 8 skill tải về trong `.claude/skills/` | Đã cài |
| Skill `soat-man-hinh`, subagent `soat-giao-dien`, `.claude/launch.json` | Đã viết |
| `docs/DESIGN.md`, `docs/SETUP-CLAUDE.md` | Đã viết |
| `.gitignore` | Đã sửa phần `.claude` |
| `CLAUDE.md` ở gốc dự án | Đã viết |
| `.claude/rules/` (4 file: `giao-dien.md`, `react-typescript.md`, `du-lieu.md`, `kiem-thu.md`) | Đã viết |

`CLAUDE.md`, rule và subagent được nạp lúc **mở session**, nên session đang chạy dở phải mở lại mới thấy. Skill thì Claude Code tự phát hiện khi file thay đổi; nếu chưa thấy thì gõ `/reload-skills`.

## 2. Skill đã cài từ bên ngoài

Tất cả nằm trong `.claude/skills/<tên>/`, chỉ ở cấp dự án, không cài gì vào thư mục toàn cục. Ngày tải của cả 8 skill: **25/12/2026**. Mỗi skill lấy ở đúng một commit ghi dưới đây, không lấy theo nhánh.

| Skill | Nguồn | Commit | Giấy phép | Sửa so với bản gốc |
| --- | --- | --- | --- | --- |
| `frontend-design` | `anthropics/skills`, thư mục `skills/frontend-design` | `719bc4d770751e89b8937629f83a2f87bcdef070` | Apache-2.0 (file `LICENSE.txt` đi kèm skill) | Không |
| `mobile-native` | `emilkowalski/skills`, `skills/mobile-native` | `82d613b20ae1ef6e8c1951232d8f8edabf784f95` | MIT | Không sửa nội dung. Thêm file `LICENSE` chép từ gốc repo |
| `gestures` | `emilkowalski/skills`, `skills/gestures` | như trên | MIT | Không sửa nội dung. Thêm `LICENSE` |
| `animate` | `emilkowalski/skills`, `skills/animate` | như trên | MIT | Không sửa nội dung. Thêm `LICENSE` |
| `web-design-guidelines` | `vercel-labs/agent-skills`, `skills/web-design-guidelines` | `18e8440f8e9eebe072fe1617bf19af957e942a97` | MIT theo README của repo (xem lưu ý 1) | Không |
| `vercel-react-best-practices` | `vercel-labs/agent-skills`, `skills/react-best-practices` | như trên | MIT (ghi trong frontmatter của `SKILL.md` và README của repo; xem lưu ý 1) | Có, xem dưới |
| `accessibility` | `addyosmani/web-quality-skills`, `skills/accessibility` | `afa8da942115f2961fdbfa80807ea0b232ff6c00` | MIT | Có, xem dưới. Thêm `LICENSE` |
| `vitest` | `antfu/skills`, `skills/vitest` | `33347c73b1227a4e15ee653fc4d617ac2e820b86` | MIT | Không sửa nội dung. Thêm `LICENSE.md` |

Xem bản gốc: `https://github.com/<chủ>/<repo>/tree/<commit>/<thư mục>`.

Các chỗ có sửa:

- **`vercel-react-best-practices`**
  - Thư mục đặt theo trường `name` trong `SKILL.md` (bản gốc tên thư mục là `react-best-practices`).
  - Không chép `REFERENCE.md` (108KB, là bản gộp của chính các file trong `rules/`), `README.md`, `metadata.json`, `rules/_template.md` (dành cho người đóng góp vào repo gốc).
  - Trong `SKILL.md`: thay mục cuối "Full Compiled Document" (trỏ tới `REFERENCE.md` đã bỏ) bằng mục "Ghi chú dự án Xách Xe", nói rõ app là Vite SPA nên bỏ qua nhóm `server-*`, hydration và các chỗ riêng của Next.js.
  - 70 file quy tắc trong `rules/` và `rules/_sections.md` giữ nguyên.
- **`accessibility`**
  - Trong `SKILL.md`, sau khối lệnh ở mục "Automated testing": thêm một ghi chú dặn không tự chạy `npm install -g` hay `npx` tải công cụ khi chưa được đồng ý.
  - Hai file trong `references/` giữ nguyên.

Mọi đoạn thêm vào đều có dòng "Ghi chú dự án Xách Xe (thêm vào, không có trong bản gốc)" để phân biệt.

Lưu ý:

1. Repo `vercel-labs/agent-skills` không có file LICENSE ở gốc; README của repo ghi giấy phép MIT. Vì vậy hai skill của Vercel không kèm được văn bản giấy phép. Nếu muốn chắc tuyệt đối trước khi công khai repo thì đây là chỗ nên xem lại.
2. Skill `vitest` được tác giả sinh ra từ tài liệu của Vitest (`GENERATION.md` trong skill ghi nguồn và ngày sinh 23/10/2026), dựa trên Vitest 5.1.0-beta.1. Dự án đang dùng Vitest 5.1.2.
3. `web-design-guidelines` đóng gói sẵn bộ quy tắc trong `references/command.md` (lấy từ `vercel-labs/web-interface-guidelines` ở commit `434b7f9`) và dặn không tải quy tắc từ mạng khi chạy.

### Đã soát an toàn thế nào

Nội dung tải về là chỉ dẫn mà Claude sẽ làm theo, nên được coi là dữ liệu chưa tin được cho tới khi đọc xong.

- Tải gói nén của từng repo ở đúng commit vào thư mục tạm ngoài dự án, chỉ giải nén 8 thư mục skill cần dùng.
- **Đọc hết từng file trước khi chép**: 8 file `SKILL.md` và tài liệu đi kèm, 70 quy tắc React, 19 file tham chiếu Vitest, 2 file tham chiếu tiếp cận, file công thức của `animate`.
- Không có script, file chạy được, file nhị phân hay liên kết tượng trưng nào trong phần được chép. Toàn bộ là Markdown và văn bản giấy phép.
- Quét ký tự ẩn (ký tự không độ rộng, ký tự đổi hướng chữ): không có.
- Tìm các mẫu đáng ngờ (tải rồi chạy từ mạng, gửi dữ liệu ra ngoài, đòi nới quyền, tắt kiểm tra, đọc file bí mật): chỉ gặp trong ví dụ code minh hoạ.
- Không chạy script cài đặt nào của các repo. Không cài MCP server, không thêm hook, không sửa quyền.

Những điều nhận thấy khi đọc, không phải vấn đề an toàn nhưng nên biết:

- Ba skill của Emil Kowalski có đoạn "Initial Response" (tự giới thiệu một câu khi gọi skill mà không kèm yêu cầu) và một dòng link tới trang tài liệu của tác giả ở cuối. Giữ nguyên.
- Ba skill đó nhắc tới các skill anh em không cài: `pick-ui-library`, `choreograph`, `review-animations`, `animation-performance`, `animate-expo`. Claude sẽ không tìm thấy và bỏ qua. Không tự tải thêm.
- `mobile-native` yêu cầu thử trên điện thoại thật. Claude không làm được việc này; phải báo là cần người thử.
- `web-design-guidelines` có quy tắc viết cho tiếng Anh (Title Case, dấu câu) và cho Next.js. `docs/DESIGN.md` được ưu tiên hơn.
- `gestures` và `animate` gợi ý một số thư viện (Base UI, Vaul, Sonner). Chỉ là gợi ý; thêm thư viện vẫn phải nêu lý do.
- Mục "Updating the Guidelines" trong `web-design-guidelines/SKILL.md` có một lệnh `curl` dành cho người bảo trì skill. Đừng chạy; muốn cập nhật thì làm theo mục 7.
- Vài file tham chiếu của `vitest` có lệnh cài gói (`npm i -D jsdom`...). Đó là tài liệu, không phải việc cần làm.

## 3. Thứ đã tự viết

| File | Để làm gì |
| --- | --- |
| `CLAUDE.md` | Sản phẩm trong hai câu, lệnh chạy, 7 luật cứng, điều dễ sai, chỗ tìm tài liệu. 40 dòng |
| `.claude/rules/giao-dien.md` | Tự nạp khi mở `src/**/*.tsx`, `src/**/*.css`, `index.html` |
| `.claude/rules/react-typescript.md` | Tự nạp khi mở `src/**/*.{ts,tsx}` |
| `.claude/rules/du-lieu.md` | Tự nạp khi mở `data/**`, `public/data/**`, `scripts/**`, `src/data/**`, `src/types.ts` |
| `.claude/rules/kiem-thu.md` | Tự nạp khi mở `src/**/*.test.ts`, `src/**/*.test.tsx`, `vite.config.ts` |
| `docs/DESIGN.md` | Nguyên tắc, khung và vùng chạm, thang chữ, khoảng cách, màu sáng/tối (đề xuất), chuyển động, mẫu trạng thái màn hình, giọng chữ, checklist 31 mục |
| `.claude/skills/soat-man-hinh/SKILL.md` | Lệnh `/soat-man-hinh`: mở app ở 375×812, nhìn, đo, bấm thử, báo cáo theo checklist của `docs/DESIGN.md` |
| `.claude/agents/soat-giao-dien.md` | Subagent soát giao diện. Nạp sẵn skill trên. Bị gỡ công cụ `Edit`, `Write`, `NotebookEdit` nên chỉ báo lỗi, không sửa |
| `.claude/launch.json` | Hai cấu hình xem trước cho app Claude trên máy tính: `xach-xe-dev` (cổng 5173) và `xach-xe-preview` (cổng 4173, cần `npm run build` trước) |
| `.gitignore` | Dòng `.claude` đổi thành ba dòng `.claude/settings.local.json`, `.claude/worktrees/`, `.claude/agent-memory-local/`. Nhờ vậy skill, subagent, rule được đưa lên repo; file cài đặt cá nhân thì không |

Những gì đã kiểm tra:

- `claude plugin validate` chạy trên `.claude/skills`, `.claude/agents` và cả `.claude`: đều qua.
- Tự kiểm thêm frontmatter của 9 skill và subagent (dòng đầu là `---`, có `name` và `description`, mô tả dưới 1.536 ký tự, không có ký tự làm hỏng YAML), `launch.json` đọc được, đoạn đo JavaScript trong `soat-man-hinh` đúng cú pháp.
- Bảng màu trong `docs/DESIGN.md`: độ tương phản được tính bằng công thức WCAG, không ước chừng. Mẫu khai báo token đã biên dịch thử bằng Tailwind 4.3.5 đang cài trong dự án.
- Các API mà rule, skill và `launch.json` nhắc tới (`useEffectEvent` và `Activity` của React 19, `motion/react`, `zustand/react/shallow`, `lucide-react` khai `sideEffects: false`, cờ `--port` và `--strictPort` của Vite 8) đã đối chiếu với bản đang cài trong `node_modules`. `npx tsc --noEmit` chạy qua, không lỗi.

Những gì **chưa** kiểm tra được:

- Claude Code đã nhận ra cả 9 skill (tên và mô tả hiện trong danh sách skill của session dựng bộ khung), nhưng chưa skill nào được gọi chạy thật.
- Chưa có session mới nào nạp `CLAUDE.md`, rule và subagent, nên chưa thấy tận mắt rule tự nạp đúng theo `paths` hay subagent chạy được.
- `soat-man-hinh`, `soat-giao-dien` và `launch.json` chưa chạy thử lần nào vì app chưa có `src/main.tsx`. Lần đầu dùng có thể phải chỉnh.
- Chưa chạy `npm test` và `npm run build` (chưa có test, chưa có điểm vào của app).

## 4. Cách gỡ

Gỡ thứ nào thì xoá đúng thứ đó, không ảnh hưởng thứ khác.

| Muốn gỡ | Làm |
| --- | --- |
| Một skill | Xoá thư mục `.claude/skills/<tên>/` |
| Toàn bộ skill tải về | Xoá 8 thư mục liệt kê ở mục 2, giữ lại `soat-man-hinh` |
| Subagent soát giao diện | Xoá `.claude/agents/soat-giao-dien.md` |
| Lệnh soát màn hình | Xoá `.claude/skills/soat-man-hinh/`. Subagent đang nạp sẵn skill này nên gỡ luôn dòng `skills:` trong file subagent |
| Một rule | Xoá file tương ứng trong `.claude/rules/` |
| Cấu hình xem trước | Xoá `.claude/launch.json` |
| Chuẩn giao diện | Xoá `docs/DESIGN.md`, rồi bỏ các chỗ nhắc tới nó trong `CLAUDE.md`, `giao-dien.md`, `soat-man-hinh`, `soat-giao-dien` |
| Không đưa `.claude` lên repo nữa | Trong `.gitignore`, thay ba dòng `.claude/...` bằng một dòng `.claude` |
| Tất cả | Xoá `CLAUDE.md`, `.claude/skills/`, `.claude/agents/`, `.claude/rules/`, `.claude/launch.json`, `docs/DESIGN.md`, `docs/SETUP-CLAUDE.md`. **Không xoá `.claude/settings.local.json`** (không thuộc bộ khung này) |

Session đang mở cần `/reload-skills` hoặc mở lại để thấy thay đổi.

## 5. Đề xuất chưa cài

Chưa cài cái nào dưới đây. Session lên plan quyết.

| Công cụ | Để làm gì | Ghi chú |
| --- | --- | --- |
| Biome, hoặc ESLint kèm Prettier | Lint và format | Biome là một gói, nhanh, đủ cho dự án nhỏ. ESLint có thêm `eslint-plugin-react-hooks` bắt lỗi dùng hook sai. Chọn một trong hai hướng |
| Playwright | Test đầu cuối và chụp màn hình ở 375px tự động, kể cả trên máy chạy CI | Nặng (tải trình duyệt). Trước mắt `soat-man-hinh` dùng trình duyệt có sẵn của Claude |
| `happy-dom` hoặc `jsdom`, kèm `@testing-library/react` | Test component | Hiện Vitest chạy môi trường `node` và chỉ lấy `*.test.ts` |
| Lighthouse hoặc axe | Soát tiếp cận tự động | Skill `accessibility` có nhắc. Chạy bằng `npx` là tải gói về, nên cần đồng ý trước |
| Hook `PostToolUse` chạy `tsc --noEmit` sau khi sửa file | Bắt lỗi kiểu ngay lúc viết | `tsc --noEmit` trên dự án hiện chạy dưới 1 giây. Là hook nên phải do chủ dự án tự thêm |
| Chrome DevTools MCP | Cho Claude đo hiệu năng, giả lập mạng chậm và mất mạng | Là MCP server nên phải do chủ dự án tự thêm |
| `/run-skill-generator` | Lệnh có sẵn của Claude Code, sinh skill mô tả cách chạy và kiểm tra app | Chạy sau khi app lên được khung, để `/run` và `/verify` biết cách làm với dự án này |

Chưa viết skill tên `verify` cho dự án: Claude Code tự chạy skill tên đó trước mỗi commit, mà app chưa chạy được thì nó chỉ gây nhiễu.

## 6. Ứng viên đã xem và loại

| Ứng viên | Vì sao loại |
| --- | --- |
| `impeccable` | Tải file chạy được về máy, thêm hook, có gọi mạng lấy danh mục. Trái yêu cầu an toàn |
| `anthropics/skills`: `webapp-testing` | Cần cài Playwright bản Python |
| `obra/superpowers` (verification, TDD, writing-plans) | Trùng với luật cứng trong `CLAUDE.md` và các skill toàn cục đang có |
| Vercel `composition-patterns` | Dành cho thư viện component lớn, quá mức với app này |
| Vercel `writing-guidelines` | Mỗi lần chạy lại tải quy tắc từ mạng |
| Addy Osmani `performance`, `core-web-vitals` | Thiên về máy chủ và CDN; app này là trang tĩnh |
| Skill cộng đồng cho Tailwind 4, PWA, Leaflet, zustand | Tác giả ít người biết, ít người dùng, vài cái gắn chặt với shadcn. Thay bằng rule tự viết, đối chiếu với `node_modules` |
| `ibelick/ui-skills` | Nay chỉ phát hành qua công cụ dòng lệnh và MCP riêng, không còn file skill để đọc soát |
| `break-ui` (Emil Kowalski), `vite` (antfu) | Đã đưa vào danh sách tuỳ chọn khi trình duyệt, không được chọn |

Skill toàn cục đang có trên máy (`debug-issue`, `explore-codebase`, `find-skills`, `refactor-safely`, `review-changes`, `security-audit`, `reverse-engineer-anything`) không bị cài trùng.

## 7. Cập nhật một skill về sau

1. Tải bản mới của repo ở một commit cụ thể vào thư mục tạm ngoài dự án. Không chạy script cài đặt của repo.
2. So với bản đang có (`diff -r`) và **đọc hết phần thay đổi**, kể cả file mới.
3. Chép vào `.claude/skills/<tên>/`, áp lại các chỗ sửa ghi ở mục 2.
4. Sửa commit và ngày tải trong bảng mục 2.
