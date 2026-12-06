# 04. Kỹ Năng Kỹ Thuật Đã Dùng — Engineering Skills Matrix

> Bản đồ năng lực **Solution Architect & Principal/Senior Full-Stack Engineer** được chứng minh trực tiếp bằng mã nguồn, thuật toán và bài kiểm thử tự động trong kho mã **TVT Studio v18.0** và hệ sinh thái **68 hệ thống trực tuyến** của Trương Văn Tình.
> Concrete engineering competency matrix grounded directly in verified modules, algorithms, and CI contracts inside `tvt-studio`.

---

## 1. Ma Trận Năng Lực Tổng Quan (Executive Skills Matrix)

| Nhóm kỹ năng (Skill Domain) | Cấp độ thực chiến | Bằng chứng mã nguồn trong `tvt-studio` (Codebase Artifact) | Chuẩn kiểm chứng (Verified Benchmark) |
| :--- | :--- | :--- | :--- |
| **Solution & B2B System Architecture** | Principal / Architect | `architectureConfigurator.ts`, `stackBlueprint3d.ts`, `auditToSowBridge.ts` | `1,000–50,000 RPS`, SLA `99.95–99.99%`, bảo toàn tổng milestone `30/40/30` = 0 sai số |
| **Low-Level WebGL2 & GLSL 300 ES PBR** | Senior+ / Graphics | `src/webgl/architectureStackRenderer.ts` (`3,061` dòng, `0` Three.js) | 3 Custom Shaders, Cook-Torrance GGX, 0 PointLights, 60 FPS SwiftShader-safe |
| **Static AST Analysis & FinOps Modeling** | Principal / Backend | `src/engines/structuralArchAuditor.ts` (`505` dòng) | Quote-aware SQL DDL + OpenAPI 3.1 AST parser, 64 KB DoS cap, `NaN`-proof |
| **FinTech Protocol & Cryptography** | Senior+ / FinTech | `vietqr.ts`, `voucher.ts`, `supabase/functions/sepay-webhook/index.ts` | EMVCo NAPAS 247 TLV, CRC16-CCITT (`123456789 -> 29B1`), `timingSafeEqual` |
| **Frontend Performance & Design Systems** | Senior+ / Staff FE | `App.tsx`, `CatalogSection.tsx`, `index.css`, `vite.config.ts` | `React 19`, `Tailwind v4`, `0 B` T=0 delta cho Audit Lab & Docs, 0 overflow `1440/390` |
| **Security Engineering (OWASP & RLS)** | Senior+ / AppSec | `index.html` (CSP), `supabase/schema.sql`, `download-source/index.ts` | 0 `unsafe-eval`, 0 SAST sinks, PostgreSQL RLS, JWT 5-minute signed URLs |
| **Automated QA, Golden Vectors & Fleet CI** | Principal / DevOps | `src/engines/__tests__/*.test.ts` (14 suites), `tests/golden_vectors.json` | `114+` Vitest tests, Playwright dual-viewport QA, quản trị 68 repo live |

---

## 2. Kiến Trúc Hệ Thống & Tư Duy Giải Pháp (Solution Architecture)

- **Phân tách sạch Domain Logic khỏi UI (`src/engines/` vs `src/components/`)**: Toàn bộ `20` module nghiệp vụ (giỏ hàng, khuyến mãi, báo giá, kiểm toán SQL, so sánh hệ thống, mã hóa VietQR, đồng bộ IndexedDB/Cloud) là hàm thuần TypeScript có thể kiểm thử độc lập trong mili-giây mà không cần dựng DOM.
- **Bảo toàn bất biến tài chính (Financial Conservation Invariants)**:
  - Khóa cứng tỷ lệ bản quyền `FULL_SOURCE_MULTIPLIER = 1.3` với làm tròn nhất quán `roundVnd` (bội số `10,000đ`) và `roundUsd`.
  - Mọi phân rã thanh toán `30% / 40% / 30%` trong `estimator.ts`, `architectureConfigurator.ts` và `auditToSowBridge.ts` đảm bảo tổng 3 đợt **luôn bằng chính xác 100%** tổng hợp đồng (`vndSum === totalVnd`, `usdSum === totalUsd`) ở mọi ngưỡng tiền tệ và nhịp Sprint.
  - Khóa idempotency cho voucher (`computeVoucherIdempotencyKey`) và đơn hàng (`idempotency_key UNIQUE` trong PostgreSQL) — trực tiếp áp dụng kinh nghiệm xử lý `5,000+ RPS` chống double-spending voucher thực chiến tại hệ thống `700+` siêu thị Con Cung.
