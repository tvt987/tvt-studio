# 02. Hướng Dẫn Sử Dụng — TVT Studio v18.0 / Interactive User Guide

> Tài liệu hướng dẫn thao tác từng bước trên toàn bộ các phân khu tương tác của **TVT Studio v18.0** (Desktop `1440x900` và Mobile `390x844`).
> Step-by-step interactive walkthrough covering every stage, tool, keyboard shortcut, and procurement workflow in **TVT Studio v18.0**.

---

## 1. Điều Hướng Thanh Header & Bộ Chuyển Ngữ Cảnh (Top Navigation & Context Controls)

Thanh điều hướng cố định (`Navbar.tsx`) ở phía trên cùng cung cấp đầy đủ công cụ chuyển đổi tức thì mà không tải lại trang:

| Thành phần (Control) | Vị trí / Phím tắt | Chức năng chi tiết (VI / EN) |
| :--- | :--- | :--- |
| **Liên kết nhanh 5 phân khu** | `64 Hệ Thống`, `Kiến Trúc & A4`, `38 Pro Tools`, `Báo Giá Riêng`, `Thanh Toán` | Cuộn mượt tới từng phân khu (`#catalog`, `#arch-studio`, `#pro-tools`, `#estimator`, `#payment-flow`). |
| **Quick Launcher (`Ctrl K`)** | Nút `Ctrl K` hoặc nhấn `Ctrl+K` / `Cmd+K` | Mở hộp tìm kiếm toàn cục cho **103 động cơ** (`65` hệ thống + `38` Pro Tools). |
| **Docs Reader (`Docs`)** | Nút `Docs` trên thanh Header (và trong Menu Mobile) | Mở trình đọc **4 tài liệu kỹ thuật** tích hợp sẵn (tự động tạm dừng WebGL2 nền = 0% GPU). |
| **Ngôn ngữ (`VI / EN`)** | Công tắc `VI / EN` hoặc nhấn phím `L` | Chuyển đổi song ngữ Việt / Anh tức thì toàn bộ giao diện, bảng giá và Proposal A4. |
| **Tiền tệ (`VNĐ / USD`)** | Công tắc `VNĐ / USD` | Đồng bộ quy đổi đơn giá, chiết khấu, milestone `30/40/30` và hóa đơn A4. |
| **Chủ đề (`Dark / Light`)** | Biểu tượng Mặt trời / Mặt trăng | Chuyển giữa **Obsidian Dark** (`#090a0d`) và **Warm Paper Light** (`#f8f7f4`). |
| **Tài khoản / Tra cứu đơn / Giỏ hàng** | Cụm nút góc phải | Mở **Client Auth & Source Vault**, **IndexedDB Order Tracker** và **Slide-over Cart Drawer**. |

---

## 2. Tương Tác Sân Khấu WebGL2 5 Tầng Kiến Trúc (Hero 3D Stage Walkthrough)

Ngay khi truy cập TVT Studio, bên phải Hero là **Sân khấu WebGL2 5 Tầng Kiến Trúc** (`ArchitectureBlueprintStage3D.tsx`):

### Bước 1: Chuyển đổi 2 chế độ sân khấu (Stage Modes)
- **Quantum 5-Tier Stack**: Hiển thị mô hình phần cứng 5 tầng 3D (`T1..T5`) với con quay hồi chuyển holographic ở tầng `T1`, lõi tinh thể sapphire, các bó cáp quang phát xung RPC và vòng quỹ đạo telemetry.
- **VIP 3D Flagships**: Chuyển sang bộ sưu tập tương tác gồm **6 dự án 3D chủ lực** (`aurora-fusion-tokamak`, `vortex-cfd-aero`, `chronos-horology`, `velox-ev-motors`, `aeroforge-digital-twin`, `helix-protein-forge`). Khi chuyển sang chế độ này, vòng lặp WebGL2 nền tự động dừng (`effectivePaused = true`) giúp GPU đạt `0%`. Nhấn **Mở Live 3D** hoặc **Xem Trong Sandbox** để trải nghiệm trực tiếp.

