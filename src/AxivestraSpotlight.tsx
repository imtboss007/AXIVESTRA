import type { ReactNode } from "react";
import SpotlightCard from "./components/effects/SpotlightCard";

type AxivestraSpotlightProps = {
  enabled: boolean;
  className?: string;
  children: ReactNode;
};

/** Applies the React Bits spotlight only when AXIVESTRA's in-app motion setting allows it. */
export default function AxivestraSpotlight({ enabled, className = "", children }: AxivestraSpotlightProps) {
  if (!enabled) return <div className={className}>{children}</div>;

  return (
    <SpotlightCard
      className={className}
      theme="light"
      spotlightColor="#b99a68"
      intensity={0.14}
      spotlightSize={250}
      softness={0.9}
      borderGlow={0.18}
      proximity={0}
      smoothing={0.18}
      ambient={false}
      flare={false}
      grain={0}
    >
      {children}
    </SpotlightCard>
  );
}
