# 01. Tổng Quan Dự Án — TVT Studio v18.0 / Project Overview

> **Sản phẩm / Product**: TVT Studio v18.0 — B2B System Architect & WebGL2 Proposal Studio
> **Kiến trúc sư trưởng / Principal Architect**: Trương Văn Tình (`tinhkun102@gmail.com` · Zalo/Hotline `0931 467 024`)
> **Triển khai trực tuyến / Live Hub**: `https://tvt987.github.io/tvt-studio/` · GitHub: `https://github.com/tvt987`

---

## 1. Bối Cảnh & Bài Toán Thực Tế (Real-World Domain Problem)

### Tiếng Việt
Các doanh nghiệp, nhà sáng lập startup và CTO khi tìm kiếm đối tác kỹ thuật cho website flagship 3D, hệ thống ERP/CRM chịu tải cao hoặc nền tảng AI/RAG thường gặp 4 rào cản lớn từ mô hình agency truyền thống:

1. **Portfolio tĩnh thiếu kiểm chứng thực tế**: Chỉ trưng bày ảnh mockup hoặc slide PowerPoint, không chứng minh được năng lực xử lý tải cao (`5,000+ RPS`), bảo mật OWASP CSP hay kiến trúc dữ liệu thực chiến.
2. **Quy trình báo giá chậm và thiếu minh bạch**: Mất từ 5 đến 14 ngày họp qua lại mới nhận được Statement of Work (SOW), thiếu phân rã milestone thanh toán rõ ràng và thiếu ước tính chi phí hạ tầng Cloud FinOps.
3. **Khoảng cách giữa thẩm mỹ 3D và hiệu năng vận hành**: Nhiều website 3D nặng nề, rớt khung hình trên laptop phổ thông, chiếm dụng GPU khi người dùng đọc nội dung hoặc bật modal, và thiếu hệ thống thanh toán/bàn giao tự động.
4. **Rủi ro thất lạc mã nguồn sau bàn giao**: Khách hàng khó tra cứu trạng thái đơn hàng, chứng từ thanh toán hay tải lại gói mã nguồn sạch về lâu dài.

### English
When CTOs, engineering managers, and founders evaluate technical partners for 3D flagship storefronts, high-concurrency B2B backends, or applied AI/RAG systems, traditional agencies introduce four recurring friction points:

1. **Static Mockup Portfolios Without Live Proof**: Slide decks cannot demonstrate real 60 FPS WebGL2/Three.js engineering, concurrency-safe locking, or CI-verified `.NET 10` / `Python FastAPI` architectures.
2. **Slow, Opaque Quoting Cycles**: Waiting 1–2 weeks for a manual SOW without transparent milestone splits (`30% / 40% / 30%`) or deterministic Cloud FinOps sizing slows procurement.
3. **Visual Bloat vs. Runtime Smoothness**: Heavy 3D templates stall scroll performance, keep burning GPU cycles behind open dialogs, and bundle bloated dependencies into the initial T=0 load.
4. **Fragmented Handover & Source Custody**: Buyers lack a unified order ledger, automated bank reconciliation, and permanent authenticated re-download vault for purchased source packages.

---

## 2. Sứ Mệnh & Hệ Sinh Thái 68 Hệ Thống Trực Tuyến (System Goals & 68-System Live Ecosystem)

TVT Studio v18.0 được xây dựng như **Trung tâm Điều hành Kiến trúc & Sàn Thương mại Giải pháp Kỹ thuật Toàn diện (Core Hub)** của Trương Văn Tình — vận hành ở mức `0đ/tháng` trên hạ tầng GitHub Pages kết hợp Supabase Free Tier, quy tụ toàn bộ hệ sinh thái **68 hệ thống tương tác trực tuyến** (live deployments):