### Bước 2: Điều khiển góc nhìn Camera 3D
- **Xoay quỹ đạo (Orbit)**: Nhấn giữ chuột trái và kéo trên canvas 3D để xoay quanh khối kiến trúc 5 tầng.
- **Thu phóng (Zoom)**: Giữ phím `Ctrl`, `Cmd` hoặc `Alt` kết hợp cuộn con lăn chuột (`onModifierWheel`). Lưu ý: cuộn chuột thông thường KHÔNG bị chặn để đảm bảo lướt trang mượt `60 FPS`.

### Bước 3: Thao tác Click-to-Quote từng tầng & Preset
1. **Nhấp trực tiếp vào từng tầng 3D (`T1` đến `T5`)** hoặc chọn trên bảng điều khiển để xoay vòng cấp cấu hình: `STD -> PRO -> ULTRA -> STD`.
2. **Theo dõi thông số cập nhật tức thì**:
   - **Turnkey Quote**: Báo giá trọn gói theo `VNĐ` hoặc `USD`.
   - **Target RPS**: Công suất tải mục tiêu tự động tính từ `1,000 RPS` (toàn bộ `STD`) lên tới `50,000 RPS` (toàn bộ `ULTRA`).
   - **p99 Latency & SLA**: Độ trễ `<= 18–48 ms` và cam kết sẵn sàng `99.95%` hoặc `99.99%`.
   - **Delivery Window**: Khung thời gian bàn giao `2–10 ngày`.
3. **Chọn nhanh 4 Preset Doanh Nghiệp**: `Luxury 3D Storefront`, `B2B SaaS ERP`, `Applied AI RAG`, `High-Concurrency FinTech`.
4. **Chế độ hiển thị kỹ thuật**:
   - Nhấn **Exploded View** để tách giãn khoảng cách giữa 5 tầng, dễ quan sát cáp quang RPC bus.
   - Chuyển **Lighting Mode**: `Obsidian` (tối sâu) -> `Daylight` (studio sáng) -> `Thermal` (bản đồ nhiệt chịu tải).
5. **Xuất kết quả ngay từ Hero**: Nhấn **Xuất Proposal A4** để mở bản in SOW có chữ ký số kiến trúc sư, hoặc nhấn **Audit SQL/OpenAPI** để kiểm toán schema hệ thống hiện có.

---

## 3. Khám Phá, Lọc & So Sánh 65 Hệ Thống Thương Mại (`#catalog`)

### Bước 1: Bộ lọc đa chiều không trễ khung hình (`useDeferredValue` + `startTransition`)
- **Lọc theo 5 ngành dọc**: `Tất cả (65)`, `Bán Hàng 3D (9)`, `Phòng Khám & BĐS (8)`, `POS & F&B (3)`, `Enterprise B2B (27)`, `SaaS & AI (18)`.
- **Lọc theo lõi công nghệ (`TechStackFilter`)**: `Tất cả (65)`, `.NET 10 (38)`, `Python FastAPI (27)`, `Three.js 3D (59)`, `AI / RAG / MCP (8)`.
- **Tìm kiếm thông minh không dấu tiếng Việt**: Gõ `"kinh mat"` vẫn tìm thấy `Maison Véra 3D`, gõ `"DuckDB-WASM"` tìm đúng `Nexus Lake`, gõ `"fastapi 3d"` lọc tổ hợp đa từ khóa.
- **Sắp xếp 4 chế độ**: `Nổi bật (Featured)`, `Giá tăng dần`, `Giá giảm dần`, `Giao nhanh nhất (2 ngày)`.

### Bước 2: Trải nghiệm Live Preview & Xem chi tiết kỹ thuật
- Nhấn **Live Preview** trên ảnh bìa WebP của bất kỳ thẻ sản phẩm nào để mở **Live Sandbox Modal**:
  - Chuyển nhanh giữa 3 khung hiển thị thực tế: **Desktop 1440**, **Tablet 768**, **Mobile 390**.
  - Nhấn **Open Fullscreen** để mở trang live độc lập trên tab mới (`https://tvt987.github.io/<slug>/`).
