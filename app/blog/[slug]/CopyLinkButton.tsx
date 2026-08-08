'use client';

export function CopyLinkButton() {
  return (
    <button
      onClick={() => navigator.clipboard.writeText(window.location.href)}
      className="px-4 py-1.5 text-sm border rounded hover:bg-gray-50 transition-colors"
    >
      Salin Link
    </button>
  );
}
