export default function Spinner({ text }: { text: string }) {
  return (
    <div className="spinner-box" role="status" aria-live="polite">
      <div className="spinner" />
      <p>{text}</p>
    </div>
  );
}
