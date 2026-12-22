import "./About.scss";

import { ReactNode, useId } from "react";

import author from "../../assets/author.png";
import logo from "../../assets/logo.png";
import { useLanguage } from "../../hooks/useLanguage";
import { formatDateMedium } from "../../i18n/date";

const REPOSITORY = "https://github.com/thisispivi/TravelMap";

const LINKS = [
  { href: "https://map.pivi.dev/", id: "liveDemo" },
  { href: REPOSITORY, id: "source" },
  { href: "https://github.com/thisispivi", id: "githubProfile" },
  { href: "https://linktree.pivi.dev/", id: "author" },
] as const;

/*
 * What the project is made of. The map has no tile source, so nothing from
 * OpenStreetMap.
 */
const CREDITS = [
  {
    href: "https://github.com/jdecked/twemoji",
    id: "creditTwemoji",
    name: "Twemoji",
  },
  {
    href: "https://www.naturalearthdata.com",
    id: "creditNaturalEarth",
    name: "Natural Earth",
  },
  {
    href: "https://maplibre.org",
    id: "creditMapLibre",
    name: "MapLibre GL JS",
  },
  { href: "https://lucide.dev/license", id: "creditLucide", name: "Lucide" },
  {
    href: "https://fonts.google.com/specimen/Google+Sans+Flex",
    id: "creditGoogleSans",
    name: "Google Sans Flex",
  },
  {
    href: "https://data.unesco.org/explore/dataset/whc001",
    id: "creditUnesco",
    name: "UNESCO DataHub",
  },
] as const;

/**
 * Properties accepted by the About component.
 * @property {string} version - The released version, without its leading `v`
 * @property {string} [commit] - The short commit, unknown without `.git`
 * @property {string} date - The build's ISO instant
 */
interface AboutProps {
  version: string;
  commit?: string;
  date: string;
}

/**
 * About component
 * Who made TravelMap and what it is made of, the same in both apps: the version
 * linking to its release, the author, the project's links and the credits. It
 * credits the project, not the site, so a fork still names the author and links
 * the upstream repository.
 * @component
 * @param {AboutProps} props - The build's facts
 * @param {string} props.version - The released version, without its leading `v`
 * @param {string} [props.commit] - The short commit, unknown without `.git`
 * @param {string} props.date - The build's ISO instant
 * @returns {ReactNode} What the About card holds
 */
export function About({ version, commit, date }: AboutProps): ReactNode {
  const { t, currLanguage } = useLanguage(["common"]);
  const creditsId = useId();

  /** The attributes every link here shares. */
  const external = { rel: "noopener noreferrer", target: "_blank" };

  return (
    <div className="about">
      <div className="about__project">
        <img alt="" className="about__logo" src={logo} />
        <div>
          <p className="about__name">TravelMap</p>
          <p className="about__build">
            <a
              {...external}
              aria-label={t("about.opensInNewTab", { name: `v${version}` })}
              className="about__link"
              href={`${REPOSITORY}/releases/tag/v${version}`}
            >
              v{version}
            </a>
            {[commit, formatDateMedium(date, currLanguage)]
              .filter(Boolean)
              .map((fact) => ` · ${fact}`)}
          </p>
        </div>
      </div>
      <p className="about__author">
        <img alt="" className="about__avatar" src={author} />
        {t("about.madeBy", { name: "Andrea Piras (Pivi)" })}
      </p>
      <ul className="about__links">
        {LINKS.map(({ href, id }) => (
          <li key={id}>
            <a
              {...external}
              aria-label={t("about.opensInNewTab", { name: t(`about.${id}`) })}
              className="about__link"
              href={href}
            >
              {t(`about.${id}`)}
            </a>
          </li>
        ))}
      </ul>
      <p className="about__heading" id={creditsId}>
        {t("about.credits")}
      </p>
      <ul aria-labelledby={creditsId} className="about__credits">
        {CREDITS.map(({ href, id, name }) => (
          <li className="about__credit" key={id}>
            <a
              {...external}
              aria-label={t("about.opensInNewTab", { name })}
              className="about__link"
              href={href}
            >
              {name}
            </a>
            <span className="about__use">{t(`about.${id}`)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
