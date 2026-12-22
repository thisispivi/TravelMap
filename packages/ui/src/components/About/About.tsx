import "./About.scss";

import {
  ArrowUpRight,
  Code,
  FolderGit2,
  LucideIcon,
  UserRound,
} from "lucide-react";
import { ReactNode } from "react";

import author from "../../assets/author.png";

/** Where a link of the About card leads; each has its own icon. */
type AboutLinkKind = "source" | "profile" | "author";

const LINKS: { [kind in AboutLinkKind]: { href: string; Icon: LucideIcon } } = {
  author: { href: "https://linktree.pivi.dev/", Icon: UserRound },
  profile: { href: "https://github.com/thisispivi", Icon: FolderGit2 },
  source: { href: "https://github.com/thisispivi/TravelMap", Icon: Code },
};

/**
 * Properties accepted by the About component.
 * @property {string} version - The released version, without its leading `v`
 * @property {string} [detail] - What else is known about this build
 * @property {string} madeBy - The translated sentence naming the author
 * @property {{ source: string; profile: string; author: string }} linkLabels - Translated link texts
 * @property {string} creditsTitle - The translated heading of the credits
 * @property {{ href: string; name: string; use: string }[]} credits - What the app is made of
 * @property {(name: string) => string} newTabLabel - Says a link opens in a new tab
 */
interface AboutProps {
  version: string;
  detail?: string;
  madeBy: string;
  linkLabels: { [kind in AboutLinkKind]: string };
  creditsTitle: string;
  credits: readonly { href: string; name: string; use: string }[];
  newTabLabel: (name: string) => string;
}

/**
 * About component
 * Who made TravelMap and what it is made of: the version linking to its release,
 * the author, the project's links and the credits. It credits the project, not
 * the site, so a fork still names the author and links the upstream repository.
 * @component
 * @param {AboutProps} props - The card props
 * @returns {ReactNode} The about card
 */
export function About({
  version,
  detail,
  madeBy,
  linkLabels,
  creditsTitle,
  credits,
  newTabLabel,
}: AboutProps): ReactNode {
  return (
    <div className="about">
      <div className="about__hero">
        <p className="about__name">
          TravelMap
          <a
            aria-label={newTabLabel(`v${version}`)}
            className="about__version"
            href={`${LINKS.source.href}/releases/tag/v${version}`}
            rel="noopener noreferrer"
            target="_blank"
          >
            v{version}
          </a>
        </p>
        {detail ? <p className="about__detail">{detail}</p> : null}
        <p className="about__author">
          <img alt="" className="about__avatar" src={author} />
          {madeBy}
        </p>
      </div>
      <ul className="about__list">
        {(Object.keys(LINKS) as AboutLinkKind[]).map((kind) => {
          const { href, Icon } = LINKS[kind];
          return (
            <li key={kind}>
              <a
                aria-label={newTabLabel(linkLabels[kind])}
                className="about__row"
                href={href}
                rel="noopener noreferrer"
                target="_blank"
              >
                <Icon aria-hidden="true" />
                {linkLabels[kind]}
              </a>
            </li>
          );
        })}
      </ul>
      <h3 className="about__heading">{creditsTitle}</h3>
      <ul className="about__list">
        {credits.map((credit) => (
          <li key={credit.name}>
            <a
              aria-label={newTabLabel(`${credit.name}: ${credit.use}`)}
              className="about__row"
              href={credit.href}
              rel="noopener noreferrer"
              target="_blank"
            >
              <span className="about__credit">
                <strong>{credit.name}</strong>
                <small>{credit.use}</small>
              </span>
              <ArrowUpRight aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
