export function MeetupArt() {
  const ink = "var(--ds-muted)";
  const white = "var(--ds-surface)";
  const page = "var(--ds-page)";
  const blue = "var(--accent-1)";
  return (
    <svg
      viewBox="0 0 600 260"
      role="img"
      aria-labelledby="meetup-art-title"
      className="block h-auto w-full"
    >
      <title id="meetup-art-title">
        A speaker presents an outcome funnel to developers working together on
        laptops at a meetup.
      </title>
      <rect x="12" y="12" width="576" height="236" rx="20" fill={page} />
      <g
        fill={white}
        stroke={ink}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="214" y="33" width="225" height="119" rx="12" />
        <path d="M214 57h225m-183 23h42m-42 18h28m-28 18h18" fill="none" />
        <circle cx="229" cy="45" r="2" fill={blue} stroke="none" />
        <circle cx="239" cy="45" r="2" fill="var(--accent-2)" stroke="none" />
        <circle cx="249" cy="45" r="2" fill="var(--accent-3)" stroke="none" />
        <path
          d="M316 75h89l-9 13h-71Zm11 20h67l-9 13h-49Zm12 20h43l-9 13h-25Z"
          fill={blue}
          stroke="none"
        />
        <path d="M64 214h480M87 181h421l25 33H68Z" />
        <path
          d="M106 180v-49q0-17 20-24l15-3 17 5q13 6 20 20l13 2 31-23 8 10-34 31q-6 4-13 1l-17-5v35"
          fill={page}
        />
        <circle cx="141" cy="84" r="22" />
        <path
          d="M119 87q-7-20 10-27 24-8 34 10-13 2-20-4-7 15-24 14Zm17 7q5 4 10 0m-19 40v39"
          fill="none"
        />
        <path
          d="M187 183v-21q0-17 18-23l12-2 16 5q14 6 14 22v19"
          fill={page}
        />
        <circle cx="216" cy="122" r="18" />
        <path
          d="M198 126q-7-17 8-24 23-9 29 9-12 3-18-2-6 9-19 9m13 13q4 3 8 0"
          fill="none"
        />
        <path d="M224 164h59l-7 31h-61Zm-18 31h71v5h-71Z" />
        <path
          d="m244 175-5 5 5 4m9-9 5 5-5 4"
          fill="none"
          stroke={blue}
        />
        <path
          d="M350 184v-23q0-16 17-24l16-3 15 6q16 7 16 22v22"
          fill={page}
        />
        <circle cx="382" cy="119" r="18" />
        <path
          d="M364 123q-7-13 3-21 22-11 34 7-14 2-20-3-5 8-17 9m14 13q5 3 9-1"
          fill="none"
        />
        <path d="M366 164h59l8 31h-58Zm8 31h68v5h-68Z" />
        <path
          d="m395 175-5 5 5 4m9-9 5 5-5 4"
          fill="none"
          stroke={blue}
        />
        <path
          d="M458 185v-42q0-18 19-26l12-3 20 5q17 7 17 26v40"
          fill={page}
        />
        <circle cx="490" cy="95" r="22" />
        <path
          d="M468 98q-9-17 4-27 20-15 40 7l-7 11q-9-2-16-10-7 10-21 10m17 15q5 3 9 0m-16 17 12 25 13-25"
          fill="none"
        />
        <rect x="483" y="145" width="15" height="18" rx="3" fill="var(--accent-3)" />
        <path d="M487 152h7" />
      </g>
      <g fill={ink}>
        <circle cx="135" cy="85" r="1.2" />
        <circle cx="149" cy="84" r="1.2" />
        <circle cx="212" cy="122" r="1.2" />
        <circle cx="221" cy="122" r="1.2" />
        <circle cx="377" cy="120" r="1.2" />
        <circle cx="387" cy="120" r="1.2" />
        <circle cx="484" cy="95" r="1.2" />
        <circle cx="497" cy="95" r="1.2" />
      </g>
      <circle cx="67" cy="89" r="4" fill="var(--accent-2)" />
      <circle cx="536" cy="59" r="4" fill="var(--accent-3)" />
    </svg>
  );
}
