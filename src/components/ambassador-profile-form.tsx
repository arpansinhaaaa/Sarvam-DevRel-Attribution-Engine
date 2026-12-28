"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonPrimary, selectClass } from "@/components/ui";

type Option = { id: string; name: string };
type CityOption = Option & { stateId: string };
type CollegeOption = Option & { stateId: string | null; cityId: string | null };

export default function AmbassadorProfileForm({
  initial,
  states,
  cities,
  colleges,
}: {
  initial: {
    displayName: string;
    stateId: string | null;
    cityId: string | null;
    collegeId: string | null;
    affiliation: string | null;
    publicProfileUrl: string | null;
  };
  states: Option[];
  cities: CityOption[];
  colleges: CollegeOption[];
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(initial.displayName);
  const [stateId, setStateId] = useState(initial.stateId ?? "");
  const [cityId, setCityId] = useState(initial.cityId ?? "");
  const [collegeId, setCollegeId] = useState(initial.collegeId ?? "");
  const [affiliation, setAffiliation] = useState(initial.affiliation ?? "");
  const [publicProfileUrl, setPublicProfileUrl] = useState(
    initial.publicProfileUrl ?? "",
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const cityOptions = stateId
    ? cities.filter((city) => city.stateId === stateId)
    : cities;
  const collegeOptions = colleges.filter((college) => {
    if (cityId) return college.cityId === cityId;
    if (stateId) return college.stateId === stateId;
    return true;
  });

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError(null);
    setMessage(null);
    try {
      const response = await fetch("/api/ambassador/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          stateId: stateId || null,
          cityId: cityId || null,
          collegeId: collegeId || null,
          affiliation: affiliation || null,
          publicProfileUrl: publicProfileUrl || null,
        }),
      });
      const body = (await response.json().catch(() => null)) as {
        error?: string;
      } | null;
      if (!response.ok) {
        setError(body?.error ?? "Could not save your profile.");
        return;
      }
      setMessage("Profile saved.");
      router.refresh();
    } catch {
      setError(
        "Could not save your profile. Check your connection and try again.",
      );
    } finally {
      setPending(false);
    }
  }

  const inputClass =
    "mt-1 block min-h-11 w-full min-w-0 rounded-xl border border-border bg-surface px-3 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
  const labelClass =
    "block text-xs font-semibold uppercase tracking-wide text-ink-muted";

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="profile-display-name" className={labelClass}>
          Display name
        </label>
        <input
          id="profile-display-name"
          type="text"
          required
          minLength={2}
          maxLength={120}
          aria-describedby={error ? "profile-error" : undefined}
          aria-invalid={error ? true : undefined}
          value={displayName}
          onChange={(event) => setDisplayName(event.target.value)}
          className={inputClass}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-state" className={labelClass}>
            State or union territory
          </label>
          <select
            id="profile-state"
            value={stateId}
            onChange={(event) => {
              setStateId(event.target.value);
              setCityId("");
              setCollegeId("");
            }}
            className={`mt-1 w-full ${selectClass}`}
          >
            <option value="">Not provided</option>
            {states.map((state) => (
              <option key={state.id} value={state.id}>
                {state.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="profile-city" className={labelClass}>
            City
          </label>
          <select
            id="profile-city"
            value={cityId}
            onChange={(event) => {
              setCityId(event.target.value);
              setCollegeId("");
            }}
            className={`mt-1 w-full ${selectClass}`}
          >
            <option value="">Not provided</option>
            {cityOptions.map((city) => (
              <option key={city.id} value={city.id}>
                {city.name}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-college" className={labelClass}>
            College or institution
          </label>
          <select
            id="profile-college"
            value={collegeId}
            onChange={(event) => setCollegeId(event.target.value)}
            className={`mt-1 w-full ${selectClass}`}
          >
            <option value="">Not provided</option>
            {collegeOptions.map((college) => (
              <option key={college.id} value={college.id}>
                {college.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="profile-affiliation" className={labelClass}>
            Course or affiliation
          </label>
          <input
            id="profile-affiliation"
            type="text"
            maxLength={160}
            placeholder="Computer Science, or your company"
            value={affiliation}
            onChange={(event) => setAffiliation(event.target.value)}
            className={inputClass}
          />
        </div>
      </div>
      <div>
        <label htmlFor="profile-url" className={labelClass}>
          Public profile URL
        </label>
        <input
          id="profile-url"
          type="url"
          maxLength={500}
          placeholder="https://github.com/your-handle"
          value={publicProfileUrl}
          onChange={(event) => setPublicProfileUrl(event.target.value)}
          className={inputClass}
        />
      </div>
      {error ? (
        <p
          id="profile-error"
          role="alert"
          className="rounded-md bg-error-bg px-3 py-2 text-sm text-error"
        >
          {error}
        </p>
      ) : null}
      {message ? (
        <p
          role="status"
          className="rounded-md bg-success-bg px-3 py-2 text-sm text-success"
        >
          {message}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className={buttonPrimary}>
        {pending ? "Saving..." : "Save profile"}
      </button>
    </form>
  );
}
