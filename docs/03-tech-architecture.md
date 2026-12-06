# 03. Công Nghệ Bên Trong — Tech Stack & Architecture

> Phân tích kiến trúc toàn diện của **TVT Studio v18.0** — đối chiếu 100% với `package.json`, `vite.config.ts`, `index.html`, `src/webgl/architectureStackRenderer.ts`, `src/engines/*`, và `supabase/*`.
> Ground-truth technical architecture dossier grounded directly in the `tvt-studio@18.0.0` repository.

---

## 1. Tech Stack Chính Xác Từ `package.json` & Hạ Tầng Backend

### Frontend Production Dependencies (Option A Zero-Dep Lock)
| Gói thư viện (Package) | Phiên bản chính xác | Vai trò kiến trúc (Architectural Role) |
| :--- | :---: | :--- |
| `react` | `^19.0.0` | Concurrent UI runtime (`useDeferredValue`, `startTransition`, `React.lazy`, `Suspense`) |
| `react-dom` | `^19.0.0` | DOM renderer & `createPortal` cho toàn bộ Modal / Docs Drawer |

> **Kỷ luật Zero-Dependency được kiểm thử tự động (`v17Webgl2AndGolden.test.ts`)**: `package.json` có đúng **2 dependencies production**. Không cài `three`, không `@types/three`, không `lenis`, không thư viện icon nặng, không thư viện parse Markdown bên ngoài — toàn bộ WebGL2, SVG Icons (`src/components/Icons.tsx`), EMVCo CRC16-CCITT VietQR, SQL/OpenAPI AST Auditor và Markdown JSX Renderer được viết thuần TypeScript/React.

