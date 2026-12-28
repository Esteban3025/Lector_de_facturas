"use client";

import { useState } from "react";
import type { Invoice } from "@/components/Result";

const clean = (value: unknown) => String(value ?? "").replace(/[\t\r\n]+/g, " ").trim();

function today() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

export default function CopyTsvButton({ data }: { data: Invoice | null }) {
  const [status, setStatus] = useState<"idle" | "loading" | "copied" | "missing" | "error">("idle");

  async function copy() {
    if (!data) return;
    setStatus("loading");
    try {
      const { factura, productos = [] } = data;
      // Sin RUC o si falla la consulta se copia igual, con el ID vacío.
      let id: string | null = null;
      const ruc = (factura?.ruc_cliente ?? "").trim();
      if (ruc) {
        try {
          const res = await fetch(`/api/cliente?ruc=${encodeURIComponent(ruc)}`);
          if (res.ok) id = (await res.json()).id ?? null;
        } catch {}
      }
      const fecha = today();
      const tsv = productos
        .map((p) =>
          [
            id ?? "",
            factura?.ruc_cliente,
            fecha,
            factura?.fecha_factura,
            factura?.proveedor,
            factura?.nro_factura,
            p.item,
            p.unidades,
            (p.envase ?? "").toLocaleUpperCase(),
            (p.marca ?? "").toLocaleUpperCase(),
            p.precio_unitario,
          ]
            .map(clean)
            .join("\t")
        )
        .join("\n");

      await navigator.clipboard.writeText(tsv);
      setStatus(id ? "copied" : "missing");
    } catch {
      setStatus("error");
    }
    setTimeout(() => setStatus("idle"), 3000);
  }

  const labels = {
    idle: "Copiar datos a TSV",
    loading: "Copiando...",
    copied: "¡Copiado!",
    missing: "Copiado (sin ID de cliente)",
    error: "No se pudo copiar",
  };

  return (
    <button type="button" onClick={copy} disabled={!data?.productos?.length || status === "loading"}>
      {labels[status]}
    </button>
  );
}
