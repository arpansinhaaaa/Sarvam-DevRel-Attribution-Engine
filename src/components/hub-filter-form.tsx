import Link from "next/link";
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

  const selectClass =
    "mt-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm outline-none transition-colors focus:border-neutral-900";

  return (
    <form
      action={action}
      method="get"
      className="flex flex-wrap items-end gap-3 rounded-xl border border-neutral-200 bg-white p-4 shadow-sm"
    >
      <div>
        <label
          htmlFor="filter-preset"
          className="block text-xs font-medium text-neutral-700"
        >
          Date range
        </label>
        <select
          id="filter-preset"
          name="preset"
          defaultValue={dateRange.preset}
          className={selectClass}
        >
          {DATE_RANGE_PRESETS.map((preset) => (
            <option key={preset.value} value={preset.value}>
              {preset.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label
          htmlFor="filter-from"
          className="block text-xs font-medium text-neutral-700"
        >
          From (IST)
        </label>
        <input
          id="filter-from"
          name="from"
          type="date"
          defaultValue={dateRange.fromInput}
          className={selectClass}
        />
      </div>
      <div>
        <label
          htmlFor="filter-to"
          className="block text-xs font-medium text-neutral-700"
        >
          To (IST)
        </label>
        <input
          id="filter-to"
          name="to"
          type="date"
          defaultValue={dateRange.toInput}
          className={selectClass}
        />
      </div>
      {states.length > 0 ? (
        <div>
          <label
            htmlFor="filter-state"
            className="block text-xs font-medium text-neutral-700"
          >
            State / UT
          </label>
          <select
            id="filter-state"
            name="stateId"
            defaultValue={selected.stateId ?? ""}
            className={selectClass}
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
          <label
            htmlFor="filter-city"
            className="block text-xs font-medium text-neutral-700"
          >
            City
          </label>
          <select
            id="filter-city"
            name="cityId"
            defaultValue={selected.cityId ?? ""}
            className={selectClass}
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
          <label
            htmlFor="filter-college"
            className="block text-xs font-medium text-neutral-700"
          >
            College
          </label>
          <select
            id="filter-college"
            name="collegeId"
            defaultValue={selected.collegeId ?? ""}
            className={`${selectClass} max-w-56`}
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
          <label
            htmlFor="filter-event-type"
            className="block text-xs font-medium text-neutral-700"
          >
            Event type
          </label>
          <select
            id="filter-event-type"
            name="eventType"
            defaultValue={selected.eventType ?? ""}
            className={selectClass}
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
          <label
            htmlFor="filter-campaign"
            className="block text-xs font-medium text-neutral-700"
          >
            Campaign
          </label>
          <select
            id="filter-campaign"
            name="campaignId"
            defaultValue={selected.campaignId ?? ""}
            className={selectClass}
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
          <label
            htmlFor="filter-status"
            className="block text-xs font-medium text-neutral-700"
          >
            Ambassador status
          </label>
          <select
            id="filter-status"
            name="status"
            defaultValue={selected.status ?? ""}
            className={selectClass}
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
      <button
        type="submit"
        className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
      >
        Apply filters
      </button>
      <Link
        href={action}
        className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium text-neutral-800 transition-colors hover:bg-neutral-50"
      >
        Reset
      </Link>
    </form>
  );
}
