import { PageHeading } from "@/components/page-heading";
import { SimulationControlCentre } from "@/components/simulation/simulation-control-centre";

export default function SimulationCentrePage() {
  return (
    <div>
      <PageHeading
        eyebrow="Simulation control centre"
        title="Demonstrate assessment tracking"
        description="Load the prepared scenario, advance its demo clock, and follow the same record through student, institutional and verification views."
      />
      <SimulationControlCentre />
    </div>
  );
}
