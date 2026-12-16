export type Invoice = {
  estado: "ok" | "revision" | "error";
  mensaje_de_revision: string;
  observaciones: string[];
  factura: {
    ruc: string;
    fecha_factura: string;
    proveedor: string;
    nro_factura: string;
  };
  productos: {
    item: string;
    unidades: number;
    envase: string;
    marca: string;
    precio_unitario: number;
    justificacion: string;
  }[];
  productos_no_incluidos: { item: string; motivo: string }[];
};

const estados = { ok: "Todo OK", revision: "Requiere revisión", error: "Error" };

export default function Result({ data }: { data: Invoice }) {
  const { estado, mensaje_de_revision, observaciones, factura, productos } = data;
  const noIncluidos = data.productos_no_incluidos ?? [];

  console.log(productos);

  return (
    <section className="result">
      <span className={`badge ${estado}`}>{estados[estado] ?? estado}</span>
      {mensaje_de_revision && <p className="message">{mensaje_de_revision}</p>}

      <h2>Factura</h2>
      <dl className="grid">
        <dt>Proveedor</dt>
        <dd>{factura?.proveedor || "-"}</dd>
        <dt>RUC</dt>
        <dd>{factura?.ruc || "-"}</dd>
        <dt>N° de factura</dt>
        <dd>{factura?.nro_factura || "-"}</dd>
        <dt>Fecha</dt>
        <dd>{factura?.fecha_factura || "-"}</dd>
      </dl>

      <h2>Productos</h2>
      {productos?.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Ítem</th>
                <th>Unidades</th>
                <th>Envase</th>
                <th>Marca</th>
                <th>Precio unit.</th>
              </tr>
            </thead>
            <tbody>
              {productos.map((p, i) => (
                <tr key={i}>
                  <td>{p.item}</td>
                  <td>{p.unidades}</td>
                  <td>{p.envase}</td>
                  <td>{p.marca.toLocaleUpperCase()}</td>
                  <td>{p.precio_unitario?.toLocaleString("es-PY")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="muted">No se encontraron productos.</p>
      )}

      {observaciones?.length > 0 && (
        <>
          <h2>Observaciones</h2>
          <ul>
            {observaciones.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </>
      )}

      {noIncluidos.length > 0 && (
        <>
          <h2>Productos no incluidos</h2>
          <ul>
            {noIncluidos.map((p, i) => (
              <li key={i}>
                <strong>{p.item}</strong>: {p.motivo}
              </li>
            ))}
          </ul>
        </>
      )}

      {/* {justificacion?.length > 0 && (
        <>
          <h2>Justificacion</h2>
          <ul>
            {justificacion.map((o, i) => (
              <li key={i}>{o}</li>
            ))}
          </ul>
        </>
      )} */}
    </section>
  );
}
