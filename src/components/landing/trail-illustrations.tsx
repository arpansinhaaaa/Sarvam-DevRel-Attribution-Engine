"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const blue = "var(--accent-1)";
const pink = "var(--accent-2)";
const gold = "var(--ds-gold)";
const white = "var(--ds-surface)";
const page = "var(--ds-page)";
const line = "var(--ds-border)";

const drawings: Record<string, ReactNode> = {
  sources: (
    <>
      <rect x="34" y="21" width="172" height="98" rx="12" fill={white} />
      <path d="M34 43h172m-153 56h53m-53-12h37" stroke={line} />
      <path d="M58 70h12l10-10h17m-16 10h25" stroke={blue} />
      <path
        d="M137 56h13v13h-13zm31 0h13v13h-13zm-31 31h13v13h-13zm31 0h5v6h8v7h-13zM156 76h9m-9 11v9"
        stroke={pink}
      />
    </>
  ),
  timeline: (
    <>
      <rect x="34" y="21" width="172" height="98" rx="12" fill={white} />
      <path d="M69 44v53" stroke={pink} strokeDasharray="2 5" />
      {[46, 70, 94].map((y, i) => (
        <g key={y}>
          <circle
            cx="69"
            cy={y}
            r="5"
            fill={white}
            stroke={i === 2 ? pink : blue}
          />
          <path d={`M88 ${y - 2}h${i % 2 ? 43 : 57}`} stroke={blue} />
          <path d={`M88 ${y + 6}h${64 + i * 9}`} stroke={line} />
        </g>
      ))}
    </>
  ),
  path: (
    <>
      <rect x="34" y="21" width="172" height="98" rx="12" fill={white} />
      <path
        d="M68 48c20 0 32 41 53 41s28-32 51-32"
        stroke={blue}
        strokeDasharray="2 5"
      />
      <circle cx="68" cy="48" r="10" fill={page} stroke={blue} />
      <circle cx="121" cy="89" r="10" fill={page} stroke={blue} />
      <circle cx="172" cy="57" r="13" fill={white} stroke={pink} />
      <path d="m166 57 4 4 7-8" stroke={pink} />
    </>
  ),
  graph: (
    <>
      <path
        d="M42 70h33m29-33 30 29m-30 37 30-29m29-4h35M88 48v43"
        stroke={blue}
        strokeDasharray="2 5"
      />
      {[
        [31, 70],
        [88, 36],
        [88, 104],
        [148, 70],
        [210, 70],
      ].map(([x, y], i) => (
        <g key={i} stroke={i === 3 ? pink : blue}>
          <circle cx={x} cy={y} r={i === 3 ? 17 : 13} fill={white} />
          <path d={`M${x - 4} ${y}h8m-4-4v8`} />
        </g>
      ))}
      <circle cx="148" cy="70" r="26" stroke={pink} strokeDasharray="2 5" />
    </>
  ),
  chart: (
    <>
      <path d="M40 29v82h164M40 55h164M40 83h164" stroke={line} />
      <path
        d="M63 111V81h20v30m18 0V60h20v51m18 0V70h20v41m18 0V36h20v75"
        fill={page}
        stroke={blue}
      />
      <path d="m67 65 45-22 37 7 38-27" stroke={pink} />
      <circle cx="187" cy="23" r="4" fill={white} stroke={pink} />
    </>
  ),
  report: (
    <>
      <path d="M76 21h65l24 24v73H76Z" fill={white} stroke={blue} />
      <path
        d="M141 21v24h24M91 56h41m-41 13h56m-56 13h43m-43 13h33"
        stroke={blue}
      />
      <circle cx="164" cy="101" r="15" fill={white} stroke={pink} />
      <path d="m157 101 5 5 8-9" stroke={pink} />
    </>
  ),
  integration: (
    <>
      <path
        d="M74 70h31m31 0h30m-46-16V34m0 52v19"
        stroke={blue}
        strokeDasharray="2 5"
      />
      {[
        [49, 57],
        [107, 57],
        [165, 57],
        [107, 18],
        [107, 98],
      ].map(([x, y], i) => (
        <g key={i} stroke={i === 1 ? pink : blue}>
          <rect x={x} y={y} width="26" height="26" rx="6" fill={white} />
          <path d={`M${x + 8} ${y + 13}h10m-5-5v10`} />
        </g>
      ))}
    </>
  ),
  events: (
    <>
      <path
        d="M49 42h142v15a12 12 0 0 0 0 24v15H49V81a12 12 0 0 0 0-24Z"
        fill={white}
        stroke={blue}
      />
      <path d="M149 47v44" stroke={gold} strokeDasharray="2 5" />
      <path d="M70 60h58m-58 17h40" stroke={blue} />
      <path
        d="m168 62 2 5 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1Z"
        stroke={gold}
      />
    </>
  ),
  content: (
    <>
      <rect x="47" y="25" width="146" height="91" rx="10" fill={white} stroke={blue} />
      <path d="M47 46h146m-68 17h49m-49 14h37m-37 14h42" stroke={blue} />
      <path d="m76 61 25 16-25 17Z" stroke={pink} />
      <circle cx="61" cy="36" r="2" fill={pink} stroke="none" />
    </>
  ),
  community: (
    <>
      <path
        d="M44 78v-5a30 30 0 0 1 60 0v5Zm92 0v-5a30 30 0 0 1 60 0v5Z"
        fill={white}
        stroke={blue}
      />
      <circle cx="74" cy="35" r="12" fill={white} stroke={blue} />
      <circle cx="166" cy="35" r="12" fill={white} stroke={blue} />
      <path d="M81 111v-7a39 39 0 0 1 78 0v7Z" fill={white} stroke={pink} />
      <circle cx="120" cy="58" r="16" fill={white} stroke={pink} />
    </>
  ),
  docs: (
    <>
      <path
        d="M119 45q-29-22-68-12v67q39-10 68 12 31-22 70-12V33q-39-10-70 12Zm0 0v67"
        fill={white}
        stroke={blue}
      />
      <path
        d="M67 51q18-2 37 8m-37 10q18-2 37 8m32-18q19-10 37-8m-37 26q19-10 37-8"
        stroke={gold}
      />
    </>
  ),
  geography: (
    <>
      <rect x="34" y="21" width="172" height="98" rx="12" fill={white} />
      <path
        d="M58 44h124M58 64h124M58 84h124M58 104h124M88 34v76M128 34v76M168 34v76"
        stroke={line}
      />
      <path
        d="M74 54h28v20H74zm40 20h28v20h-28zm40-20h28v20h-28z"
        fill={page}
        stroke={blue}
      />
      <circle cx="168" cy="84" r="7" fill={white} stroke={pink} />
    </>
  ),
  copilot: (
    <>
      <rect x="34" y="21" width="172" height="98" rx="12" fill={white} />
      <path d="M56 46h64m-64 16h92m-92 16h54" stroke={blue} />
      <path d="m150 42 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" stroke={pink} />
      <circle cx="72" cy="96" r="8" fill={page} stroke={blue} />
      <path d="M68 96h8m-4-4v8" stroke={blue} />
    </>
  ),
  documents: (
    <>
      <rect x="42" y="27" width="112" height="88" rx="10" fill={white} stroke={blue} />
      <path d="M42 47h112m-84 14h56m-56 14h42m-42 14h48" stroke={blue} />
      <circle cx="176" cy="88" r="18" fill={white} stroke={pink} />
      <path d="m168 88 6 6 10-11" stroke={pink} />
    </>
  ),
  studio: (
    <>
      <rect x="40" y="24" width="160" height="92" rx="10" fill={white} stroke={blue} />
      <path d="M40 46h160" stroke={line} />
      <path d="M62 66h44m-44 14h60m-60 14h36" stroke={blue} />
      <path d="m160 60 18 18-18 18-18-18Z" stroke={pink} />
      <circle cx="160" cy="78" r="5" fill={page} stroke={pink} />
    </>
  ),
  voice: (
    <>
      <rect x="104" y="24" width="32" height="58" rx="16" fill={white} stroke={blue} />
      <path d="M84 68a36 36 0 0 0 72 0M120 104v18m-22 0h44" stroke={blue} />
      <path d="M120 40v26" stroke={pink} strokeDasharray="2 5" />
    </>
  ),
  translate: (
    <>
      <circle cx="120" cy="70" r="42" fill={white} stroke={blue} />
      <path d="M78 70h84M120 28c14 14 14 70 0 84M120 28c-14 14-14 70 0 84" stroke={blue} />
      <path d="M156 96h28m-14-14v28" stroke={pink} />
    </>
  ),
  ambassadors: (
    <>
      <circle cx="88" cy="48" r="14" fill={white} stroke={blue} />
      <path d="M62 104v-8a26 26 0 0 1 52 0v8Z" fill={white} stroke={blue} />
      <circle cx="152" cy="48" r="14" fill={white} stroke={pink} />
      <path d="M126 104v-8a26 26 0 0 1 52 0v8Z" fill={white} stroke={pink} />
    </>
  ),
};

