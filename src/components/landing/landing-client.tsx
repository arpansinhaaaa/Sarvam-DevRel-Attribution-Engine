"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  DEMO_URL,
  Icon,
  Pill,
  brandSoft,
  cardType,
  controlType,
  floatingCard,
  labelType,
  navLink,
  panel,
  primary,
  secondary,
  textButton,
} from "./landing-ui";

const funnel = [
  ["Acquired", 100],
  ["API call", 30],
  ["Repeated", 18],
] as const;

export function HeroPhoto() {
  const [photoUnavailable, setPhotoUnavailable] = useState(false);
  return (
    <div className="relative min-h-[344px] sm:min-h-[424px] lg:min-h-0">
      <svg aria-hidden="true" className="pointer-events-none absolute size-0">
        <defs>
          <clipPath id="home-meetup-curve" clipPathUnits="objectBoundingBox">
            <path d="M.26 0H1V.88C.93 .94 .83 .98 .70 .97C.55 .96 .52 .84 .38 .85C.24 .86 .17 .95 .07 .85C-.02 .76 .006 .64 .095 .52C.18 .40 .32 .32 .33 .20C.34 .10 .28 .06 .26 0Z" />
          </clipPath>
        </defs>
      </svg>
      <div className="absolute inset-0 overflow-hidden bg-[color-mix(in_srgb,var(--accent-1)_10%,white)] [clip-path:url(#home-meetup-curve)]">
        {photoUnavailable ? (
          <div
            className={`flex h-full items-center justify-center bg-(--ds-neutral-bg) pr-4 pl-[22%] text-ink-muted ${labelType}`}
          >
            hero-meetup.webp
          </div>
        ) : (
          <Image
            src="/hero-meetup.webp"
            alt="Developers sharing ideas around a table of laptops at a community workshop"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-[center_42%]"
            priority
            fetchPriority="high"
            onError={() => setPhotoUnavailable(true)}
          />
        )}
      </div>
      <div
        className={`${floatingCard} top-[39%] left-3 hidden w-[min(300px,58%)] lg:block`}
      >
        <div className="flex items-center justify-between gap-2">
          <p className={cardType}>Campaign checklist</p>
          <Pill tone="neutral">Illustrative</Pill>
        </div>
        <ul className={`mt-3 divide-y divide-border ${labelType}`}>
          {["Add source", "Connect integration", "Send test event"].map(
            (item) => (
              <li key={item} className="flex items-center gap-2.5 py-2">
                <Icon name="check" size={20} tone="green" />
                <span>{item}</span>
                <span className="sr-only"> — done</span>
              </li>
            ),
          )}
        </ul>
      </div>
      <div
        className={`${floatingCard} top-[16%] right-[7%] hidden w-[min(250px,46%)] lg:block`}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <p
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${brandSoft} ${labelType}`}
          >
            <Icon name="campaigns" size={14} tone="brand" /> Workshop
          </p>
          <Pill tone="neutral">Sample</Pill>
        </div>
        <div className="mt-2 flex items-center gap-3">
          <p className={cardType}>API Quickstart Launch</p>
          <Image
            src="/atlas-demo-qr.svg"
            alt=""
            width={40}
            height={40}
            className="size-10 shrink-0"
            aria-hidden="true"
            unoptimized
          />
        </div>
      </div>
      <div
        className={`${floatingCard} right-5 bottom-8 w-[min(340px,calc(100%-2.5rem))] lg:right-[7%]`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className={cardType}>Developer funnel</p>
          <span
            className={`rounded-full px-2 py-1 font-semibold ${brandSoft} ${labelType}`}
          >
            Illustrative
          </span>
        </div>
        <dl className="mt-3 space-y-2">
          {funnel.map(([label, value]) => (
            <div key={label}>
              <div
                className={`flex items-center justify-between gap-2 ${labelType}`}
              >
                <dt className="text-ink-muted">{label}</dt>
                <dd className="[font-family:var(--ds-font-heading)] font-semibold">
                  {value}
                </dd>
              </div>
              <div
                aria-hidden="true"
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--accent-1)_10%,white)]"
              >
                <div
                  className="h-full rounded-full bg-brand"
                  style={{ width: `${value}%` }}
                />
              </div>
            </div>
          ))}
        </dl>
        <p className={`mt-3 text-ink-muted ${labelType}`}>
          Demo data · not connected sources show Not connected.
        </p>
      </div>
    </div>
  );
}

export function Photo({
  filename,
  alt,
  className = "",
  imageClass = "",
  sizes = "(min-width: 1024px) 50vw, 100vw",
}: {
  filename: string;
  alt: string;
  className?: string;
  imageClass?: string;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = filename.startsWith("/") ? filename : `/${filename}`;
  return (
    <div
      className={`relative overflow-hidden bg-(--ds-neutral-bg) text-ink-muted ${className}`}
    >
      {failed ? (
        <div className="absolute inset-0 grid place-content-center p-3 text-center text-[13px] leading-[1.6]">
          <span className="break-all">{filename.replace(/^\//, "")}</span>
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          sizes={sizes}
          className={`object-cover ${imageClass}`}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}

export function MobileMenu({
  links,
}: {
  links: ReadonlyArray<readonly [string, string]>;
}) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="relative ml-auto lg:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="landing-mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        onClick={() => setOpen((value) => !value)}
        className={`${secondary} min-h-11 px-3`}
      >
        <Icon name={open ? "error" : "menu"} size={18} />
      </button>
      {open ? (
        <div
          id="landing-mobile-menu"
          className={`${panel} absolute top-full right-0 z-30 mt-2 w-[min(20rem,calc(100vw-2.5rem))] p-3`}
        >
          <nav aria-label="Mobile navigation" className="flex flex-col">
            {links.map(([name, hash]) => (
              <a
                key={hash}
                href={hash}
                onClick={() => setOpen(false)}
                className={`${navLink} ${controlType}`}
              >
                {name}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className={`${textButton} ${controlType}`}
            >
              Sign in
            </Link>
            <a
              href={DEMO_URL}
              target="_blank"
              rel="noreferrer"
              onClick={() => setOpen(false)}
              className={`${textButton} ${controlType}`}
            >
              <Icon name="play" size={16} tone="brand" />
              Watch demo
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
            <Link
              href="/signup"
              onClick={() => setOpen(false)}
              className={`${primary} ${controlType}`}
            >
              Create workspace
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
