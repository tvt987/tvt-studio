import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalized = id.split('\\').join('/');
          if (
            normalized.includes('/node_modules/react/') ||
            normalized.includes('/node_modules/react-dom/') ||
            normalized.includes('/node_modules/scheduler/')
          ) {
            return 'react';
          }
          if (normalized.includes('/node_modules/@supabase/')) {
            return 'supabase';
          }
          if (normalized.includes('/node_modules/qrcode/')) {
            return 'qrcode';
          }
          if (normalized.includes('/src/webgl/')) {
            return 'webgl2-stage';
          }
          if (
            normalized.includes('/src/engines/structuralArchAuditor.') ||
            normalized.includes('/src/engines/auditToSowBridge.') ||
            normalized.includes('/src/components/ArchitectureAuditLab.')
          ) {
            return 'audit-sow';
          }
          if (
            normalized.includes('/src/components/CatalogSection.') ||
            normalized.includes('/src/components/ArchitectureConfiguratorSection.') ||
            normalized.includes('/src/components/ArchitectureBlueprintSvg.') ||
            normalized.includes('/src/components/PaymentJourneySection.') ||
            normalized.includes('/src/components/ProcessSlaSection.') ||
            normalized.includes('/src/components/ArchitectProfileAndLabSection.') ||
            normalized.includes('/src/components/CustomEstimatorSection.') ||
            normalized.includes('/src/components/ProToolsSuiteSection.') ||
            normalized.includes('/src/components/Footer.')
          ) {
            return 'workbench-deep';
          }
          if (normalized.includes('/src/engines/')) {
            return 'engines';
          }
          return undefined;
        },
      },
    },
  },
});
