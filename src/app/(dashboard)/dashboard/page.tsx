import { FormCard } from "@/components/forms/FormCard";
import LoggerMapLoader from "@/components/LoggerMapLoader";
import LatestLoggerInfo from "@/components/LatestLoggerInfo";

export default function Home() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <FormCard
        title="Map"
        description="Location of the selected logger."
      >
        <LoggerMapLoader />
      </FormCard>

      <FormCard
        title="Latest Logger Information"
      >
        <LatestLoggerInfo />
      </FormCard>
    </div>
  );
}
