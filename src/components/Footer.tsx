import React from "react";
import { cn } from "@/utils/utils";

interface FooterProps {
  className?: string;
}

const Footer: React.FC<FooterProps> = ({ className }) => {
  const year = new Date().getFullYear();

  return (
    <footer
      className={cn(
        "w-full py-4 text-center text-[11px] font-mono uppercase tracking-[0.28em] text-muted-foreground/70",
        className
      )}
    >
      <span className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4">
        <span>&copy; {year} SlideBuzz Interactive</span>
        <span aria-hidden="true">•</span>
        <span>Live classrooms, real time buzz</span>
      </span>
    </footer>
  );
};

export default Footer;
