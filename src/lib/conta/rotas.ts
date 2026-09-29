// Numa empresa real sem fonte (PD-078), estas telas abrem normalmente: não leem o dado da empresa. As outras dão
// lugar à lacuna de fonte (`components/shell/empresa-sem-fonte.tsx`).
const SEM_DADO_DA_EMPRESA = /^\/(settings|learn|processes|services|integrations|onboarding|competitors|geo)(\/|$)/

export const abreSemFonte = (pathname: string) => SEM_DADO_DA_EMPRESA.test(pathname)
