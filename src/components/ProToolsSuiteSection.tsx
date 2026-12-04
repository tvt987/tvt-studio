import React from 'react';
import type { Locale } from '../engines/types';
import { IconArrowUpRight, IconCode, IconShield } from './Icons';

interface ProToolsSuiteSectionProps {
  locale: Locale;
}

export const TOOLS_BASE_URL = 'https://tvt987.github.io/tvt-tools/';

export const PRO_TOOLS = [
  {
    slug: 'vietqr-pro',
    group: 'BUSINESS',
    title: { vi: 'VietQR EMVCo Pro & Standee', en: 'VietQR EMVCo Pro & Standee' },
    desc: {
      vi: 'Tạo mã VietQR chuẩn NAPAS CRC16 offline, tạo hàng loạt CSV & in bảng quét A4.',
      en: 'Offline NAPAS CRC16 VietQR generator, CSV batch export & printable A4 standee.',
    },
  },
  {
    slug: 'gross-net-vn',
    group: 'BUSINESS',
    title: { vi: 'Tính Lương Gross ↔ Net 2026', en: 'VN Gross ↔ Net Salary 2026' },
    desc: {
      vi: 'Chuẩn Luật Thuế TNCN 109/2025 (5 bậc mới, 15,5tr/6,2tr) so sánh trực tiếp luật cũ.',
      en: '2026 Law 109/2025 (5 PIT brackets, 15.5M/6.2M deductions) vs Legacy 2025 delta.',
    },
  },
  {
    slug: 'invoice-a4',
    group: 'BUSINESS',
    title: { vi: 'Tạo Hóa Đơn & Báo Giá PDF A4', en: 'Commercial Invoice PDF A4' },
    desc: {
      vi: 'Tự tính VAT 0/8/10%, chiết khấu, nhúng sẵn VietQR trên hóa đơn & xuất PDF A4.',
      en: 'Itemized VAT/discount quote builder with embedded VietQR & formal A4 PDF print.',
    },
  },
  {
    slug: 'image-studio',
    group: 'BUSINESS',
    title: { vi: 'Nén Ảnh WebP & Crop Social', en: 'WebP Optimizer & Social Crop' },
    desc: {
      vi: 'Tối ưu ảnh PNG/JPG/WebP 100% tại trình duyệt theo chuẩn Facebook/OG/YouTube.',
      en: 'Zero-upload client-side Canvas WebP compressor with FB/OG/YT crop presets.',
    },
  },
  {
    slug: 'finance-lab',
    group: 'BUSINESS',
    title: { vi: 'Lãi Vay & Hòa Vốn Startup', en: 'Mortgage & Break-Even Lab' },
    desc: {
      vi: 'Lịch trả nợ dư nợ giảm dần vs cố định, LTV:CAC, Runway & xuất Excel CSV BOM.',
      en: 'Amortization schedule, startup unit economics, runway chart & UTF-8 BOM CSV.',
    },
  },
  {
    slug: 'freelance-b2b-calc',
    group: 'BUSINESS',
    title: { vi: 'Tính Rate Freelance B2B & Phí Deel/Wise', en: 'B2B Freelance Rate & Deel/Wise Margin' },
    desc: {
      vi: 'Tính thu nhập ròng USD/EUR -> VNĐ sau phí Deel/Wise/SWIFT, thuế 2026 & báo giá Retainer.',
      en: 'Net USD/EUR contractor take-home after Deel/Wise/SWIFT FX fees, tax & retainer quote.',
    },
  },
  {
    slug: 'schema-forge',
    group: 'ENGINEERING',
    title: { vi: 'JSON → TS / C# / Pydantic / Zod', en: 'JSON → TS / C# / Pydantic / Zod' },
    desc: {
      vi: 'Sinh mã định kiểu chuẩn .NET 10, TypeScript, Python Pydantic v2 & Zod tức thì.',
      en: 'Instant strict codegen for TypeScript, C# .NET 10 records, Pydantic v2 & Zod.',
    },
  },
  {
    slug: 'crypto-lab',
    group: 'ENGINEERING',
    title: { vi: 'JWT HS256 & Web Crypto Lab', en: 'JWT HS256 & Web Crypto Lab' },
    desc: {
      vi: 'Ký/xác thực JWT HS256, SHA-256/512, HMAC, UUID v7 & đo độ mạnh mật khẩu.',
      en: 'Web Crypto Subtle HS256 JWT signer/verifier, SHA-256/512, UUID v7 & entropy.',
    },
  },
  {
    slug: 'regex-lab',
    group: 'ENGINEERING',
    title: { vi: 'Regex Debugger & Quét ReDoS', en: 'Visual Regex & ReDoS Auditor' },
    desc: {
      vi: 'Tô màu nhóm bắt, cảnh báo lỗ hổng ReDoS & 12 mẫu chuẩn SĐT/CCCD/MST Việt Nam.',
      en: 'Live capture groups, static ReDoS catastrophic backtracking warning & 12 presets.',
    },
  },
  {
    slug: 'sql-studio',
    group: 'ENGINEERING',
    title: { vi: 'SQL Formatter & Vẽ Sơ Đồ ERD', en: 'SQL Linter & Live SVG ERD' },
    desc: {
      vi: 'Định dạng SQL, cảnh báo lỗi hiệu năng & tự vẽ sơ đồ ERD vector từ CREATE TABLE.',
      en: 'SQL formatter, static index linter & auto-layout SVG ERD diagram from DDL.',
    },
  },
  {
    slug: 'design-tokens',
    group: 'ENGINEERING',
    title: { vi: 'Bảng Màu OKLCH & WCAG AAA', en: 'OKLCH Scale & WCAG AAA Lab' },
    desc: {
      vi: 'Sinh thang màu 50–950, tự sửa tương phản WCAG AAA & xuất Tailwind v4 @theme.',
      en: '11-shade OKLCH palette, WCAG 2.1 AAA contrast auto-fix & Tailwind v4 export.',
    },
  },
  {
    slug: 'api-diff-lab',
    group: 'ENGINEERING',
    title: { vi: 'Kiểm Toán OpenAPI 3.1 & SLA Latency', en: 'OpenAPI 3.1 Linter & SLA Latency' },
    desc: {
      vi: 'Chấm điểm bảo mật OpenAPI 3.1 (10 luật), bắt lỗi Breaking Change & chia ngân sách P99.',
      en: '10-rule OpenAPI 3.1 Security Linter, JSON breaking-change diff & P50/P95/P99 budget.',
    },
  },
  {
    slug: 'prompt-guard-lint',
    group: 'ENGINEERING',
    title: { vi: 'Quét OWASP Prompt-Injection & MCP SHA-256', en: 'OWASP Prompt-Guard & MCP SHA-256 Lint' },
    desc: {
      vi: 'Phát hiện Unicode tàng hình, Base64 đệ quy, lộ PII & chốt băm SHA-256 chống rug-pull MCP.',
      en: 'Zero-width Unicode, recursive Base64 injection, PII leak scanner & MCP SHA-256 pinning.',
    },
  },
  {
    slug: 'gpu-vram-finops',
    group: 'ENGINEERING',
    title: { vi: 'Tính VRAM GPU LLM & Chi Phí vLLM FinOps', en: 'LLM GPU VRAM & vLLM FinOps Calc' },
    desc: {
      vi: 'Ước tính VRAM RTX 4090→B200 cho Qwen-3/DeepSeek-R1 MoE, PagedAttention & sinh lệnh vllm serve.',
      en: 'RTX 4090→B200 VRAM sizing for Qwen-3/DeepSeek-R1 MoE, PagedAttention & vllm serve CLI.',
    },
  },
  {
    slug: 'cbam-carbon-calc',
    group: 'BUSINESS',
    title: { vi: 'Tính Thuế Carbon EU CBAM 2026 Xuất Khẩu VN', en: 'EU CBAM 2026 Tariff & VN Export Calc' },
    desc: {
      vi: 'Tính thuế CBAM Q1–Q3 2026 (€75.36–€82.32/t) cho Thép/Nhôm/Xi măng & khấu trừ VN ETS Art. 9.',
      en: 'Q1–Q3 2026 CBAM (€75.36–€82.32/t) for Steel/Aluminium/Cement + Vietnam ETS Art. 9 offset.',
    },
  },
  {
    slug: 'cidr-subnet-viz',
    group: 'ENGINEERING',
    title: { vi: 'Quy Hoạch CIDR Subnet, Chia VLSM & Trùng Mạng', en: 'CIDR Subnet Planner, VLSM & Overlap Viz' },
    desc: {
      vi: 'Tính bitmask IPv4 32-bit & IPv6 128-bit, chia VLSM trực quan & quét chồng lấn dải VPC.',
      en: 'Real 32-bit IPv4 & 128-bit IPv6 CIDR calculator, VLSM splitter & VPC overlap detector.',
    },
  },
  {
    slug: 'cron-quartz-sim',
    group: 'ENGINEERING',
    title: { vi: 'Cron / K8s CronJob & 20 Mốc Đa Múi Giờ', en: 'Cron / K8s CronJob & 20-Run Multi-TZ Sim' },
    desc: {
      vi: 'Giải thích biểu thức UNIX/Quartz (L, #), mô phỏng 20 mốc chạy kế tiếp & xuất K8s CronJob YAML.',
      en: 'Translates 5/6-field UNIX/Quartz cron, projects next 20 multi-TZ runs & batch/v1 K8s YAML.',
    },
  },
  {
    slug: 'semver-changelog-lint',
    group: 'ENGINEERING',
    title: { vi: 'SemVer 2.0 Range & Tạo Release Changelog', en: 'SemVer 2.0 Resolver & Changelog Generator' },
    desc: {
      vi: 'Kiểm duyệt Conventional Commits 1.0, tự nâng Major/Minor/Patch, giải range SemVer & sinh CHANGELOG.md.',
      en: 'SemVer 2.0 range resolver (^, ~, ||) paired with Conventional Commits 1.0 linter & CHANGELOG.',
    },
  },
  {
    slug: 'base64-hex-codec',
    group: 'ENGINEERING',
    title: { vi: 'Hex-Dump Nhị Phân, Base64URL, Varint & CRC32', en: 'Binary Hex-Dump, Base64URL, Varint & CRC32' },
    desc: {
      vi: 'Soi gói nhị phân 16-byte Hex-Dump, Base64URL, Protobuf LEB128/ZigZag Wire & CRC32/CRC32C.',
      en: 'Canonical 16B Hex-Dump viewer, UTF-8/Base64URL codec, Protobuf LEB128/ZigZag & CRC32/CRC32C.',
    },
  },
  {
    slug: 'csp-cors-builder',
    group: 'ENGINEERING',
    title: { vi: 'Dựng OWASP CSP, CORS & Chấm Điểm Header (0–100)', en: 'OWASP CSP, CORS & Security Headers Grader' },
    desc: {
      vi: 'Thiết kế Strict OWASP CSP & CORS, chấm điểm bảo mật 0–100 (A+..F) & xuất Nginx/CF/ASP.NET.',
      en: 'Strict OWASP CSP/CORS builder with automated 0–100 grading & Nginx/Cloudflare/ASP.NET snippets.',
    },
  },
  {
    slug: 'docker-compose-lint',
    group: 'ENGINEERING',
    title: { vi: 'Kiểm Toán Bảo Mật & Size Dockerfile / Compose', en: 'Dockerfile & Compose Security/Size Linter' },
    desc: {
      vi: 'Phân tích tĩnh CIS Docker Benchmark bắt lỗi root, lộ secret ENV, docker.sock & tối ưu MB.',
      en: 'Static CIS Docker & Hadolint security/size linter for Dockerfile & Compose with MB savings.',
    },
  },
  {
    slug: 'graphql-schema-diff',
    group: 'ENGINEERING',
    title: { vi: 'So Sánh Breaking GraphQL SDL & Độ Sâu Query', en: 'GraphQL SDL Breaking Diff & Query Guard' },
    desc: {
      vi: 'Đối chiếu 2 phiên bản GraphQL SDL phân loại Breaking/Safe & đo độ sâu/alias chống DoS.',
      en: 'GraphQL SDL breaking-change classifier plus recursive query depth & alias complexity DoS guard.',
    },
  },
  {
    slug: 'hash-hmac-workbench',
    group: 'ENGINEERING',
    title: { vi: 'WebCrypto SHA-256/384/512, HMAC, SRI & UUIDv7', en: 'WebCrypto Hash, HMAC, SRI & UUIDv7 Bench' },
    desc: {
      vi: 'Chạy crypto.subtle thật: SHA-256/384/512, HMAC constant-time, thẻ W3C SRI & lô RFC 9562 UUIDv7.',
      en: 'Real crypto.subtle SHA-256/384/512, constant-time HMAC signer, W3C SRI & monotonic UUIDv7.',
    },
  },
  {
    slug: 'saas-unit-econ',
    group: 'BUSINESS',
    title: { vi: 'SaaS Unit Econ: LTV/CAC, Rule-of-40 & NRR', en: 'SaaS LTV/CAC, Payback, Rule-of-40 & NRR' },
    desc: {
      vi: 'Thẩm định chỉ số tăng trưởng SaaS chuẩn VC: LTV/CAC, CAC Payback, NRR/GRR, Rule of 40 & Magic #.',
      en: 'VC-grade SaaS engine calculating LTV/CAC, payback months, NRR/GRR, Rule of 40 & 24-mo cohort.',
    },
  },
  {
    slug: 'cloud-finops-tco',
    group: 'BUSINESS',
    title: { vi: 'TCO 3 Năm: AWS vs GCP vs Azure vs Bare-Metal', en: 'AWS vs GCP vs Azure vs Bare-Metal 3-Yr TCO' },
    desc: {
      vi: 'Đối chiếu TCO 36 tháng cho cụm K8s & GPU (L40S/H100/B200), thuế Egress & hoàn vốn Bare-Metal.',
      en: '36-month infrastructure TCO comparator across AWS, GCP, Azure & Bare-Metal GPU/K8s + Egress tax.',
    },
  },
  {
    slug: 'sla-uptime-budget',
    group: 'BUSINESS',
    title: { vi: 'SRE SLA Uptime & Error Budget Burn-Rate', en: 'SRE SLA Uptime & Burn-Rate Alert Calc' },
    desc: {
      vi: 'Tính ngân sách downtime 99.9%–99.999%, tổ hợp SLA nối tiếp/HA & sinh Prometheus Burn-Rate YAML.',
      en: 'SRE uptime calculator (99.9%–99.999%), composite serial/parallel SLA & Prometheus alert rules.',
    },
  },
  {
    slug: 'vn-bhxh-si-2026',
    group: 'BUSINESS',
    title: { vi: 'Chi Phí Chủ DN VN 2026 (BHXH 17.5% + KPCĐ 2%)', en: 'Vietnam 2026 Employer Cost & BHXH/KPCD' },
    desc: {
      vi: 'Bóc tách 23.5% nghĩa vụ chủ doanh nghiệp VN 2026 (BHXH/BHYT/BHTN/KPCĐ), Net Luật 109 & xuất CSV.',
      en: 'Vietnam 2026 employer 23.5% CTC breakdown (BHXH/BHYT/BHTN/KPCD), Law 109 Net & team CSV.',
    },
  },
  {
    slug: 'fx-remittance-calc',
    group: 'BUSINESS',
    title: { vi: 'So Sánh Kênh Rút USD/EUR → VNĐ (Wise/Deel/Wire)', en: 'Remote USD/EUR → VND Net-Payout Compare' },
    desc: {
      vi: 'Xếp hạng thực nhận VNĐ khi rút USD/EUR qua Wise, Deel, SWIFT Wire & Payoneer kèm phí FX ẩn.',
      en: 'Compares real VND payout across Wise, Deel, SWIFT Wire & Payoneer, exposing hidden FX spreads.',
    },
  },
  {
    slug: 'equity-esop-model',
    group: 'BUSINESS',
    title: { vi: 'Mô Phỏng ESOP 48 Tháng, Pha Loãng & Exit 3x–10x', en: 'Startup ESOP 48m Vesting & 3x–10x Exit Tax' },
    desc: {
      vi: 'Lịch vest ESOP 48 tháng/cliff 12 tháng, thác pha loãng Series A–C & tiền mặt thực nhận Exit 3x–10x.',
      en: '48-month vesting curve, Series A/B/C dilution waterfall, exercise cost & 3x–10x post-tax exit.',
    },
  },
  {
    slug: 'meeting-tz-overlap',
    group: 'BUSINESS',
    title: { vi: 'Lập Lịch Trùng Múi Giờ Toàn Cầu (VN/US/EU/SGP/TYO)', en: 'Global Team Timezone Overlap Planner' },
    desc: {
      vi: 'Ma trận 24h tìm khung giờ vàng giao nhau cho 6 múi giờ Remote (DST tự động) & tạo lời mời họp.',
      en: 'DST-aware 24h overlap matrix across VN, US-EST, US-PST, EU-CET, SGP & TYO with 1-click invite.',
    },
  },
];

