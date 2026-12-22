"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const MIN_ZOOM = 0.2;
const MAX_ZOOM = 8;

export default function ImageViewer({
  src,
  isPdf = false,
  onClose,
  actions,
  children,
}: {
  src: string;
  isPdf?: boolean;
  onClose: () => void;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, y: 0 });

  const clamp = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
  const rotate = () => setRotation((r) => r + 90);
  const reset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
  };

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.ctrlKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        setRotation((r) => r + 90);
      } else if (e.key === "Escape") {
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  // Listener nativo: React registra onWheel como pasivo y no permite preventDefault.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    function onWheel(e: WheelEvent) {
      e.preventDefault();
      setZoom((z) => clamp(z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
    }
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <div className="viewer" role="dialog" aria-modal="true" aria-label="Visor de factura">
      <div className="viewer-image">
        {isPdf ? (
          <iframe className="viewer-pdf" src={src} title="Factura PDF" />
        ) : (
          <>
        <div className="viewer-toolbar">
          <button type="button" onClick={() => setZoom((z) => clamp(z * 1.25))} title="Acercar">+</button>
          <button type="button" onClick={() => setZoom((z) => clamp(z / 1.25))} title="Alejar">−</button>
          <button type="button" onClick={rotate} title="Rotar (Ctrl + R)">⟳ Rotar</button>
          <button type="button" onClick={reset} title="Restablecer">Restablecer</button>
          <span className="viewer-zoom">{Math.round(zoom * 100)}%</span>
        </div>
        <div
          ref={stage}
          className={`viewer-stage ${dragging ? "grabbing" : ""}`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
            setDragging(true);
          }}
          onPointerMove={(e) => {
            if (dragging) setOffset({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y });
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          onDoubleClick={reset}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt="Factura"
            draggable={false}
            style={{
              transform: `translate(${offset.x}px, ${offset.y}px) rotate(${rotation}deg) scale(${zoom})`,
            }}
          />
        </div>
        <small className="viewer-hint">Rueda: zoom · Arrastrar: mover · Ctrl + R: rotar · Doble clic: restablecer · Esc: cerrar</small>
          </>
        )}
      </div>

      <aside className="viewer-data">
        <div className="viewer-actions">
          {actions}
          <button type="button" className="viewer-close" onClick={onClose}>Cerrar ✕</button>
        </div>
        {children}
      </aside>
    </div>
  );
}
