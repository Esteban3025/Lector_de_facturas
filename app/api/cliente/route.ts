const normalize = (ruc: unknown) => String(ruc ?? "").replace(/[\s.]/g, "").toUpperCase();

export async function GET(request: Request) {
  const ruc = normalize(new URL(request.url).searchParams.get("ruc"));
  const source = process.env.PORTAL_SOMOS_DATA;

  if (!ruc) return Response.json({ error: "Falta el RUC." }, { status: 400 });
  if (!source) return Response.json({ error: "Falta configurar PORTAL_SOMOS_DATA." }, { status: 500 });

  try {
    const res = await fetch(source, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const clientes: { id: unknown; ruc: unknown }[] = await res.json();
    const cliente = clientes.find((c) => normalize(c.ruc) === ruc);
    return Response.json({ id: cliente ? String(cliente.id) : null });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "No se pudo consultar la base de clientes." }, { status: 502 });
  }
}
