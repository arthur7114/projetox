---
name: thegrowth-design
description: Use this skill to generate well-branded interfaces and assets for TheGrowth, either for production or throwaway prototypes/mocks/etc. Contains essential design guidelines, colors, type, fonts, assets, and UI kit components for protoyping.
user-invocable: true
---

Read the README.md file within this skill, and explore the other available files.
If creating visual artifacts (slides, mocks, throwaway prototypes, etc), copy assets out and create static HTML files for the user to view. If working on production code, you can copy assets and read the rules here to become an expert in designing with this brand.
If the user invokes this skill without any other guidance, ask them what they want to build or design, ask some questions, and act as an expert designer who outputs HTML artifacts _or_ production code, depending on the need.

## No projetox

- Fonte: pacote "TheGrowth Design System" exportado do Claude Design pelo usuário em 2026-09-30 (PD-078).
- **Telas do app:** valem `CLAUDE.md`, `docs/product/decisions.md` (PD-046 · PD-076 · PD-078) e `DESIGN.md`. O app usa os tokens do modo claro (`.light`) e a barra lateral no oceano; rótulo em caixa alta acima de título, tile de ícone com gradiente, vidro, brilho e grão **não** entram nas telas.
- **Materiais de marca** (slides, relatórios exportados, página de venda, posts): este pacote vale inteiro, com o tom e os recursos do readme.
- Logo: no app o vetor de `src/components/shell/brand-mark.tsx` (PD-045); os PNGs daqui servem só a materiais.
- `uploads/` ficou fora do repositório (proposta de cliente e imagens duplicadas do moodboard).
