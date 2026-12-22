"use client";

import { useCallback, useState } from "react";
import ImageViewer from "@/components/ImageViewer";
import Spinner from "@/components/Spinner";
import CopyTsvButton from "@/components/CopyTsvButton";
import Result, { type Invoice } from "@/components/Result";

const MAX_SIZE = 10 * 1024 * 1024;

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [data, setData] = useState<Invoice | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const closeViewer = useCallback(() => setViewerOpen(false), []);
  const isPdf = file?.type === "application/pdf";

  function selectFile(selected?: File) {
    if (!selected) return;
    if (!selected.type.startsWith("image/") && selected.type !== "application/pdf") {
      return setError("El archivo debe ser una imagen o un PDF.");
    }
    if (selected.size > MAX_SIZE) return setError("El archivo no puede superar los 10 MB.");

    if (preview) URL.revokeObjectURL(preview);
    setFile(selected);
    setPreview(URL.createObjectURL(selected));
    setData(null);
    setError("");
  }

  async function analyze() {
    if (!file) return;
    setLoading(true);
    setError("");
    setData(null);

    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/ocr", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Ocurrió un error inesperado.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Lector de facturas</h1>
      <p className="muted">Subí la foto o el PDF de una factura para extraer sus datos.</p>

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
          selectFile(e.dataTransfer.files[0]);
        }}
      >
        <input
          type="file"
          accept="image/*,application/pdf"
          hidden
          disabled={loading}
          onChange={(e) => selectFile(e.target.files?.[0])}
        />
        {preview && isPdf ? (
          <span>📄 PDF seleccionado</span>
        ) : preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Vista previa de la factura" />
        ) : (
          <span>Arrastrá una imagen o un PDF acá o hacé clic para elegirlo</span>
        )}
        {file && <small>{file.name} · clic para cambiar</small>}
      </label>

      <div className="actions">
        <button
          onClick={() => {
            setViewerOpen(true);
            analyze();
          }}
          disabled={!file || loading}
        >
          {loading ? "Analizando..." : "Analizar factura"}
        </button>
        <CopyTsvButton data={data} />
      </div>

      {!viewerOpen && data && <button onClick={() => setViewerOpen(true)}>Abrir visor</button>}
      {!viewerOpen && error && <p className="error" role="alert">{error}</p>}

      {viewerOpen && preview && (
        <ImageViewer src={preview} isPdf={isPdf} onClose={closeViewer} actions={<CopyTsvButton data={data} />}>
          {loading && <Spinner text="Analizando la factura, puede tardar unos segundos..." />}
          {error && <p className="error" role="alert">{error}</p>}
          {data && <Result data={data} />}
        </ImageViewer>
      )}
    </main>
  );
}
