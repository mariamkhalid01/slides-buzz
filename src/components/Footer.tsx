import React from "react";
import { cn } from "@/utils/utils";

interface FooterProps {
  className?: string;
}

const Footer: React.FC<FooterProps> = ({ className }) => {
  return (
    <footer className={cn(
      "py-6 text-center text-muted-foreground/30 text-[10px] font-mono tracking-widest uppercase",
      className
    )}>
      &copy; {new Date().getFullYear()} SlideBuzz Interactive &bull; MK.1
    </footer>
  );
};

export default Footer;