- Nhấn **Chi tiết (Details)** để xem đầy đủ deliverables song ngữ, ghi chú kiến trúc (`architectureNote`), điểm CI tests và chuyển đổi gói bản quyền **Standard** vs **Full Source (+30%)**.

### Bước 3: So sánh song song tối đa 3 hệ thống (Side-by-Side Compare)
1. Tích chọn nút **So sánh (Compare)** trên tối đa **3 hệ thống** trong catalog.
2. Thanh **Compare Floating Tray** sẽ xuất hiện gọn ở cạnh dưới màn hình.
3. Nhấn **Mở bảng so sánh (Compare Drawer)** để đối chiếu trực tiếp: Backend Core, 3D Engine, số bài kiểm thử CI (`147 CI tests`), thời gian bàn giao, giá Standard vs Full Source và các huy hiệu tự động (**Fastest**, **Best Value**, **Top CI**).

---

## 4. Tìm Kiếm Toàn Cục `Ctrl+K` & Hệ Thống Phím Tắt (Quick Launcher & Shortcuts)

| Phím tắt (Shortcut) | Điều kiện kích hoạt | Hành động thực thi |
| :--- | :--- | :--- |
| `Ctrl+K` hoặc `Cmd+K` | Mọi nơi trên trang | Bật / tắt **Quick Launcher** tìm tức thì `65` Hệ Thống + `38` Pro Tools (`103` mục). |
| `ArrowUp` / `ArrowDown` + `Enter` | Khi Quick Launcher đang mở | Di chuyển vòng tròn qua kết quả và mở ngay hệ thống hoặc tool đang chọn. |
| `L` | Ngoài ô nhập văn bản (`!isEditableTarget`) | Chuyển đổi nhanh ngôn ngữ **Tiếng Việt <-> English** kèm thông báo toast. |
| `?` | Ngoài ô nhập văn bản | Mở bảng tra cứu nhanh toàn bộ phím tắt VIP Pro (`ShortcutHelpModal`). |
| `Esc` | Khi có bất kỳ Modal / Drawer nào mở | Đóng hộp thoại ở lớp trên cùng theo đúng thứ tự ưu tiên (bao gồm Docs Reader). |
| `Ctrl+Shift+A` | Quản trị viên đã đăng nhập | Mở **Owner Admin Console** (CMS CRUD sản phẩm, Analytics, Cấu hình VietQR, Đơn hàng). |

---

## 5. Studio Cấu Hình Kiến Trúc, Audit SQL/OpenAPI & Xuất Proposal A4

### 5.1 Architecture Configurator (`#arch-studio`)
1. Chọn **Ngành dọc (5 Verticals)**, **Backend Core** (`.NET 10 High-Concurrency`, `Python FastAPI AI`, `Hybrid Polyglot`), **Cấp độ 3D/Visual** (`Editorial 2D`, `Interactive 3D`, `WebGL Digital Twin`), và tích chọn các **Module Bảo mật / Thanh toán** (`Keycloak OAuth2`, `Strict OWASP CSP`, `Multi-Tenant RBAC`, `VietQR / Stripe`).
2. Kéo thanh trượt **Sprint Pace (`5–21 ngày`)**:
   - `5–7 ngày` (**Rush**): hệ số `1.22x` (+22% tăng tốc).
   - `8–15 ngày` (**Standard**): hệ số `1.00x`.
   - `16–21 ngày` (**Comprehensive**): hệ số `0.94x` (-6% tối ưu chi phí).
3. Quan sát **Sơ đồ Kiến trúc SVG động** tự bật/tắt node theo cấu hình, nhận danh sách 3 hệ thống tham chiếu sát nhất, sao chép Markdown SOW, hoặc nhấn **Xuất Proposal A4** -> bấm **In / Lưu PDF (`window.print()`)** với bố cục in khổ A4 sắc nét.

