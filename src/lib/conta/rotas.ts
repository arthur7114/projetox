// Numa empresa real (PD-080), estas telas abrem normalmente: não leem o dado da empresa, ou leem de verdade e cuidam
// da própria lacuna de fonte (Início, Desempenho, Metas e Achados · fase 3 · PD-083). As outras dão lugar à lacuna de
// fonte na shell (`components/shell/empresa-sem-fonte.tsx`).
const ABREM_NA_EMPRESA_REAL = /^\/(settings|learn|processes|services|integrations|onboarding|competitors|geo|performance|goals|intelligence)(\/|$)|^\/$/

export const abreSemFonte = (pathname: string) => ABREM_NA_EMPRESA_REAL.test(pathname)
