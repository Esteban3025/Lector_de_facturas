"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import ImageViewer from "@/components/ImageViewer";
import Spinner from "@/components/Spinner";
import CopyTsvButton from "@/components/CopyTsvButton";
import Result, { type Invoice } from "@/components/Result";

const MAX_SIZE = 10 * 1024 * 1024;
const CONCURRENCY = 3;

type Item = {
  id: number;
  file: File;
  preview: string;
  isPdf: boolean;
  status: "pending" | "loading" | "done" | "error";
  data: Invoice[];
  error: string;
};

const statusLabels = { pending: "Pendiente", loading: "Analizando...", done: "Analizada", error: "Error" };
const statusBadges = { pending: "revision", loading: "revision", done: "ok", error: "error" };

let nextId = 1;

export default function Home() {
  const [items, setItems] = useState<Item[]>([]);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [invoiceIndex, setInvoiceIndex] = useState(0);
  const [viewerOpen, setViewerOpen] = useState(false);
  const closeViewer = useCallback(() => setViewerOpen(false), []);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const selected = items.find((i) => i.id === selectedId) ?? null;
  const currentIndex = selected ? Math.min(invoiceIndex, Math.max(selected.data.length - 1, 0)) : 0;
  const invoice = selected?.data[currentIndex] ?? null;
  const analyzing = items.some((i) => i.status === "loading");
  const pendingCount = items.filter((i) => i.status === "pending" || i.status === "error").length;

  useEffect(() => {
    return () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.preview));
  }, []);

  function update(id: number, patch: Partial<Item>) {
    setItems((current) => current.map((i) => (i.id === id ? { ...i, ...patch } : i)));
  }

  function updateInvoice(id: number, index: number, next: Invoice) {
    setItems((current) =>
      current.map((i) => (i.id === id ? { ...i, data: i.data.map((d, j) => (j === index ? next : d)) } : i))
    );
  }

  function addFiles(list?: FileList | null) {
    if (!list?.length) return;
    const added: Item[] = [];
    const rejected: string[] = [];

    for (const file of Array.from(list)) {
      const isPdf = file.type === "application/pdf";
      if (!isPdf && !file.type.startsWith("image/")) {
        rejected.push(`${file.name}: debe ser una imagen o un PDF`);
      } else if (file.size > MAX_SIZE) {
        rejected.push(`${file.name}: supera los 10 MB`);
      } else {
        added.push({
          id: nextId++,
          file,
          preview: URL.createObjectURL(file),
          isPdf,
          status: "pending",
          data: [],
          error: "",
        });
      }
    }

    setError(rejected.join(" · "));
    if (added.length) setItems((current) => [...current, ...added]);
  }

  function remove(id: number) {
    const item = items.find((i) => i.id === id);
    if (!item || item.status === "loading") return;
    URL.revokeObjectURL(item.preview);
    setItems((current) => current.filter((i) => i.id !== id));
    if (selectedId === id) {
      setSelectedId(null);
      setViewerOpen(false);
    }
  }

  async function analyzeOne(item: Item) {
    update(item.id, { status: "loading", error: "", data: [] });
    try {
      const body = new FormData();
      body.append("file", item.file);
      const res = await fetch("/api/ocr", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      if (!Array.isArray(json.facturas) || !json.facturas.length) {
        throw new Error("No se detectó ninguna factura en el archivo.");
      }
      update(item.id, { status: "done", data: json.facturas });
    } catch (e) {
      update(item.id, {
        status: "error",
        error: e instanceof Error ? e.message : "Ocurrió un error inesperado.",
      });
    }
  }

  async function analyzeAll() {
    const queue = items.filter((i) => i.status === "pending" || i.status === "error");
    if (!queue.length) return;
    setError("");
    setSelectedId(queue[0].id);
    setInvoiceIndex(0);
    setViewerOpen(true);

    const worker = async () => {
      for (let item = queue.shift(); item; item = queue.shift()) await analyzeOne(item);
    };
    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, worker));
  }

  function downloadCurrent() {
    if (!selected) return;
    const nro = (invoice?.factura?.nro_factura ?? "").trim().replace(/[\\/:*?"<>|\x00-\x1f]+/g, "-");
    const ext = selected.file.name.match(/\.[^./\\]+$/)?.[0] ?? (selected.isPdf ? ".pdf" : "");
    const a = document.createElement("a");
    a.href = selected.preview;
    a.download = nro ? `${nro}${ext}` : selected.file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function open(id: number, index = 0) {
    setSelectedId(id);
    setInvoiceIndex(index);
    setViewerOpen(true);
  }

  return (
    <main>
      <h1>Lector de facturas</h1>
      <p className="muted">Subí una o varias fotos o PDFs de facturas para extraer sus datos.</p>

      <label
        className={`dropzone ${dragging ? "dragging" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <input
          type="file"
          accept="image/*,application/pdf"
          multiple
          hidden
          onChange={(e) => {
            addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <span>Arrastrá imágenes o PDFs acá o hacé clic para elegirlos</span>
        {items.length > 0 && <small>{items.length} archivo(s) · clic para agregar más</small>}
      </label>

      {items.length > 0 && (
        <ul className="invoice-list">
          {items.map((item, index) => (
            <li key={item.id} className="invoice-row">
              <button type="button" className="invoice-thumb" onClick={() => open(item.id)} title="Ver factura">
                {item.isPdf ? (
                  <span>📄</span>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.preview} alt={`Factura ${index + 1}`} />
                )}
              </button>
              <div className="invoice-info">
                <strong>{item.file.name}</strong>
                <span className={`badge ${statusBadges[item.status]}`}>{statusLabels[item.status]}</span>
                {item.status === "done" && item.data.length > 1 && <small>{item.data.length} facturas detectadas</small>}
                {item.status === "error" && <small className="error-text">{item.error}</small>}
              </div>
              <div className="invoice-actions">
                {item.status === "done" && <button type="button" onClick={() => open(item.id)}>Ver / editar</button>}
                <button
                  type="button"
                  className="secondary"
                  onClick={() => remove(item.id)}
                  disabled={item.status === "loading"}
                  title="Quitar"
                >
                  ✕
                </button>
              </div>
              {item.status === "done" && (
                <ul className="invoice-sub">
                  {item.data.map((invoice, i) => (
                    <li key={i}>
                      <button type="button" className="link" onClick={() => open(item.id, i)}>
                        <strong>{item.data.length > 1 ? `Factura ${i + 1}` : "Factura"}</strong>
                        <span>
                          {invoice.factura?.nro_factura ? `N° ${invoice.factura.nro_factura}` : "sin N°"}
                          {invoice.factura?.proveedor ? ` · ${invoice.factura.proveedor}` : ""}
                          {` · ${invoice.productos?.length ?? 0} producto(s)`}
                        </span>
                      </button>
                      <CopyTsvButton data={invoice} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="actions">
        <button onClick={analyzeAll} disabled={!pendingCount || analyzing}>
          {analyzing
            ? "Analizando..."
            : items.length > 1
              ? `Analizar ${pendingCount} archivo(s)`
              : "Analizar factura"}
        </button>
      </div>

      {!viewerOpen && error && <p className="error" role="alert">{error}</p>}

      {viewerOpen && selected && (
        <ImageViewer
          key={selected.id}
          src={selected.preview}
          isPdf={selected.isPdf}
          onClose={closeViewer}
          actions={
            <>
              <CopyTsvButton data={invoice} />
              <button type="button" onClick={downloadCurrent}>Descargar imagen</button>
            </>
          }
        >
          {items.length > 1 && (
            <nav className="invoice-tabs" aria-label="Archivos">
              {items.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={`tab ${item.id === selected.id ? "active" : ""}`}
                  onClick={() => open(item.id)}
                  title={item.file.name}
                >
                  {index + 1}. {item.file.name}
                </button>
              ))}
            </nav>
          )}
          {selected.data.length > 1 && (
            <nav className="invoice-tabs" aria-label="Facturas del archivo">
              {selected.data.map((inv, i) => (
                <button
                  key={i}
                  type="button"
                  className={`tab ${i === currentIndex ? "active" : ""}`}
                  onClick={() => setInvoiceIndex(i)}
                  title={inv.factura?.nro_factura ?? undefined}
                >
                  Factura {i + 1}
                  {inv.factura?.nro_factura ? ` · ${inv.factura.nro_factura}` : ""}
                </button>
              ))}
            </nav>
          )}
          {selected.status === "pending" && <p className="muted">Este archivo todavía no fue analizado.</p>}
          {selected.status === "loading" && <Spinner text="Analizando la factura, puede tardar unos segundos..." />}
          {selected.status === "error" && <p className="error" role="alert">{selected.error}</p>}
          {invoice && <Result data={invoice} onChange={(next) => updateInvoice(selected.id, currentIndex, next)} />}
        </ImageViewer>
      )}
    </main>
  );
}