- **Kiến trúc Offline-First lai Cloud (Hybrid Resilience)**: Kết hợp **IndexedDB** (`orderLedger.ts`) để lưu đơn hàng và yêu cầu tư vấn ngay cả khi mất mạng, đồng bộ hai chiều `mergeCloudAndLocalOrders` khi người dùng đăng nhập **Supabase Auth** (Email OTP / OAuth Google, Facebook, LinkedIn) và đồng bộ đa tab qua BroadcastChannel.

---

## 3. Đồ Họa 3D Tầng Thấp & Toán Học GPU (Graphics & 3D Mathematics)

- **Tự xây dựng động cơ WebGL2 từ đầu (Zero External 3D Deps)**: Tự viết toàn bộ pipeline khởi tạo context, biên dịch shader, quản lý VAO/VBO/IBO, sinh procedural PBR textures và ma trận phép chiếu mà không cần `three` hay bất kỳ wrapper nào.
- **Quản trị bộ nhớ Zero-Allocation cho vòng lặp `rAF`**: Cấp phát sẵn các `Float32Array(16)` tái sử dụng để nhân ma trận `mat4MultiplyInto`, tạo camera `mat4LookAtInto` và phép xoay Euler `mat4TransformEulerInto`, tránh GC spike ở tốc độ 60 FPS.
- **Kỹ thuật Shader Vật Lý (Cook-Torrance GGX PBR)**: Tính toán phản xạ Fresnel, phân bố vi bề mặt GGX, độ nhám kim loại titanium/đồng đỏ, hiệu ứng kính sapphire hai pass (opaque pass trước, depthMask=false glass pass sau) và xung photon Gaussian additive.
- **Tương tác Raycast & Điều tiết GPU thời gian thực**: Nghịch đảo ma trận 4x4 (`mat4Invert`) để chiếu tia chuột 2D thành tia không gian 3D chọn đúng tầng `T1..T5`, đồng thời dùng `gl.fenceSync`, `IntersectionObserver`, `ResizeObserver`, Adaptive DPR (`1.5 -> 0.72`) và event bus `tvt:pause-bg-webgl`.

---

## 4. Phân Tích Tĩnh (AST Parsing) & Giao Thức Thanh Toán FinTech

### Bộ phân tích SQL DDL & OpenAPI 3.1 (`structuralArchAuditor.ts`)
- Viết bộ quét dấu ngoặc cân bằng nhận biết chuỗi trích dẫn SQL (`findMatchingCloseParen`, hỗ trợ escape nháy đơn `''` như `DEFAULT 'USD,EUR (spot) ''escaped'''`) giúp tách cột và ràng buộc chính xác mà không gãy trước dấu phẩy hoặc ngoặc nằm trong chuỗi mặc định.
- Nhận diện ràng buộc `UNIQUE` nội dòng và cấp bảng để tránh cảnh báo giả "unindexed FK" khi cột khóa ngoại đã có unique index hậu thuẫn.
- Áp dụng phòng thủ biên dữ liệu (`MAX_AUDIT_CHARS = 65_536`, `clampFinite` chặn `NaN`, `Infinity`, giá trị âm) **trước** khi tính toán FinOps để công thức hạ tầng không bao giờ bị nhiễm `NaN`.

