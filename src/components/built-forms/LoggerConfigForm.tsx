"use client";
import { useApplicationContext } from "@/context/ApplicationContext";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  loggerConfigSettingsSchema,
  LoggerConfigSettingValues,
} from "@/schemas/loggerConfigSettings";
import { FormTextField } from "../forms/FormTextField";
import { FormTextarea } from "../forms/FormTextarea";
import { FormSelect } from "../forms/FormSelect";
import { FormReadonlyField } from "../forms/FormReadonlyField";
import { DateTimePicker } from "../forms/DateTimePicker";
import { FormSwitch } from "../forms/FormSwitch";
import { FormLoggingInterval } from "../forms/FormLoggingInterval";
import { calculateStopDate } from "@/lib/helpers";
import {
  useUpdateLoggerConfigSettings,
  useFetchLoggerConfigSettings,
} from "@/hooks/useLogger";
import { UpdateLoggerConfigSettingsPayload } from "@/types/logger";
import { Spinner } from "../ui/spinner";
import { toast } from "sonner";
import { Input } from "../ui/input";
import { Button } from "@/components/ui/button";

export default function LoggerConfigSettingsForm() {
  const [timezone, setTimezone] = useState("Pacific/Auckland");

  const {
    selectedLoggerId,
    selectedLoggerUid,
    selectedGroupId,
    loggerSettingsVersion,
    setLoggerSettingsVersion,
  } = useApplicationContext();
  const {
    mutate,
    isPending: isUpdatePending,
    isSuccess: isUpdateSuccess,
    isError: isUpdateError,
    error: updateError,
  } = useUpdateLoggerConfigSettings();
  const {
    data: fetchData,
    isLoading: isFetchLoading,
    isError: isFetchError,
    error: fetchError,
  } = useFetchLoggerConfigSettings(selectedLoggerId);

  const form = useForm<LoggerConfigSettingValues>({
    resolver: zodResolver(loggerConfigSettingsSchema),

    defaultValues: {
      loggerName: "",
      continuousLogging: false,
      startDate: undefined,
      stopDate: undefined,
      loggerNotes: "",
      loggingInterval: 600,
      timezone: "0",
      applyToGroup: false,
    },
  });

  function onSubmit(values: LoggerConfigSettingValues) {
    const payload: UpdateLoggerConfigSettingsPayload = {
      ...values,

      startDate: values.startDate
        ? Math.floor(values.startDate.getTime() / 1000)
        : 0,

      stopDate: values.stopDate
        ? Math.floor(values.stopDate.getTime() / 1000)
        : 0,

      //Grab the selected logger id form the application context.
      loggerId: selectedLoggerId,
      loggerUid: selectedLoggerUid,
      groupId: selectedGroupId,
    };

    // Send payload to the API here
    mutate(
      { data: payload },
      {
        onSuccess: () => {
          toast.success("Logger configuration saved successfully!");
        },
        onError: (error) => {
          toast.error("Failed to save configuration", {
            description: error?.message || "Please try again.",
          });
        },
      },
    );

    console.log("isUpdateSuccess", isUpdateSuccess);
    console.log("isUpdateError", isUpdateError);
    console.log("API Error", updateError);
  }

  const startDate = form.watch("startDate");
  const stopDate = form.watch("stopDate");
  const continuousLoggingState = form.watch("continuousLogging");
  const loggingIntervalValue = form.watch("loggingInterval");
  const continuousLoggingAllowed = loggingIntervalValue >= 60;

  // useEffect(() => {
  //   if (fetchData) {
  //     console.log("Fetched config data", fetchData);
  //   }
  // }, [fetchData, form]);

  useEffect(() => {
    if (fetchData?.length) {
      //console.log("FETCHED DATA", fetchData[0]);
      const data = fetchData[0];
      //Set the version number in the application context
      setLoggerSettingsVersion(data.loggerSettingsVersion);
      //Set the sensor typeId in the application context

      form.reset({
        continuousLogging: data.stopDate === 0,
        startDate:
          data.startDate === 0 ? undefined : new Date(data.startDate * 1000),
        stopDate:
          data.stopDate === 0 ? undefined : new Date(data.stopDate * 1000),
        loggerNotes: data.loggerNotes === null ? "" : data.loggerNotes,
        loggingInterval: data.loggingInterval,
        timezone: data.timezone,
        applyToGroup: false,
        loggerName: data.loggerName,
      });
    }
  }, [fetchData, form]);

  useEffect(() => {
    // Condition 3:
    // Intervals below 60 seconds cannot use continuous logging.
    if (loggingIntervalValue < 60) {
      form.setValue("continuousLogging", false, {
        shouldValidate: true,
      });

      // A start date is required before we can calculate a stop date.
      if (!startDate) {
        return;
      }

      const calculatedStopDate = calculateStopDate(
        startDate,
        loggingIntervalValue,
      );

      if (!calculatedStopDate) {
        return;
      }

      form.setValue("stopDate", calculatedStopDate, {
        shouldValidate: true,
      });

      return;
    }

    // Condition 1:
    // Continuous logging is enabled and the interval is 60 seconds or more.
    if (continuousLoggingState) {
      form.setValue("startDate", undefined);
      form.setValue("stopDate", undefined);
      return;
    }

    // Condition 2:
    // continuousLogging is false and interval is 60 seconds or more.
    // Do nothing here.
    // The user is allowed to enter both dates.
  }, [continuousLoggingState, loggingIntervalValue, startDate, form]);

  return (
    <form
      onSubmit={form.handleSubmit(onSubmit, (errors) => {
        console.log("Validation errors:", errors);
      })}
      className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start"
    >
      <div className="md:col-span-2">
        <div className="text-muted-foreground text-sm py-1">
          Server Settings Version: {loggerSettingsVersion}
        </div>
        <FormTextField<LoggerConfigSettingValues>
          name="loggerName"
          label="Logger Name"
          placeholder="Enter logger name"
          control={form.control}
        />
      </div>

      <div>
        <FormLoggingInterval
          name="loggingInterval"
          value={form.watch("loggingInterval")}
          onChange={(value) =>
            form.setValue("loggingInterval", value, {
              shouldValidate: true,
            })
          }
          error={form.formState.errors.loggingInterval?.message}
        />
      </div>

      <div>
        <FormSwitch
          name="continuousLogging"
          label="Logging Mode"
          checked={form.watch("continuousLogging")}
          onCheckedChange={(value) => form.setValue("continuousLogging", value)}
          helpText={
            continuousLoggingState
              ? "Always logging: recommended"
              : "Controlled by Start/Stop dates."
          }
          checkedLabel="Continuous"
          uncheckedLabel="Timed"
          disabled={!continuousLoggingAllowed}
        />
      </div>
      {/* //############################################
      // Start Date Time Picker
      //########################################### */}

      <div className="max-w-sm space-y-4">
        {/* {startDate && (
          <p className="text-sm">
            Unix timestamp: {Math.floor(startDate.getTime() / 1000)}
          </p>
        )} */}
        <DateTimePicker
          name="startDate"
          label="Start date"
          value={startDate}
          onChange={(date) => {
            if (!date) {
              return;
            }

            form.setValue("startDate", date, {
              shouldValidate: true,
            });
          }}
          required={false}
          disabled={continuousLoggingState}
          error={form.formState.errors.startDate?.message}
        />

        {startDate && (
          <p className="text-sm">Selected: {startDate.toString()}</p>
        )}
      </div>

      {/* //############################################
      // Stop Date Time Picker
      //########################################### */}

      <div className="max-w-sm space-y-4">
        {/* {stopDate && (
          <p className="text-sm">
            Unix timestamp: {Math.floor(stopDate.getTime() / 1000)}
          </p>
        )} */}
        <DateTimePicker
          name="stopDate"
          label="Stop date"
          value={stopDate}
          onChange={(date) => {
            if (!date) {
              return;
            }

            form.setValue("stopDate", date, {
              shouldValidate: true,
            });
          }}
          required={false}
          disabled={continuousLoggingState || loggingIntervalValue < 60}
          error={form.formState.errors.stopDate?.message}
        />

        {stopDate && <p className="text-sm">Selected: {stopDate.toString()}</p>}
      </div>

      <div className="md:col-span-2">
        <FormSelect
          name="timezone"
          label="Timezone"
          value={form.watch("timezone")}
          onValueChange={(value) => form.setValue("timezone", value)}
          error={form.formState.errors.timezone?.message}
          placeholder="Please Select"
          options={[
            { value: "Etc/GMT+12", label: "UTC-12:00 (Baker Island)" },
            {
              value: "Pacific/Pago_Pago",
              label: "UTC-11:00 (Pago Pago, Samoa)",
            },
            {
              value: "Pacific/Honolulu",
              label: "UTC-10:00 (Honolulu, Hawaii)",
            },
            {
              value: "Pacific/Marquesas",
              label: "UTC-09:30 (Marquesas Islands)",
            },
            {
              value: "America/Anchorage",
              label: "UTC-09:00 / UTC-08:00 (Anchorage, Alaska)",
            },
            {
              value: "America/Los_Angeles",
              label: "UTC-08:00 / UTC-07:00 (Los Angeles, Pacific Time)",
            },
            {
              value: "America/Phoenix",
              label: "UTC-07:00 (Phoenix, Arizona - No DST)",
            },
            {
              value: "America/Denver",
              label: "UTC-07:00 / UTC-06:00 (Denver, Mountain Time)",
            },
            {
              value: "America/Chicago",
              label: "UTC-06:00 / UTC-05:00 (Chicago, Central Time)",
            },
            {
              value: "America/New_York",
              label: "UTC-05:00 / UTC-04:00 (New York, Eastern Time)",
            },
            {
              value: "America/Halifax",
              label: "UTC-04:00 / UTC-03:00 (Halifax, Atlantic Time)",
            },
            {
              value: "America/St_Johns",
              label: "UTC-03:30 / UTC-02:30 (St. John's, Newfoundland)",
            },
            {
              value: "America/Sao_Paulo",
              label: "UTC-03:00 (São Paulo, Buenos Aires)",
            },
            {
              value: "Atlantic/South_Georgia",
              label: "UTC-02:00 (South Georgia)",
            },
            {
              value: "Atlantic/Azores",
              label: "UTC-01:00 / UTC+00:00 (Azores, Cape Verde)",
            },
            {
              value: "Atlantic/Reykjavik",
              label: "UTC+00:00 (UTC, Reykjavik - No DST)",
            },
            {
              value: "Europe/London",
              label: "UTC+00:00 / UTC+01:00 (London, Dublin, Lisbon)",
            },
            {
              value: "Africa/Lagos",
              label: "UTC+01:00 (Lagos, Algiers - No DST)",
            },
            {
              value: "Europe/Paris",
              label: "UTC+01:00 / UTC+02:00 (Paris, Berlin, Rome)",
            },
            {
              value: "Africa/Johannesburg",
              label: "UTC+02:00 (Johannesburg, Cairo - No DST)",
            },
            {
              value: "Europe/Athens",
              label: "UTC+02:00 / UTC+03:00 (Athens, Bucharest, Helsinki)",
            },
            {
              value: "Europe/Moscow",
              label: "UTC+03:00 (Moscow, Istanbul, Riyadh)",
            },
            { value: "Asia/Tehran", label: "UTC+03:30 (Tehran)" },
            { value: "Asia/Dubai", label: "UTC+04:00 (Dubai, Baku)" },
            { value: "Asia/Kabul", label: "UTC+04:30 (Kabul)" },
            { value: "Asia/Karachi", label: "UTC+05:00 (Karachi, Tashkent)" },
            {
              value: "Asia/Kolkata",
              label: "UTC+05:30 (Mumbai, New Delhi, Colombo)",
            },
            { value: "Asia/Kathmandu", label: "UTC+05:45 (Kathmandu)" },
            { value: "Asia/Dhaka", label: "UTC+06:00 (Dhaka, Almaty)" },
            { value: "Asia/Yangon", label: "UTC+06:30 (Yangon)" },
            {
              value: "Asia/Bangkok",
              label: "UTC+07:00 (Bangkok, Jakarta, Hanoi)",
            },
            {
              value: "Asia/Singapore",
              label: "UTC+08:00 (Singapore, Beijing, Perth)",
            },
            { value: "Australia/Eucla", label: "UTC+08:45 (Eucla)" },
            { value: "Asia/Tokyo", label: "UTC+09:00 (Tokyo, Seoul)" },
            { value: "Australia/Darwin", label: "UTC+09:30 (Darwin - No DST)" },
            {
              value: "Australia/Adelaide",
              label: "UTC+09:30 / UTC+10:30 (Adelaide)",
            },
            {
              value: "Australia/Brisbane",
              label: "UTC+10:00 (Brisbane - No DST)",
            },
            {
              value: "Australia/Sydney",
              label: "UTC+10:00 / UTC+11:00 (Sydney, Melbourne)",
            },
            {
              value: "Australia/Lord_Howe",
              label: "UTC+10:30 / UTC+11:00 (Lord Howe Island)",
            },
            {
              value: "Pacific/Guadalcanal",
              label: "UTC+11:00 (Solomon Islands, Nouméa)",
            },
            {
              value: "Pacific/Norfolk",
              label: "UTC+11:00 / UTC+12:00 (Norfolk Island)",
            },
            { value: "Pacific/Fiji", label: "UTC+12:00 (Fiji - No DST)" },
            {
              value: "Pacific/Auckland",
              label: "UTC+12:00 / UTC+13:00 (Auckland, Wellington)",
            },
            {
              value: "Pacific/Chatham",
              label: "UTC+12:45 / UTC+13:45 (Chatham Islands)",
            },
            {
              value: "Pacific/Tongatapu",
              label: "UTC+13:00 (Nukuʻalofa, Tonga)",
            },
            {
              value: "Pacific/Kiritimati",
              label: "UTC+14:00 (Kiritimati, Line Islands)",
            },
          ]}
        />
      </div>

      <FormReadonlyField name="group" label="Group" value="Home" />

      <div>
        <FormSwitch
          name="applyToGroup"
          label="Apply to group"
          checked={form.watch("applyToGroup")}
          onCheckedChange={(value) => form.setValue("applyToGroup", value)}
          helpText="Apply to all loggers in group."
          checkedLabel="Yes"
          uncheckedLabel="No"
        />
      </div>

      <div className="md:col-span-2">
        <FormTextarea
          name="loggerNotes"
          label="Logger Notes"
          placeholder="Enter some notes"
          control={form.control}
        />
      </div>

      <Button type="submit" disabled={isUpdatePending}>
        {isUpdatePending ? (
          <>
            <Spinner data-icon="inline-start" />
            Saving...
          </>
        ) : (
          "Save"
        )}
      </Button>
    </form>
  );
}
