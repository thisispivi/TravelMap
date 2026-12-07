import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { formatDuration } from "@travelmap/ui/i18n/format";
import {
  Clock,
  Hourglass,
  Landmark,
  LucideIcon,
  MapPinned,
  Plane,
  Ship,
  TrainFront,
} from "lucide-react";
import { ReactNode } from "react";

import { useShowCity } from "../../hooks/useShowCity";
import { kilometresIn } from "../../lib/kilometres";
import { RecordHolder, RecordId, TravelRecord } from "../../lib/records";
import { stats } from "../../lib/stats";
import { PlaceNames } from "../PlaceNames/PlaceNames";
import { Record } from "../Record/Record";
import { StatTile } from "../StatTile/StatTile";

const RECORD_ICONS: { [id in RecordId]: LucideIcon } = {
  biggestZoneJump: Clock,
  furthestCity: MapPinned,
  longestFerry: Ship,
  longestFlight: Plane,
  longestLayover: Hourglass,
  longestOverland: TrainFront,
};

/**
 * Properties accepted by the TravelRecordRow component.
 * @property {TravelRecord} record - The record
 */
interface TravelRecordRowProps {
  record: TravelRecord;
}

/**
 * TravelRecordRow component
 * A computed record in words: the figure, who holds it, the runner-up beneath,
 * leading to the holder's place or trip.
 * @component
 * @param {TravelRecordRowProps} props - The row props
 * @param {TravelRecord} props.record - The record
 * @returns {ReactNode} The record row
 */
function TravelRecordRow({ record }: TravelRecordRowProps): ReactNode {
  const { id, unit, best, runnerUp } = record;
  const { t, currLanguage } = useLanguage(["home"]);
  const { showCity } = useShowCity();
  const Icon = RECORD_ICONS[id];

  /**
   * Prints a record's figure in its own unit.
   * @param {number} value - The figure
   * @returns {string} The figure in words
   */
  const figure = (value: number): string =>
    unit === "km" ? kilometresIn(value, currLanguage) : formatDuration(value);

  /**
   * Names who holds a record: the ride or layover, else the place, else the trip.
   * @param {RecordHolder} holder - The holder
   * @returns {string} Its name
   */
  const subject = (holder: RecordHolder): string =>
    holder.route
      ? holder.route
          .map((stop) => stop.getLocalizedName(currLanguage))
          .join(" → ")
      : (holder.city?.getLocalizedName(currLanguage) ??
        holder.trip?.getLocalizedTitle(currLanguage) ??
        "");

  const { city, trip } = best;

  return (
    <Record
      detail={
        <PlaceNames
          cities={best.route ?? (best.city ? [best.city] : [])}
          isRoute={(best.route?.length ?? 0) > 1}
        />
      }
      icon={<Icon aria-hidden="true" />}
      label={t(`stats.${id}`)}
      onPress={city ? () => showCity(city) : undefined}
      runnerUp={
        runnerUp
          ? `${t("stats.runnerUp")} · ${subject(runnerUp)} · ${figure(runnerUp.value)}`
          : undefined
      }
      to={trip && !city ? `/trip/${encodeURIComponent(trip.id)}` : undefined}
      value={figure(best.value)}
    />
  );
}

/**
 * RecordsTile component
 * One tile of the statistics bento: the few superlatives a chart cannot say
 * better, each a single ride, wait or place. One the dataset cannot support is
 * left out.
 * @component
 * @returns {ReactNode} The tile
 */
export function RecordsTile(): ReactNode {
  const { t } = useLanguage(["home"]);

  return (
    <StatTile area="records" title={t("stats.records")}>
      <ul className="stats-tile__records">
        {stats.records.map((record) => (
          <TravelRecordRow key={record.id} record={record} />
        ))}
        <Record
          icon={<Clock aria-hidden="true" />}
          label={t("stats.timezones")}
          value={String(stats.timezones)}
        />
        {stats.unesco > 0 ? (
          <Record
            icon={<Landmark aria-hidden="true" />}
            label={t("stats.unesco")}
            value={String(stats.unesco)}
          />
        ) : null}
      </ul>
    </StatTile>
  );
}
