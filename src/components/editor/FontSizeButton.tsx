import { ReactNode } from "react";

interface FontSizeButtonProps {
  onClick: () => void;
  title: string;
  children: ReactNode;
}

export function FontSizeButton({
  onClick,
  title,
  children,
}: FontSizeButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      className="h-full w-6 flex items-center justify-center text-text-dim hover:text-text hover:bg-surface-3 transition-colors flex-shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
    >
      {children}
    </button>
  );
}