export function TrailArt({ name }: { name: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 140"
      className="block h-auto w-full"
      fill="none"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {drawings[name]}
    </svg>
  );
}

export function TrailIcon({ name }: { name: string }) {
  const shapes: Record<string, ReactNode> = {
    link: (
      <>
        <path d="M11 18l-2 2a4 4 0 0 1-6-6l5-5a4 4 0 0 1 6 0" />
        <path
          d="m13 6 2-2a4 4 0 0 1 6 6l-5 5a4 4 0 0 1-6 0"
          stroke={pink}
        />
      </>
    ),
    analytics: (
      <>
        <path d="M3 4v17h18" />
        <path d="m6 16 4-5 4 2 6-7m-4 0h4v4" stroke={pink} />
      </>
    ),
    reports: (
      <>
        <path d="M5 3h9l5 5v13H5Zm9 0v5h5" />
        <path d="M8 12h8m-8 4h6" stroke={pink} />
      </>
    ),
    integrations: (
      <>
        <path d="M8 4v5m8-5v5m-9 0h10v4a5 5 0 0 1-10 0Z" />
        <path d="M12 18v4M4 9h16" stroke={pink} />
      </>
    ),
    events: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M3 10h18M8 3v4M16 3v4" stroke={pink} />
      </>
    ),
    community: (
      <>
        <circle cx="9" cy="8" r="3" />
        <path d="M3 20a6 6 0 0 1 12 0" />
        <circle cx="17" cy="9" r="2.5" stroke={pink} />
        <path d="M15 20a5 5 0 0 1 6-4.5" stroke={pink} />
      </>
    ),
    geography: (
      <>
        <path d="M12 21s6-5.5 6-11a6 6 0 0 0-12 0c0 5.5 6 11 6 11z" />
        <circle cx="12" cy="10" r="2" stroke={pink} />
      </>
    ),
    copilot: (
      <>
        <path d="M12 3l2.2 5.3L20 10l-5.8 1.7L12 17l-2.2-5.3L4 10l5.8-1.7z" />
        <path
          d="M19 16l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"
          stroke={pink}
        />
      </>
    ),
    documents: (
      <>
        <path d="M7 3h7l4 4v14H7z" />
        <path d="M10 12h6M10 16h6M10 8h3" stroke={pink} />
      </>
    ),
    studio: (
      <>
        <path d="M4 17l1-4 9-9 4 4-9 9z" />
        <path d="M13 5l4 4" stroke={pink} />
      </>
    ),
    voice: (
      <>
        <rect x="9" y="3" width="6" height="12" rx="3" />
        <path d="M5 11v1a7 7 0 0 0 14 0v-1m-7 8v3m-3 0h6" stroke={pink} />
      </>
    ),
    translate: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path
          d="M3 12h18M12 3c4 4 4 14 0 18M12 3c-4 4-4 14 0 18"
          stroke={pink}
        />
      </>
    ),
  };
  return (
    <svg
      aria-hidden="true"
      width="32"
      height="32"
      viewBox="0 0 24 24"
      fill="none"
      stroke={blue}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {shapes[name]}
    </svg>
  );
}

