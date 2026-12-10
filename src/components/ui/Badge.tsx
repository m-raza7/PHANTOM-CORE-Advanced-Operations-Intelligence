interface Props {
  children: React.ReactNode;
  variant?: "success" | "warning" | "danger" | "info" | "neutral";
}

const variants = {
  success: "bg-core-green/10 text-core-green border-core-green/20",
  warning: "bg-core-amber/10 text-core-amber border-core-amber/20",
  danger: "bg-core-red/10 text-core-red border-core-red/20",
  info: "bg-core-cyan/10 text-core-cyan border-core-cyan/20",
  neutral: "bg-slate-500/10 text-slate-400 border-slate-500/20",
};

export default function Badge({ children, variant = "neutral" }: Props) {
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-1 text-[9px] font-bold tracking-wider ${variants[variant]}`}
    >
      {children}
    </span>
  );
}
