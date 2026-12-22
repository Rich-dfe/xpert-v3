import { sensorConfigOptions } from "@/config/sensorConfigOptions";
import { AuditActivity } from "@/types/audit";
import { Group } from "@/types/group";

// The "resource" saved with each audit record and what to call it on screen
const activityLabels: Record<string, string> = {
  logger_config: "Logger config updated",
  sensor_config: "Sensor config updated",
  logger_calibration: "Calibration updated",
  logger_group: "Moved to another group",
};

// Ids that are the same for every activity on a logger, so aren't worth showing
const hiddenFields = ["loggerId", "loggerUid", "typeId"];

// Codes saved by the calibration forms, with the same wording the forms use
const mptUnits: Record<string, string> = { 0: "%", 1: "mm" };

const parUnits: Record<string, string> = {
  1: "umol m-² s-¹",
  2: "mmol m-² s-¹",
  3: "W m-²",
  4: "lux",
};

const soilTypes: Record<string, string> = {
  1: "Sand",
  2: "Loamy Sand",
  3: "Sandy Loam",
  4: "Loam",
  5: "Silt Loam",
  6: "Silt",
  7: "Sandy Clay Loam",
  8: "Clay Loam",
  9: "Silt Clay Loam",
  10: "Silt Clay",
  11: "Sand Clay",
  12: "Clay",
  13: "Custom",
  14: "Soil Test",
};

export interface AuditDetail {
  label: string;
  value: string;
}

export function getActivityLabel(resource: string) {
  return activityLabels[resource] ?? resource;
}

export function getAuditUserName(activity: AuditActivity) {
  return activity.userName ?? `User ${activity.userId}`;
}

// Turn the saved data into label / value pairs for display
export function getAuditDetails(
  activity: AuditActivity,
  groups: Group[],
  dateFormatter: Intl.DateTimeFormat,
): AuditDetail[] {
  const details: AuditDetail[] = [];

  for (const [field, value] of Object.entries(activity.data ?? {})) {
    if (hiddenFields.includes(field)) {
      continue;
    }

    // Multi profile calibrations hold a list of sensors, each with its own settings
    if (field === "sensors" && Array.isArray(value)) {
      value.forEach((sensor, index) => {
        for (const [sensorField, sensorValue] of Object.entries(sensor ?? {})) {
          details.push({
            label: `Sensor ${index + 1} ${fieldToLabel(sensorField).toLowerCase()}`,
            value:
              sensorField === "soilType"
                ? (soilTypes[String(sensorValue)] ?? formatValue(sensorValue))
                : formatValue(sensorValue),
          });
        }
      });
      continue;
    }

    details.push({
      label: field === "groupId" ? "Group" : fieldToLabel(field),
      value: formatField(field, value, activity.data, groups, dateFormatter),
    });
  }

  // The fields are stored in no particular order, so sort them to make activities easy to compare
  return details.sort((a, b) => a.label.localeCompare(b.label));
}

function formatField(
  field: string,
  value: unknown,
  data: Record<string, unknown>,
  groups: Group[],
  dateFormatter: Intl.DateTimeFormat,
) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  switch (field) {
    case "startDate":
    case "stopDate":
      return Number(value) > 0
        ? dateFormatter.format(new Date(Number(value) * 1000))
        : "—";

    case "loggingInterval":
      return Number(value) < 60
        ? `${value} seconds`
        : `${Number(value) / 60} minutes`;

    case "testDuration":
      return `${Number(value) / 60} minutes`;

    case "calType":
      return value ? "Volumetric" : "% of Saturation";

    case "calcMethod":
      return value ? "User Defined" : "Calculated";

    case "units": {
      const units = Number(data.typeId) === 4161 ? mptUnits : parUnits;

      return units[String(value)] ?? String(value);
    }

    case "groupId":
      // -1 is the "Show all loggers" option in the sidebar
      if (Number(value) === -1) {
        return "All loggers";
      }

      return (
        groups.find((group) => group.id === Number(value))?.groupName ??
        `Group ${value}`
      );

    case "sensorSetting": {
      const config =
        sensorConfigOptions[
          Number(data.typeId) as keyof typeof sensorConfigOptions
        ];
      const option = config?.options.find(
        (option) => Number(option.value) === Number(value),
      );

      return option ? `${config.label}: ${option.label}` : String(value);
    }

    default:
      return formatValue(value);
  }
}

function formatValue(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return typeof value === "object" ? JSON.stringify(value) : String(value);
}

// e.g. "firstReadingLogger" becomes "First reading logger"
function fieldToLabel(field: string) {
  const words = field.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();

  return words.charAt(0).toUpperCase() + words.slice(1);
}