### Chuẩn thanh toán EMVCo NAPAS 247 VietQR (`vietqr.ts` & `sepay-webhook`)
- Triển khai chuẩn **TLV Encoding** (`encodeTlv`) và hàm kiểm tổng bit-level **ISO-IEC 13239 CRC16-CCITT** (đa thức `0x1021`, khởi tạo `0xFFFF`), đối khớp chính xác vector chuẩn quốc tế `123456789 -> 29B1`.
- Xử lý thực tế ngân hàng Việt Nam hay cắt dấu gạch ngang trong nội dung chuyển khoản bằng `formatBankSafeMemo` (`TVT-ORD-4821 -> TVTORD4821`) và biểu thức đối soát ngược `extractNormalizedOrderCode`.
- Bảo mật webhook thanh toán bằng so sánh hằng thời gian `timingSafeEqual` chống timing attack và bảng log `tvt_payment_webhooks` khóa `provider_tx_id UNIQUE` chống xử lý trùng webhook.

---

## 5. Kỹ Thuật Hiệu Năng, Thiết Kế Hệ Thống & Bảo Mật Ứng Dụng

- **Tư duy Design System 2 chủ đề không phụ thuộc thư viện nặng**: Thiết kế hệ thống token CSS (`--bg-canvas`, `--bg-surface`, `--ink-primary`, `--accent`, `--cyan`, `--emerald`) hỗ trợ cả **Obsidian Dark** và **Warm Paper Light** với độ tương phản rõ ràng, kèm stylesheet `@media print` xuất tài liệu A4 thương mại chuyên nghiệp.
- **Kỹ thuật Render thuần React JSX an toàn tuyệt đối**: Trình đọc tài liệu `ProjectDocsDrawer.tsx` tự phân tích Markdown (headings, bảng, code fence, danh sách, inline code, bold/italic, link có kiểm duyệt giao thức) thành cây React JSX chuẩn — **không dùng bất kỳ HTML injection nào**, sạch 100% trước kiểm tra SAST.
- **Trải nghiệm bàn phím & Tiếp cận (Accessibility)**: Guard chặn xung đột phím tắt trong ô nhập liệu (`isEditableTarget`), hỗ trợ tìm kiếm không dấu tiếng Việt chuẩn Unicode NFD (`normalizeSearchText`), điều hướng vòng tròn (`stepSelectionIndex`), `aria-modal`, `role="tablist"`, và `@media (prefers-reduced-motion: reduce)`.

---

## 6. Kiểm Thử Tự Động, Golden Vectors & Quản Trị Hệ Sinh Thái 68 Repos

- **Chiến lược kiểm thử Golden-Vector (`tests/golden_vectors.json`)**: Khóa cứng các hằng số kinh tế (giá bản quyền, trần chiết khấu voucher, payload EMVCo + CRC16, báo giá 4 preset 3D, hợp đồng 65 tệp ảnh WebP `> 10 kB`).
- **Kiểm thử hợp đồng kiến trúc (Architecture Fitness Functions)**: Các bài test Vitest tự động quét toàn bộ mã nguồn để bảo vệ:
  1. `0` UI emojis và `0` dingbats trên toàn bộ `.ts`, `.tsx`, `.css`, `index.html`, và `docs/*.md`.
  2. `0` SAST anti-patterns và `0` `unsafe-eval` trong CSP.
  3. `0` `backdrop-blur` đè lên WebGL2 canvas hay modal đọc tài liệu.
  4. Thứ tự ưu tiên `manualChunks` trong `vite.config.ts` và tính lazy-loading của các phân khu nặng.
- **Zero-Proxy E2E Visual QA**: Kiểm chứng thực thi trực tiếp trên Chromium headless (Playwright + SwiftShader) ở cả 2 khung hình `1440x900` (Desktop) và `390x844` (Mobile) với tiêu chuẩn `0` lỗi console, `0` lỗi pageerror, `0px` tràn ngang, và nghiệm thu ảnh chụp màn hình trực tiếp trước khi bàn giao.
