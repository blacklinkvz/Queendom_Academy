import type { NextConfig } from 'next';
// Permite subir imágenes de hasta 4 MB desde el panel.
const config: NextConfig = { experimental: { serverActions: { bodySizeLimit: '5mb' } } };
export default config;