const signups = [
  ["Zog", "zog@example.com", "Yes"],
  ["Bix", "bix@example.com", "Yes"],
  ["Pip", "pip@example.com", "No"],
  ["Nim", "nim@example.com", "Yes"],
  ["Fizz", "fizz@example.com", "No"],
] as const;

const windowShadow = "shadow-[0_14px_32px_#08092245]";

export function ProblemArt() {
  const figure = useRef<HTMLElement>(null);
  const [entered, setEntered] = useState(false);
  useEffect(() => {
    if (!figure.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setEntered(true);
        observer.disconnect();
      },
      { threshold: 0.2 },
    );
    observer.observe(figure.current);
    return () => observer.disconnect();
  }, []);

  const settle = entered
    ? "motion-safe:animate-[buildtrail-settle_520ms_ease-out_both]"
    : "";
  return (
    <figure
      ref={figure}
      aria-label="Example of disconnected meetup records"
      className="relative isolate mx-auto w-full max-w-[560px] px-1 pt-2 md:h-[420px] md:p-0"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 560 420"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 hidden size-full md:block"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      >
        <path
          className="text-[color-mix(in_srgb,var(--accent-1)_10%,white)]"
          strokeLinecap="round"
          strokeDasharray="1 6"
          d="M89 214q-28 19-18 43m12 15 8 13m125-59q27 29 63 26m18-5 18-8m147-128q75 4 68 47m-4 15-8 16m-163 145 16 5m13 5 22 12"
        />
        <path
          className="text-[color-mix(in_srgb,var(--accent-2)_18%,white)]"
          strokeLinecap="round"
          d="m66 264 7 7m0-7-7 7m216-20 7-7m-7 0 7 7m237-86 7 7m0-7-7 7"
        />
      </svg>

      <div
        className={`relative z-20 -rotate-2 overflow-hidden rounded-(--ds-radius-control) bg-surface text-ink md:absolute md:top-6 md:left-[3%] md:w-[80%] md:-rotate-5 ${windowShadow} ${settle}`}
      >
        <div className="flex items-center gap-2 border-b border-border bg-surface-muted px-3 py-2.5 sm:px-4">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4 shrink-0 text-(--ds-success)"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          >
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M3 10h18m-18 5h18M11 10v10" />
          </svg>
          <p
            id="example-sheet-title"
            className="min-w-0 break-all text-[14px] font-semibold"
          >
            meetup_signups_final_v3
          </p>
          <span
            aria-hidden="true"
            className="ml-auto hidden shrink-0 tracking-widest text-ink-muted sm:inline"
          >
            •••
          </span>
        </div>
        <table
          aria-labelledby="example-sheet-title"
          className="w-full table-fixed text-left text-[14px] leading-[1.35] [&_td]:px-1 [&_td]:py-1 [&_th]:px-1 [&_th]:py-1 md:[&_td]:px-2 md:[&_th]:px-1.5"
        >
          <colgroup>
            <col className="w-[15%]" />
            <col className="w-[40%]" />
            <col className="w-[24%]" />
            <col className="w-[21%]" />
          </colgroup>
          <thead className="border-b border-border bg-(--ds-success-bg) text-(--ds-success)">
            <tr>
              {["Name", "Email", "Attended", "Used API?"].map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="font-semibold last:text-center"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {signups.map(([name, email, attended]) => (
              <tr
                key={email}
                className="even:bg-[color-mix(in_srgb,var(--ds-page)_65%,transparent)]"
              >
                <td className="font-medium">{name}</td>
                <td className="wrap-anywhere text-ink-muted">{email}</td>
                <td>{attended}</td>
                <td className="bg-[color-mix(in_srgb,var(--accent-3)_30%,white)] text-center font-semibold">
                  ?
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div
        className={`absolute top-[218px] right-[3%] z-10 hidden w-[42%] rotate-5 rounded-(--ds-radius-control) bg-surface px-4 pt-4 pb-3 text-ink md:block ${windowShadow} ${settle} [animation-delay:85ms]`}
      >
        <div className="flex items-center gap-2 text-[13px] font-semibold text-(--accent-1)">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M6 3h12v18H6zm3 6h6m-6 4h6m-6 4h4" />
          </svg>
          Form responses
        </div>
        <p className="mt-0.5 [font-family:var(--ds-font-heading)] text-[18px] leading-[1.4] font-semibold">
          212 responses
        </p>
        <p className="mt-1 border-t border-border pt-1.5 text-[14px] font-semibold">
          Which college?
        </p>
        <ul className="mt-0.5 space-y-0.5 text-[14px] leading-[1.35] text-ink-muted">
          {["Moonbeam Tech", "Nova College", "Orbit Institute"].map((answer) => (
            <li key={answer} className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-1 shrink-0 rounded-full bg-brand"
              />
              {answer}
            </li>
          ))}
        </ul>
      </div>

      <ul
        aria-label="Chat messages"
        className={`absolute top-[249px] left-[3%] z-30 hidden w-[55%] max-w-[295px] -rotate-3 flex-col items-start gap-2 text-[14px] leading-[1.45] text-ink md:flex ${settle} [animation-delay:155ms]`}
      >
        <li
          className={`rounded-xl rounded-bl-sm bg-surface px-3 py-2 ${windowShadow}`}
        >
          Did anyone from Saturday actually try the API?
        </li>
        <li
          className={`ml-3 self-end rounded-xl rounded-br-sm bg-[color-mix(in_srgb,var(--accent-2)_18%,white)] px-3 py-2 ${windowShadow}`}
        >
          No idea, checking 3 sheets.
        </li>
      </ul>

      <figcaption
        className={`relative z-40 mt-1 mr-1 ml-auto w-fit max-w-[90%] rotate-3 rounded-sm bg-(--accent-3) px-4 py-3 [font-family:var(--ds-font-heading)] text-[18px] leading-[1.4] font-semibold text-ink md:absolute md:bottom-4 md:left-[12%] md:m-0 ${windowShadow} ${settle} [animation-delay:220ms]`}
      >
        500 attended. Who built?
      </figcaption>
    </figure>
  );
}