| Thành phần hệ sinh thái (Ecosystem Layer) | Số lượng xác thực (Verified Count) | Nguồn dữ liệu thực tế trong mã nguồn (Codebase Source) |
| :--- | :---: | :--- |
| **Kho Hệ Thống Thương Mại Full-Stack** | **65 SKUs** | `src/engines/catalog.ts` (`CATALOG_PRODUCTS` — xác thực bởi `catalog.test.ts`) |
| — Phân rã Backend `.NET 10` (C# Clean Arch) | 38 hệ thống | `countCatalogStacks()` — không trùng lặp với FastAPI |
| — Phân rã Backend `Python FastAPI` (AsyncIO / AI) | 27 hệ thống | `countCatalogStacks()` (`38 + 27 = 65`) |
| — Tích hợp 3D `Three.js PBR` / `WebGPU` | 59 hệ thống | `filterCatalogByStack(..., 'threejs')` |
| — Tích hợp `AI / RAG / MCP / LLM Guard` | 8 hệ thống | `aegispulse`, `vectradoc-rag`, `sentinel-agent-firewall`, `nexus-gpu-raycluster`, v.v. |
| — Repo độc lập + Monorepo Hyperion Atelier | 50 + 15 | `github.com/tvt987/<slug>` & `hyperion-atelier/tree/main/systems/<slug>` |
| **Bộ 38 Công Cụ Chuyên Gia Miễn Phí (`tvt-tools` v9.0)** | **1 Suite (38 Tools)** | `src/engines/proTools.ts` (`16` Business + `22` Engineering, hash deep-link `#/<slug>`) |
| **Trung tâm TVT Studio Core Hub (`tvt-studio`)** | **1 Core Hub** | Chính ứng dụng v18.0 này (`tvt987.github.io/tvt-studio/`) |
| **Cổng Playbooks & Kiến Trúc Thực Chiến** | **1 Hub** | `architecture-playbooks` & hệ thống tài liệu kỹ thuật đối chiếu |
| **Tổng hệ sinh thái Live Apps / Systems** | **68 Live Systems** | **103 động cơ tìm kiếm tức thì** (`65 Systems + 38 Pro Tools`) qua `Ctrl+K` |

### Phân bổ 5 phân khúc ngành dọc trong `CATALOG_PRODUCTS` (5 Industry Verticals)

| Mã danh mục (`ProductCategory`) | Nhãn song ngữ (VI / EN) | Số lượng | Ví dụ tiêu biểu (Flagship Examples) |
| :--- | :--- | :---: | :--- |
| `enterprise-b2b` | Enterprise B2B | **27** | `aurora-fusion-tokamak`, `aeroforge-digital-twin`, `aegis-zero-trust-iam`, `kestrel-hft-matching` |
| `saas-ai` | SaaS & AI | **18** | `nexus-gpu-raycluster`, `helix-protein-forge`, `synapse-robotics-ik`, `vectradoc-rag` |
| `commerce-3d` | Bán Hàng 3D / 3D Commerce | **9** | `vortex-cfd-aero`, `chronos-horology`, `velox-ev-motors`, `maison-vera`, `aether-acoustics` |
| `clinic-proptech` | Phòng Khám & BĐS / Clinic & PropTech | **8** | `lumina-medspa`, `kinetix-proptech`, `helios-climate-grid` |
| `pos-fnb` | POS & F&B | **3** | `pulse-pos-fnb`, `kuro-omakase`, `aurelia-resort` |

---

## 3. Các Năng Lực Cốt Lõi (Flagship Capabilities)

### 3.1 Sân Khấu WebGL2 5 Tầng Kiến Trúc Tương Tác (`ArchitectureBlueprintStage3D`)
- **Không dùng thư viện 3D ngoài (`0` Three.js, `0` Lenis)**: Toàn bộ bộ máy đồ họa `3,061` dòng trong `src/webgl/architectureStackRenderer.ts` chạy thuần WebGL2 + 3 Custom GLSL 300 ES Shaders (`DraftingSlateFloorGLSL`, `ArchitectureSlabGlassGLSL`, `StackOpticalBusGLSL`).
- **Tương tác Click-to-Quote theo 5 tầng thực tế (`T1..T5`)**:
  - `T1 · EDGE UI`: Edge CDN & WebGL2 Flagship UI (`STD` -> `PRO` -> `ULTRA`)
  - `T2 · GATEWAY`: Zero-Trust API Gateway, Keycloak OAuth 2.1 PKCE, SPIFFE mTLS
  - `T3 · COMPUTE`: `.NET 10` Dapper Zero-Alloc / `Python FastAPI` / Hybrid Polyglot GPU
  - `T4 · CACHE BUS`: Redis Atomic Cache, Lua Voucher Lock, Kafka Event Mesh
  - `T5 · DATA STORE`: PostgreSQL 17 ACID, pgvector Hybrid RAG, Sharded Ledger + VietQR Webhook
- **4 Preset Kiến Trúc Doanh Nghiệp**: `Luxury 3D Storefront`, `B2B SaaS ERP`, `Applied AI RAG`, `High-Concurrency FinTech` (`1,000–50,000 RPS`, `2–10` ngày bàn giao, SLA `99.95%–99.99%`).
- **Chuyển đổi tức thì sang 6 VIP 3D Flagships**: `aurora-fusion-tokamak`, `vortex-cfd-aero`, `chronos-horology`, `velox-ev-motors`, `aeroforge-digital-twin`, `helix-protein-forge` (tự động tạm dừng WebGL2 nền để tiết kiệm 100% GPU).

### 3.2 Kiểm Toán Cấu Trúc SQL DDL + OpenAPI 3.1 -> SOW Tức Thì (`ArchitectureAuditLab`)
- Phân tích tĩnh (AST) quote-aware cho `CREATE TABLE`, `UNIQUE`, `FOREIGN KEY`, `CREATE INDEX` và đặc tả `OpenAPI 3.1 JSON`.
- Tự động phát hiện 4 nhóm lỗ hổng sản xuất: **Foreign Key thiếu Index**, **Bảng tranh chấp nóng (voucher/balance/inventory/escrow/order) thiếu cột optimistic concurrency (`row_version`)**, **GET collection thiếu phân trang**, và **POST ghi dữ liệu thiếu `Idempotency-Key`**.
- Tự sinh lệnh SQL vá lỗi (`CREATE INDEX CONCURRENTLY ...`), ước tính hạ tầng **Cloud FinOps ($/tháng)**, lịch trình thanh toán chuẩn **30% / 40% / 30%**, xuất **Proposal PDF A4** hoặc đẩy thẳng thành gói Custom Scope vào Giỏ hàng chỉ với 1 chạm.

### 3.3 Cấu Hình Kiến Trúc, So Sánh 3 Hệ Thống & Live Sandbox Đa Thiết Bị
- **Scope-to-Architecture Configurator (`#arch-studio`)**: Chọn 5 ngành dọc, 3 lõi Backend, 3 cấp độ 3D/Visual, 4 module Bảo mật/Thanh toán và nhịp Sprint `5–21` ngày -> vẽ **Sơ đồ Kiến trúc SVG động** và xuất **Báo giá Kỹ thuật A4 (`window.print()`)**.
- **Side-by-Side System Comparator**: So sánh tối đa 3 hệ thống cùng lúc, tự động chấm điểm nhãn **Best Value**, **Fastest Delivery**, và **Highest CI Tests** (ví dụ `aegis-zero-trust-iam` với `147 CI tests`, `nexus-gpu-raycluster` với `146 CI tests`).
- **Live Sandbox Modal**: Chạy thử trực tiếp ứng dụng thật bên trong khung iframe bảo mật (`sandbox="allow-scripts allow-same-origin allow-forms"`) với 3 khung hình `Desktop 1440`, `Tablet 768`, `Mobile 390`.

### 3.4 Chuỗi Thương Mại Khép Kín, VietQR Real-Time 1–3 Giây & Source Recovery Vault
- **Chính sách bản quyền minh bạch**: Gói `Standard` (`990,000đ – 3,990,000đ` / `$39 – $159`) vs gói `Full Source` (`+30%`, `FULL_SOURCE_MULTIPLIER = 1.3`), hỗ trợ mã ưu đãi có khóa idempotency (`TVTLAUNCH15`, `AGENCY10`, `VIP500K`).
- **Thanh toán tự động 24/7**: Tạo mã EMVCo NAPAS 247 VietQR chuẩn CRC16-CCITT ngay tại trình duyệt (`vietqr.ts`), đối soát webhook **MBBank <-> SePay <-> Supabase Edge Function (`sepay-webhook`)** trong `1–3` giây và đồng bộ tức thời về trình duyệt khách hàng.
- **Lưu trữ bền vững**: Tra cứu đơn hàng offline qua **IndexedDB** (`orderLedger.ts`) kết hợp **Supabase Auth Vault** (`download-source` cấp signed URL 5 phút để tải lại source bất cứ lúc nào).

---

## 4. Giá Trị Kinh Doanh & Lợi Thế Kiến Trúc (Business & Engineering ROI)

| Tiêu chí đánh giá (Evaluation Criterion) | Agency Outsource Truyền Thống | TVT Studio v18.0 (Trương Văn Tình) |
| :--- | :--- | :--- |
| **Thời gian có SOW & Báo giá kiến trúc** | 5 – 14 ngày trao đổi thủ công | **Tức thì (< 60 giây)** từ WebGL2 Stage / SQL Audit Lab |
| **Thời gian bàn giao MVP / Production** | 4 – 12 tuần | **2 – 10 ngày** (từ 65 lõi hệ thống sẵn sàng thương mại) |
| **Chi phí đầu tư khởi điểm** | 30 – 150 triệu VNĐ+ | **Từ 990.000đ ($39) – 3.990.000đ ($159)** |
| **Minh chứng năng lực kỹ thuật** | Ảnh slide tĩnh | **68 Live Apps** + `114+` Vitest tests + `700+` siêu thị thực chiến |
| **Chi phí vận hành Hub & Thanh toán tự động** | 3 – 10 triệu VNĐ/tháng | **0đ/tháng** (GitHub Pages + Supabase Free + SePay Webhook) |
| **Khả năng mở rộng chịu tải** | Phụ thuộc lập trình viên junior | Chuẩn `.NET 10` Dapper / Redis Lua / FastAPI (`5,000–50,000 RPS`) |
