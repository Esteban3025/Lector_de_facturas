export type Producto = {
  item: string | null;
  unidades: number | null;
  envase: string | null;
  marca: string | null;
  precio_unitario: number | null;
};

export type Invoice = {
  estado: "ok" | "revision" | "error";
  mensaje_de_revision?: string;
  observaciones?: string[];
  factura: {
    ruc_cliente: string | null;
    ruc_proveedor?: string | null;
    fecha_factura: string | null;
    proveedor: string | null;
    nro_factura: string | null;
  };
  productos: Producto[];
  productos_no_incluidos?: { item: string; motivo: string }[];
  justificacion?: { item: string; envase: string; cantidad: string; precio_unitario: string }[];
};

const estados = { ok: "Todo OK", revision: "Requiere revisión", error: "Error" };

const camposFactura = [
  ["proveedor", "Proveedor"],
  ["ruc_cliente", "RUC"],
  ["nro_factura", "N° de factura"],
  ["fecha_factura", "Fecha"],
] as const;

const emptyProducto: Producto = { item: "", unidades: null, envase: "", marca: "", precio_unitario: null };

const toNumber = (value: string) => (value.trim() === "" ? null : Number(value));

export default function Result({ data, onChange }: { data: Invoice; onChange: (data: Invoice) => void }) {
  const { estado, mensaje_de_revision, observaciones, factura } = data;
  const productos = data.productos ?? [];
  const noIncluidos = data.productos_no_incluidos ?? [];

  const setFactura = (field: (typeof camposFactura)[number][0], value: string) =>
    onChange({ ...data, factura: { ...factura, [field]: value } });

  const setProducto = (index: number, patch: Partial<Producto>) =>
    onChange({ ...data, productos: productos.map((p, i) => (i === index ? { ...p, ...patch } : p)) });

  return (
    <section className="result">
      <span className={`badge ${estado}`}>{estados[estado] ?? estado}</span>
      {mensaje_de_revision && <p className="message">{mensaje_de_revision}</p>}
      <p className="muted hint">Podés completar o corregir cualquier dato; se copia lo que figure acá.</p>

      <h2>Factura</h2>
      <dl className="grid">
        {camposFactura.map(([field, label]) => (
          <div key={field} className="field">
            <dt>{label}</dt>
            <dd>
              <input
                type="text"
                value={factura?.[field] ?? ""}
                placeholder="(vacío)"
                onChange={(e) => setFactura(field, e.target.value)}
              />
            </dd>
          </div>
        ))}
      </dl>

      <h2>Productos</h2>
      {productos.length === 0 && <p className="muted">No se encontraron productos. No hay nada para copiar.</p>}
      {productos.length > 0 && (
        <div className="table-wrap">
          <table className="editable">
            <thead>
              <tr>
                <th>Ítem</th>
                <th>Unidades</th>
                <th>Envase</th>
                <th>Marca</th>
                <th>Precio unit.</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {productos.map((p, i) => (
                <tr key={i}>
                  <td>
                    <input type="text" value={p.item ?? ""} onChange={(e) => setProducto(i, { item: e.target.value })} />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="num"
                      value={p.unidades ?? ""}
                      onChange={(e) => setProducto(i, { unidades: toNumber(e.target.value) })}
                    />
                  </td>
                  <td>
                    <input type="text" value={p.envase ?? ""} onChange={(e) => setProducto(i, { envase: e.target.value })} />
                  </td>
                  <td>
                    <input type="text" value={p.marca ?? ""} onChange={(e) => setProducto(i, { marca: e.target.value })} />
                  </td>
                  <td>
                    <input
                      type="number"
                      className="num"
                      value={p.precio_unitario ?? ""}
                      onChange={(e) => setProducto(i, { precio_unitario: toNumber(e.target.value) })}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="secondary small"
                      title="Quitar producto"
                      onClick={() => onChange({ ...data, productos: productos.filter((_, j) => j !== i) })}
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <button
        type="button"
        className="secondary small add-row"
        onClick={() => onChange({ ...data, productos: [...productos, { ...emptyProducto }] })}
      >
        + Agregar producto
      </button>

      {observaciones && observaciones.length > 0 && (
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

      {data.justificacion && data.justificacion.length > 0 && (
        <>
          <h2>Justificación</h2>
          <ul>
            {data.justificacion.map((j, i) => (
              <li key={i}>
                <strong>{j.item}</strong>: Envase: {j.envase}, Cantidad: {j.cantidad}, Precio unitario: {j.precio_unitario}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
