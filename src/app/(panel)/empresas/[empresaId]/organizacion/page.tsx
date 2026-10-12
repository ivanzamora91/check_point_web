import { redirect } from "next/navigation";

/** /organizacion abre el primer catálogo. */
export default async function PaginaOrganizacion(props: PageProps<"/empresas/[empresaId]/organizacion">) {
  const { empresaId } = await props.params;

  redirect(`/empresas/${empresaId}/organizacion/divisiones`);
}
