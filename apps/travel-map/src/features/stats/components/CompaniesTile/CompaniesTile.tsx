import "./CompaniesTile.scss";

import { TransportModeIcon } from "@travelmap/ui/components/TransportModeIcon/TransportModeIcon";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode } from "react";

import { resolveCompany } from "@/data/companies";

import { stats } from "../../lib/stats";
import { CompanyGroup as CompanyGroupStat } from "../../lib/transport";
import { StatTile } from "../StatTile/StatTile";

/**
 * Properties accepted by the CompanyGroup component.
 * @property {CompanyGroupStat} group - The kind of transport and its companies
 */
interface CompanyGroupProps {
  group: CompanyGroupStat;
}

/**
 * CompanyGroup component
 * One kind of company under its own heading, each with its logo and how many
 * journeys it carried.
 * @component
 * @param {CompanyGroupProps} props - The group props
 * @param {CompanyGroupStat} props.group - The kind of transport and its companies
 * @returns {ReactNode} The group
 */
function CompanyGroup({ group }: CompanyGroupProps): ReactNode {
  const { t } = useLanguage(["home"]);
  const { companies, mode } = group;

  return (
    <section className="stats-tile__company-group">
      <h3 className="stats-tile__company-heading">
        <TransportModeIcon mode={mode} />
        {t(`stats.companyGroup.${mode}`)}
      </h3>
      <ul className="stats-tile__companies">
        {companies.slice(0, 12).map(({ company, count }) => {
          const { name, logo } = resolveCompany(company);
          return (
            <li className="stats-tile__company" key={company}>
              {logo ? (
                <img
                  alt=""
                  aria-hidden="true"
                  className="stats-tile__company-logo"
                  src={logo}
                />
              ) : (
                <span aria-hidden="true" className="stats-tile__company-logo" />
              )}
              <span className="stats-tile__company-name">{name}</span>
              <span className="stats-tile__company-count">×{count}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * CompaniesTile component
 * One tile of the statistics bento: the companies used, kept apart by what they
 * run, since a flight and a crossing are not rivals for the same place.
 * @component
 * @returns {ReactNode} The tile
 */
export function CompaniesTile(): ReactNode {
  const { t } = useLanguage(["home"]);

  return (
    <StatTile area="companies" title={t("stats.companies")}>
      <div className="stats-tile__company-groups">
        {stats.companies.map((group) => (
          <CompanyGroup group={group} key={group.mode} />
        ))}
      </div>
    </StatTile>
  );
}
