import Link from "next/link";
import { buttonPrimary, buttonSecondary, selectClass } from "@/components/ui";
import type {
  CampaignOption,
  CityOption,
  CollegeOption,
  StateOption,
} from "@/db/services/geography";
import { DATE_RANGE_PRESETS, type ResolvedDateRange } from "@/lib/date-range";
import { EVENT_TYPES } from "@/lib/events";

const STATUS_OPTIONS = [
  "pending",
  "active",
  "inactive",
  "suspended",
  "archived",
] as const;

export default function HubFilterForm({
  action,
  dateRange,
  states,
  cities,
  colleges,
  campaigns,
  selected,
  showStatus = false,
  showEventType = true,
}: {
  action: string;
  dateRange: ResolvedDateRange;
  states: StateOption[];
  cities: CityOption[];
  colleges: CollegeOption[];
  campaigns: CampaignOption[];
  selected: {
    stateId?: string | null;
    cityId?: string | null;
    collegeId?: string | null;
    eventType?: string | null;
    campaignId?: string | null;
    status?: string | null;
  };
  showStatus?: boolean;
  showEventType?: boolean;
}) {
  const cityOptions = selected.stateId
    ? cities.filter((city) => city.stateId === selected.stateId)
    : cities;
  const collegeOptions = colleges.filter((college) => {
    if (selected.cityId) return college.cityId === selected.cityId;
    if (selected.stateId) return college.stateId === selected.stateId;
    return true;
  });

  const inputClass =
    "mt-1 min-h-11 w-full rounded-control border border-border bg-surface px-3 py-1.5 text-sm text-ink transition-colors focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";
  const fieldLabelClass = "block text-xs font-semibold text-ink";

  return (
    <form
      action={action}
      method="get"
      className="grid grid-cols-1 gap-3 rounded-panel border border-line bg-surface p-4 shadow-panel sm:grid-cols-2 lg:flex lg:flex-wrap lg:items-end"
    >
      <div className="min-w-0">
        <label htmlFor="filter-preset" className={fieldLabelClass}>
          Date range
        </label>
        <select
          id="filter-preset"
          name="preset"
          defaultValue={dateRange.preset}
          className={`mt-1 w-full ${selectClass}`}
        >
          {DATE_RANGE_PRESETS.map((preset) => (
            <option key={preset.value} value={preset.value}>
              {preset.label}
            </option>
          ))}
        </select>
      </div>
      <div className="min-w-0">
        <label htmlFor="filter-from" className={fieldLabelClass}>
          From (IST)
        </label>
        <input
          id="filter-from"
          name="from"
          type="date"
          defaultValue={dateRange.fromInput}
          className={inputClass}
        />
      </div>
      <div className="min-w-0">
        <label htmlFor="filter-to" className={fieldLabelClass}>
          To (IST)
        </label>
        <input
          id="filter-to"
          name="to"
          type="date"
          defaultValue={dateRange.toInput}
          className={inputClass}
        />
      </div>
      {states.length > 0 ? (
        <div>
          <label htmlFor="filter-state" className={fieldLabelClass}>
            State / UT
          </label>
          <select
            id="filter-state"
            name="stateId"
            defaultValue={selected.stateId ?? ""}
            className={`mt-1 w-full ${selectClass}`}
          >
            <option value="">All</option>
            {states.map((state) => (
              <option key={state.id} value={state.id}>
                {state.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {cities.length > 0 ? (
        <div>
          <label htmlFor="filter-city" className={fieldLabelClass}>
            City
          </label>
          <select
            id="filter-city"
            name="cityId"
            defaultValue={selected.cityId ?? ""}
            className={`mt-1 w-full ${selectClass}`}
          >
            <option value="">All</option>
            {cityOptions.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {colleges.length > 0 ? (
        <div>
          <label htmlFor="filter-college" className={fieldLabelClass}>
            College
          </label>
          <select
            id="filter-college"
            name="collegeId"
            defaultValue={selected.collegeId ?? ""}
            className={`mt-1 w-full lg:max-w-56 ${selectClass}`}
          >
            <option value="">All</option>
            {collegeOptions.map((college) => (
              <option key={college.id} value={college.id}>
                {college.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {showEventType ? (
        <div>
          <label htmlFor="filter-event-type" className={fieldLabelClass}>
            Event type
          </label>
          <select
            id="filter-event-type"
            name="eventType"
            defaultValue={selected.eventType ?? ""}
            className={`mt-1 w-full ${selectClass}`}
          >
            <option value="">All</option>
            {EVENT_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {campaigns.length > 0 ? (
        <div>
          <label htmlFor="filter-campaign" className={fieldLabelClass}>
            Campaign
          </label>
          <select
            id="filter-campaign"
            name="campaignId"
            defaultValue={selected.campaignId ?? ""}
            className={`mt-1 w-full ${selectClass}`}
          >
            <option value="">All</option>
            {campaigns.map((campaign) => (
              <option key={campaign.id} value={campaign.id}>
                {campaign.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {showStatus ? (
        <div>
          <label htmlFor="filter-status" className={fieldLabelClass}>
            Ambassador status
          </label>
          <select
            id="filter-status"
            name="status"
            defaultValue={selected.status ?? ""}
            className={`mt-1 w-full ${selectClass}`}
          >
            <option value="">All</option>
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      <button type="submit" className={buttonPrimary}>
        Apply filters
      </button>
      <Link href={action} className={buttonSecondary}>
        Reset
      </Link>
    </form>
  );
}