export const ProToolsSuiteSection: React.FC<ProToolsSuiteSectionProps> = ({ locale }) => {
  return (
    <section
      id="pro-tools"
      className="scroll-mt-20 border-t py-16 lg:py-24"
      style={{
        borderColor: 'var(--border-hairline)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="font-mono-num text-xs font-semibold tracking-widest uppercase" style={{ color: 'var(--cyan)' }}>
              {locale === 'vi'
                ? 'BỘ 30 CÔNG CỤ MIỄN PHÍ v5.0 · 16 ENGINEERING + 14 BUSINESS · 100% LOCAL-FIRST'
                : 'FREE 30 PRO TOOLS SUITE v5.0 · 16 ENGINEERING + 14 BUSINESS · 100% LOCAL-FIRST'}
            </div>
            <h2 className="font-display mt-2 text-2xl font-extrabold tracking-tight sm:text-4xl">
              {locale === 'vi'
                ? '30 Pro Tools Miễn Phí Trọn Đời'
                : '30 Free Business & Dev Tools'}
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base" style={{ color: 'var(--ink-secondary)' }}>
              {locale === 'vi'
                ? 'Chạy 100% cục bộ trên trình duyệt — bảo mật dữ liệu tuyệt đối, 30 engine chuẩn sản xuất (16 Engineering + 14 Business · 320 CI tests xanh).'
                : '100% client-side in your browser — zero server uploads, 30 production-grade engines (16 Engineering + 14 Business · 320 CI tests green).'}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href={TOOLS_BASE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold"
              >
                <IconCode className="h-4 w-4" />
                <span>{locale === 'vi' ? 'Mở Toàn Bộ 30 Pro Tools' : 'Launch All 30 Pro Tools'}</span>
                <IconArrowUpRight className="h-4 w-4" />
              </a>
              <span
                className="inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--emerald)',
                }}
              >
                <IconShield className="h-4 w-4" />
                <span>{locale === 'vi' ? '0₫ · Không quảng cáo · Chạy offline' : '$0 · Zero Ads · Client-Side'}</span>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <a
              href={TOOLS_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="surface-card group block overflow-hidden rounded-2xl transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#090b10]">
                <img
                  src="./media/tvt-tools.webp"
                  alt="TVT Pro Tools Suite v5.0 — 30 Business & Engineering Utilities"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <span className="font-mono-num absolute right-3 bottom-3 rounded-md border border-white/20 bg-black/75 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur-md">
                  30 PRO ENGINES · v5.0 ↗
                </span>
              </div>
            </a>
          </div>
        </div>

        {/* 30 Clickable Direct Tool Deep-Link Cards (10 Balanced Rows of 3) */}
        <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {PRO_TOOLS.map((tool, index) => (
            <a
              key={tool.slug}
              href={`${TOOLS_BASE_URL}#/${tool.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col justify-between rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-num text-[10px] font-bold" style={{ color: 'var(--ink-muted)' }}>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span
                    className="font-mono-num rounded px-1.5 py-0.5 text-[9px] font-bold"
                    style={{
                      backgroundColor: tool.group === 'BUSINESS' ? 'var(--emerald-soft)' : 'var(--cyan-soft)',
                      color: tool.group === 'BUSINESS' ? 'var(--emerald)' : 'var(--cyan)',
                    }}
                  >
                    {tool.group}
                  </span>
                </div>
                <h3 className="font-display mt-2 text-xs font-bold leading-snug group-hover:text-[var(--accent)] sm:text-[13px]">
                  {tool.title[locale]}
                </h3>
                <p className="mt-1.5 text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {tool.desc[locale]}
                </p>
              </div>
              <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--accent)' }}>
                <span>{locale === 'vi' ? 'Mở công cụ' : 'Open tool'}</span>
                <IconArrowUpRight className="h-3 w-3" />
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
};