### Toolchain, Styling & Testing (`devDependencies`)
| Công cụ (Tool) | Phiên bản | Vai trò |
| :--- | :---: | :--- |
| `vite` + `@vitejs/plugin-react` | `^6.2.2` / `^4.3.4` | ES2022 bundler, aggressive manual Rollup chunking, `?raw` asset imports |
| `tailwindcss` + `@tailwindcss/vite` | `^4.0.14` | CSS engine v4 kết hợp hệ thống design token biến CSS (`Obsidian Dark` + `Warm Paper Light`) |
| `typescript` | `~5.7.3` | Strict mode (`strict: true`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`) |
| `vitest` | `^3.0.9` | Unit, golden-vector, SAST, media contract & anti-lag regression runner (`114+` tests) |
| `supabase` (PostgreSQL + Deno Edge) | Edge v2 | 5 Deno Edge Functions + PostgreSQL RLS + Realtime Broadcast cho thanh toán VietQR |

---

## 2. Kiến Trúc Phân Lớp & Tách Biệt Domain Engine (Modular Layered Architecture)

```text
+-----------------------------------------------------------------------------+
|  PRESENTATION LAYER (src/components/ + src/App.tsx)                         |
|  - Eager T=0 Core: Navbar, HeroSection, ArchitectureBlueprintStage3D,       |
|    CatalogSection, Footer                                                   |
|  - React.lazy Code-Split: ArchitectureConfiguratorSection, ProToolsSuite,   |
|    ArchitectureAuditLab, A4ProposalPrintModal, LiveSandboxModal,            |
|    CartDrawer, CheckoutModal, QuickLauncherModal, ProjectDocsDrawer (0B T0) |
+-------------------------------------+---------------------------------------+
                                      | Pure Function Calls & Events
+-------------------------------------v---------------------------------------+
|  DOMAIN ENGINE LAYER (src/engines/ — 20 Pure TypeScript Modules)           |
|  - Catalog & Discovery: catalog.ts, proTools.ts, quickLauncher.ts,          |
|    systemComparator.ts, keyboardGuard.ts                                    |
|  - Architecture & Audit: stackBlueprint3d.ts, architectureConfigurator.ts,  |
|    structuralArchAuditor.ts, auditToSowBridge.ts, estimator.ts,             |
|    roiComparator.ts                                                         |
|  - Commerce & Vault: cart.ts, voucher.ts, vietqr.ts, invoice.ts,            |
|    orderLedger.ts (IndexedDB), authVault.ts, analyticsAndCms.ts, adminOps.ts|
+-------------------------------------+---------------------------------------+
                                      |
          +---------------------------+---------------------------+
          v                                                       v
+-----------------------------------+   +-------------------------------------+
|  PURE WEBGL2 ENGINE (src/webgl/)  |   |  SERVERLESS BACKEND (supabase/)     |
|  architectureStackRenderer.ts     |   |  - schema.sql + 6 SQL migrations    |
|  - 3 Custom GLSL 300 ES Shaders   |   |  - Strict PostgreSQL RLS Policies   |
|  - Procedural PBR Texture Atlas   |   |  - 5 Deno Edge Functions:           |
|  - Zero-Alloc Float32Array Math   |   |    create-order, sepay-webhook,     |
|  - Analytical Raycast Picking     |   |    download-source, order-notify,   |
|  - GPU FenceSync & Scroll Yield   |   |    admin-ops                        |
+-----------------------------------+   +-------------------------------------+
```

---

## 3. Bộ Máy WebGL2 Thuần & 3 Custom GLSL 300 ES Shaders (`architectureStackRenderer.ts`)

Thay vì tải hàng trăm kilobyte từ Three.js cho sân khấu Hero, TVT Studio sở hữu bộ dựng hình **WebGL2 Hybrid** dài `3,061` dòng với 3 chương trình shader chuyên biệt và **0 PointLights động** (sử dụng chiếu sáng môi trường phân tích IBL/directional để tối ưu tốc độ trên cả GPU tích hợp và SwiftShader):

1. **`DraftingSlateFloorGLSL`**: Sàn quan sát Wet-Obsidian có la bàn kỹ thuật cực (polar compass), contact ambient occlusion (AO) bám chân đế và phông cyclorama liền mạch cho cả nền tối Obsidian lẫn nền sáng Daylight.
2. **`ArchitectureSlabGlassGLSL`**: Mô hình vật liệu **Cook-Torrance GGX PBR** với 6 loại vật liệu được hiệu chuẩn riêng (`obsidian`, `brushed titanium`, `18K rose-copper`, `smoked sapphire optical glass`, và `emissive silicon nodes`). Vẽ các pass mờ đục trước, sau đó tắt `depthMask` và bật alpha blend cho lớp kính quang học sapphire của 5 tầng `T1..T5` + con quay hồi chuyển 2 vòng đối nghịch + tinh thể 8 mặt trung tâm.
3. **`StackOpticalBusGLSL`**: Render additive (`SRC_ALPHA, ONE`) cho các xung photon Gaussian chạy dọc bó cáp quang nối 5 tầng cùng 2 vòng telemetry quỹ đạo nghiêng xoay ngược chiều, tốc độ xung tự biến thiên theo `targetRps` (`1,000–50,000 RPS`).

### Toán học tuyến tính Zero-Allocation & Dọn dẹp GPU tuyệt đối
- Toàn bộ phép biến đổi ma trận (`mat4MultiplyInto`, `mat4PerspectiveInto`, `mat4LookAtInto`, `mat4TranslateScaleInto`, `mat4TransformEulerInto`) ghi trực tiếp vào bộ đệm `Float32Array(16)` cấp phát trước — **0 GC churn** trong vòng lặp `requestAnimationFrame`.
- **Raycast Picking giải tích**: `pickTierAtClientPoint(clientX, clientY)` nghịch đảo ma trận `viewProj` và kiểm tra tia với bounding slab của 5 tầng, kết hợp throttle `40ms` (`HOVER_SAMPLE_INTERVAL_MS`) và bỏ qua hoàn toàn khi đang cuộn trang (`isScrolling()`).
- **Cleanup toàn vẹn (`dispose()`)**: Giải phóng toàn bộ VAO (`deleteVertexArray`), VBO/IBO (`deleteBuffer`), PBR textures (`deleteTexture`), 3 shader programs (`deleteProgram`), GPU sync object (`deleteSync`) và toàn bộ event listeners.

---

## 4. Chiến Lược Chống Lag 60 FPS & SwiftShader Anti-Lag Discipline

TVT Studio áp dụng kỷ luật **Anytime-Interaction Anti-Lag** nhiều lớp để giữ mượt 60 FPS kể cả trên CPU/SwiftShader headless và màn hình di động:

| Cơ chế tối ưu (Optimization Layer) | Triển khai thực tế trong mã nguồn | Tác động hiệu năng |
| :--- | :--- | :--- |
| **Adaptive DPR & SwiftShader Governor** | `maxHardwareDpr` (`1.5` discrete / `1.25` iGPU); tự động giảm `currentDpr` về đáy `0.72` nếu `rawDtMs > 22ms` | Triệt tiêu nghẽn fill-rate trên SwiftShader & laptop mỏng nhẹ |
| **GPU Command Fence (`fenceSync`)** | `gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)` kiểm soát pipeline submit | Chặn hàng đợi GPU bị dồn ứ (frame queuing lag) |
| **Modal & Docs Pause (`tvt:pause-bg-webgl`)** | `App.tsx` + `ProjectDocsDrawer.tsx` phát sự kiện `tvt:pause-bg-webgl` khi `anyModalOpen === true` | **0% GPU nền** và **0 draw calls** khi mở Modal hoặc đọc Docs |
| **Passive Scroll-Burst Yield** | `scrollingUntil = now + 260ms` trên `wheel`/`scroll` passive + `html[data-scrolling="1"]` tắt `pointer-events` trên thẻ | Cuộn danh mục 65 thẻ mượt 60 FPS, không bị paint hover thừa |
| **Cached Layout Rect (`ensureRect`)** | Đọc `getBoundingClientRect()` qua bộ đệm chỉ làm mới khi `ResizeObserver` / `resize` | **0 layout thrashing** bên trong vòng lặp `rAF` |
| **Offscreen & OS Motion Guards** | `IntersectionObserver` tự dừng khi Hero ra khỏi viewport; lắng nghe `visibilitychange` và `prefers-reduced-motion` | Tiết kiệm pin và tôn trọng chuẩn tiếp cận WCAG |
| **DOM Virtualization & WebP Pipeline** | `content-visibility: auto` + `contain-intrinsic-size` (`.catalog-card-cv`, `.pro-tool-card-cv`), `React.memo`, `loading="lazy"`, `decoding="async"`, `71` ảnh `.webp` tối ưu (>10 kB kiểm chứng bởi CI) | Giảm mạnh thời gian layout/decode ban đầu cho 65+38 thẻ |
| **Zero `backdrop-filter` / `backdrop-blur`** | Kiểm thử tự động cấm `backdrop-blur` trên WebGL2 stage, Audit Lab và Docs Drawer | Loại bỏ chi phí composite blur đắt đỏ trên GPU tích hợp |

---

## 5. Chiến Lược Code-Splitting Vite & T=0 Chunk Budget (`vite.config.ts`)

`vite.config.ts` cấu hình `base: './'` (chạy linh hoạt ở cả root lẫn subpath `/tvt-studio/`), chuẩn hóa đường dẫn Windows (`id.split('\\').join('/')`) và tách gói Rollup theo `manualChunks`:

- `react`: lõi `react`, `react-dom`, `scheduler` (dễ cache dài hạn).
- `webgl2-stage`: bộ máy `src/webgl/` chuyên biệt cho Hero 3D.
- `audit-sow`: đứng **trước** rule `engines` để đảm bảo `structuralArchAuditor.ts`, `auditToSowBridge.ts`, và `ArchitectureAuditLab.tsx` có **0 byte delta** ở lần tải T=0.
- `workbench-deep`: gom các phân khu sâu bên dưới màn hình đầu tiên (`CatalogSection`, `ArchitectureConfiguratorSection`, `ProToolsSuiteSection`, `CustomEstimatorSection`, `PaymentJourneySection`, `ProcessSlaSection`, `Footer`).
- `engines`: các domain engine lõi.
- **Lazy Dynamic Chunks**: Toàn bộ modal (`LiveSandboxModal`, `A4ProposalPrintModal`, `CheckoutModal`, `QuickLauncherModal`, `OwnerConsoleModal`, và `ProjectDocsDrawer` kèm 4 file `docs/*.md?raw`) chỉ được tải khi người dùng bấm mở (`React.lazy` + `Suspense`).

---

## 6. Kiến Trúc Backend Serverless & Bảo Mật OWASP Strict CSP

### Strict OWASP Content Security Policy (`index.html`)
```text
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
font-src 'self';
img-src 'self' data: blob: https://img.vietqr.io;
frame-src 'self' https://tvt987.github.io;
connect-src 'self' https://*.supabase.co wss://*.supabase.co https://formsubmit.co;
form-action 'self' https://formsubmit.co;
object-src 'none';
base-uri 'self';
```
- **0 `unsafe-eval`**, **0 Google Fonts CDN ngoài** (sử dụng system variable font stack sắc nét, 0 độ trễ DNS/TLS), **0 SAST sinks** (kiểm thử tự động quét sạch toàn bộ `src/`).

### Supabase PostgreSQL RLS & 5 Deno Edge Functions (`supabase/`)
1. **`create-order`**: Đọc đơn giá tin cậy từ bảng CMS `tvt_products` phía server (chống sửa giá phía client), lọc thẻ HTML (`stripUnsafeHtml`), giới hạn CORS allowlist, ghi đơn idempotent vào `tvt_orders`.
2. **`sepay-webhook`**: Xác thực API key bằng hàm **timing-safe comparison** (`timingSafeEqual`), chuẩn hóa mã đơn từ nội dung sao kê ngân hàng (`extractNormalizedOrderCode`), ghi log idempotent vào `tvt_payment_webhooks`, cập nhật `DEPOSIT_VERIFIED` và đẩy thông báo tức thời `<1s` qua Telegram/Discord.
3. **`download-source`**: Xác thực JWT người mua qua `supabase.auth.getUser(jwt)`, kiểm tra quyền sở hữu đơn đã mở khóa (`DEPOSIT_VERIFIED..DELIVERED`) và cấp **signed URL sống 5 phút** từ bucket riêng tư `source-packages`.
4. **`order-notify` & `admin-ops`**: Điều phối thông báo đơn hàng và tác vụ quản trị CMS/đơn hàng dành riêng cho phiên admin xác thực.
