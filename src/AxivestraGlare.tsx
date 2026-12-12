import type { ReactNode } from "react";
import GlareHover from "./components/effects/GlareHover";

type AxivestraGlareProps = {
  enabled: boolean;
  className?: string;
  children: ReactNode;
};

/** Adds a one-shot hover sheen to selected primary actions; follows app motion preferences. */
export default function AxivestraGlare({ enabled, className = "", children }: AxivestraGlareProps) {
  if (!enabled) return children;

  return (
    <GlareHover
      width="fit-content"
      height="fit-content"
      background="transparent"
      borderColor="transparent"
      borderRadius="9px"
      glareColor="#c7a16a"
      glareOpacity={0.22}
      glareAngle={-45}
      glareSize={28}
      softness={0.72}
      variant="sheen"
      mode="hover"
      transitionDuration={420}
      rimGlint={false}
      playOnce={true}
      intro={false}
      className={className}
    >
      {children}
    </GlareHover>
  );
}