### 5.2 Audit SQL DDL + OpenAPI 3.1 -> SOW Tức Thì (`ArchitectureAuditLab`)
1. Mở từ nút **Audit SQL/OpenAPI** trên Hero Stage hoặc phân khu `#arch-studio`.
2. Chọn 1 trong 3 kịch bản mẫu (`Flash-Sale Retail`, `FinTech Escrow Ledger`, `Hardened Zero-Risk`) hoặc dán trực tiếp schema `CREATE TABLE` và đặc tả `OpenAPI 3.1 JSON` của dự án thực tế (giới hạn an toàn `64 KB`), nhập `Target RPS` (`10 – 250,000`).
3. Xem báo cáo kiểm toán gồm điểm rủi ro, danh sách lỗi `CRITICAL / HIGH / MEDIUM`, câu lệnh SQL khắc phục sẵn sàng chạy, dự toán **Cloud FinOps** (số App Instances, PostgreSQL vCPU, Redis Tier, $/tháng) và lịch thanh toán `30% / 40% / 30%`.
4. Chuyển thẳng sang **Proposal A4** hoặc nhấn **Thêm vào Giỏ hàng** để chốt phạm vi triển khai.

---

## 6. Bộ 38 Pro Tools Miễn Phí, Giỏ Hàng & Thanh Toán VietQR 1–3 Giây

1. **Khởi chạy 38 Pro Tools (`#pro-tools`)**: Lọc theo nhóm **BUSINESS (16)** (như `vietqr-pro`, `gross-net-vn`, `invoice-a4`, `freelance-b2b-calc`) hoặc **ENGINEERING (22)** (như `schema-forge`, `sql-studio`, `api-diff-lab`, `arch-auditor`, `chaos-slo-lab`, `jwt-oauth-pkce-lab`). Nhấn mở trực tiếp liên kết `#/<slug>` chạy 100% cục bộ trên trình duyệt.
2. **Báo giá Code Riêng (`#estimator`)**: Chọn 1 trong 3 gói cơ sở (`Starter Landing`, `Growth WebApp`, `Enterprise System`), tích thêm add-on (`WebGL 3D`, `AI RAG`, `Payment Gateway`, v.v.) và thêm vào Giỏ hàng.
3. **Giỏ hàng & Mã ưu đãi (`CartDrawer`)**:
   - Đổi trực tiếp bản quyền `Standard <-> Full Source (+30%)` ngay trong giỏ.
   - Nhập mã ưu đãi: `TVTLAUNCH15` (-15%, tối đa 2tr, đơn từ 1.2tr), `AGENCY10` (-10%, không giới hạn tối thiểu), `VIP500K` (-500k, đơn từ 2.6tr).
   - Chọn hình thức thanh toán: **Cọc 30% (`deposit-30`)** hoặc **Thanh toán 100% (`full`)**.
4. **Thanh toán 3 bước (`CheckoutModal`) & Tra cứu đơn (`OrderTrackerModal`)**:
   - Chọn kênh: `Tư vấn trước`, `VietQR tự động`, `ZaloPay`, `MoMo`, hoặc `B2B Wire USD`.
   - Quét mã **VietQR động** đã điền sẵn số tài khoản, số tiền chính xác và nội dung chuyển khoản chuẩn (`TVTORDxxxx`). Hệ thống tự động xác nhận trạng thái `DEPOSIT_VERIFIED` trong `1–3 giây`.
   - Mọi đơn hàng được lưu tại **IndexedDB** cục bộ và đồng bộ về **Account Portal (`AccountPortalModal`)** để tải lại source code qua signed URL an toàn bất kỳ lúc nào.
5. **Liên hệ tư vấn trực tiếp**: Nhấn **Zalo 0931 467 024**, gửi email `tinhkun102@gmail.com` hoặc điền biểu mẫu **Quick Inquiry** để nhận phản hồi trong 15 phút.
