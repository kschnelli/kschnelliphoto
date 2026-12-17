"use client";

export default function ConfirmButton({ label, message }: { label: string; message: string }) {
  return (
    <button
      className="btn-small danger"
      onClick={(e) => { if (!confirm(message)) e.preventDefault(); }}
    >
      {label}
    </button>
  );
}
