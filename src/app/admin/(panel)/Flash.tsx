export default function Flash({ saved, error }: { saved?: string; error?: string }) {
  if (error) return <p className="notice error" role="alert">{error}</p>;
  if (saved) return <p className="notice ok" role="status">Saved. The live site is updated.</p>;
  return null;
}
