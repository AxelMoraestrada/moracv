import { isTemplateKind } from '@moracv/shared';
import { BuilderApp } from '@/features/builder/BuilderApp';
import { TemplateChooser } from '@/features/builder/components/TemplateChooser';

/** /builder?tipo=sin-experiencia | con-experiencia abre el editor; sin `tipo` muestra el selector. */
export default async function BuilderPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const tipo = (await searchParams).tipo;
  if (!isTemplateKind(tipo)) return <TemplateChooser />;
  return <BuilderApp key={tipo} kind={tipo} />;
}
