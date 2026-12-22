import "./StayCard.scss";

import {
  addDays,
  daysBetween,
  IssueSeverity,
  TripLegJson,
  TripStayJson,
  WONDERS,
} from "@travelmap/core";
import { Button } from "@travelmap/ui/components/Button/Button";
import { CountryFlag } from "@travelmap/ui/components/CountryFlag/CountryFlag";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { MapPinPlus, Route, Trash2, X } from "lucide-react";
import { ReactNode } from "react";

import { resolveMediaUrl } from "@/data/dataset";
import { DatasetSnapshot } from "@/data/store";
import { Combobox } from "@/shared/components/Combobox/Combobox";
import { useConfirm } from "@/shared/components/ConfirmDialog/ConfirmDialog";
import { DatePicker } from "@/shared/components/DatePicker/DatePicker";
import { CheckboxField, NumberField } from "@/shared/components/Fields/Fields";
import { cityOptions } from "@/shared/lib/placeOptions";

import { formatStoryDays } from "../../lib/storyDates";
import { LegEditor } from "../LegEditor/LegEditor";
import { PhotosField } from "../PhotosField/PhotosField";
import { StoryChapter } from "../StoryChapter/StoryChapter";

/**
 * Properties accepted by the StayCard component.
 * @property {DatasetSnapshot} dataset - The current dataset
 * @property {TripStayJson} stay - Where the traveller slept
 * @property {number} number - The stay's number, the same as its pin on the map
 * @property {{ outing: number; leg: number } | undefined} openLeg - The day-trip ride whose form is open
 * @property {(stay: TripStayJson) => void} onChange - Edit callback
 * @property {() => void} onRemove - Removes the stay
 * @property {() => void} onAddDayTrip - Asks where a new day trip goes
 * @property {(outing: number) => void} onAddPlace - Asks for another place on a day trip
 * @property {(outing: number, leg: number | null) => void} onOpenLeg - Opens or closes a ride's form
 * @property {boolean} isOpen - Whether the stay's fields are showing
 * @property {() => void} onToggle - Opens or closes the stay
 * @property {ReactNode} [problems] - What is wrong with the stay
 * @property {IssueSeverity} [severity] - The worst of those problems
 */
interface StayCardProps {
  dataset: DatasetSnapshot;
  stay: TripStayJson;
  number: number;
  openLeg: { outing: number; leg: number } | undefined;
  onChange: (stay: TripStayJson) => void;
  onRemove: () => void;
  onAddDayTrip: () => void;
  onAddPlace: (outing: number) => void;
  onOpenLeg: (outing: number, leg: number | null) => void;
  isOpen: boolean;
  onToggle: () => void;
  problems?: ReactNode;
  severity?: IssueSeverity;
}

/**
 * StayCard component
 * A place slept in, drawn as the site's hotel pass: the city's picture,
 * then check-in, check-out and nights. Pressing it opens the fields in the
 * pass, edited the way a stay is remembered: which city, which night it
 * started, how many nights, its photos, and the day trips taken from it. The
 * check-out date is worked out from the nights.
 * @component
 * @param {StayCardProps} props - The card props
 * @param {DatasetSnapshot} props.dataset - The current dataset
 * @param {TripStayJson} props.stay - Where the traveller slept
 * @param {number} props.number - The stay's number, the same as its pin on the map
 * @param {{ outing: number; leg: number } | undefined} props.openLeg - The day-trip ride whose form is open
 * @param {(stay: TripStayJson) => void} props.onChange - Edit callback
 * @param {() => void} props.onRemove - Removes the stay
 * @param {() => void} props.onAddDayTrip - Asks where a new day trip goes
 * @param {(outing: number) => void} props.onAddPlace - Asks for another place on a day trip
 * @param {(outing: number, leg: number | null) => void} props.onOpenLeg - Opens or closes a ride's form
 * @param {boolean} props.isOpen - Whether the stay's fields are showing
 * @param {() => void} props.onToggle - Opens or closes the stay
 * @param {ReactNode} [props.problems] - What is wrong with the stay
 * @param {IssueSeverity} [props.severity] - The worst of those problems
 * @returns {ReactNode} The stay card
 */
export function StayCard({
  dataset,
  stay,
  number,
  openLeg,
  onChange,
  onRemove,
  onAddDayTrip,
  onAddPlace,
  onOpenLeg,
  isOpen,
  onToggle,
  problems,
  severity,
}: StayCardProps): ReactNode {
  const { t, currLanguage: lang } = useLanguage(["editor", "common"]);
  const nights = daysBetween(stay.checkIn, stay.checkOut);
  const cityJson = dataset.cities.find(
    ({ value }) => value.id === stay.cityId,
  )?.value;
  const city = cityJson?.name ?? stay.cityId;
  const outings = stay.outings ?? [];
  const wonders = stay.wonders ?? [];
  const { confirm, confirmDialog } = useConfirm();

  /**
   * Replaces one day trip's chain of rides.
   * @param {number} outing - Position of the day trip
   * @param {TripLegJson[]} legs - The new chain
   * @returns {void}
   */
  const setLegs = (outing: number, legs: TripLegJson[]): void =>
    onChange({
      ...stay,
      outings: legs.length
        ? outings.map((candidate, position) =>
            position === outing ? { ...candidate, legs } : candidate,
          )
        : outings.filter((_unused, position) => position !== outing),
    });

  return (
    <StoryChapter
      action={
        <>
          {/* Beside its button, since the body that would hold it only exists while the stay is open. */}
          {confirmDialog}
          <Button
            aria-label={t("story.removeStay", { city })}
            className="stay-card__remove"
            onClick={() =>
              confirm({
                confirmLabel: t("confirm.removeStay.action"),
                isDanger: true,
                message: t("confirm.removeStay.message"),
                onConfirm: onRemove,
                title: t("confirm.removeStay.title", { city }),
              })
            }
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </>
      }
      eyebrow={t("common:stay.nightsCount", { count: nights })}
      image={resolveMediaUrl(cityJson?.backgroundImages?.[0])}
      isOpen={isOpen}
      kind="stay"
      node={number}
      onToggle={onToggle}
      problems={problems}
      severity={severity}
      summary={
        <dl className="stay-card__facts">
          <div className="stay-card__fact">
            <dt className="stay-card__label">{t("common:stay.checkIn")}</dt>
            <dd className="stay-card__value">
              {formatStoryDays(stay.checkIn, stay.checkIn, lang)}
            </dd>
          </div>
          <div className="stay-card__fact">
            <dt className="stay-card__label">{t("common:stay.checkOut")}</dt>
            <dd className="stay-card__value">
              {formatStoryDays(stay.checkOut, stay.checkOut, lang)}
            </dd>
          </div>
          <div className="stay-card__fact stay-card__fact--nights">
            <dt className="stay-card__label">{t("common:stay.nights")}</dt>
            <dd className="stay-card__value stay-card__value--nights">
              {nights}
            </dd>
          </div>
          {outings.length > 0 ? (
            <p className="stay-card__trips">
              <Route aria-hidden="true" />
              {t("story.dayTripCount", { count: outings.length })}
            </p>
          ) : null}
        </dl>
      }
      title={
        <>
          {city}
          {cityJson ? (
            <CountryFlag
              className="stay-card__flag"
              countryId={cityJson.countryId}
            />
          ) : null}
        </>
      }
    >
      <div className="stay-card__fields">
        <Combobox
          label={t("stepFields.city")}
          onChange={(cityId) => onChange({ ...stay, cityId })}
          options={cityOptions(dataset)}
          value={stay.cityId}
        />
        <DatePicker
          label={t("story.checkIn")}
          onChange={(checkIn) =>
            checkIn
              ? onChange({
                  ...stay,
                  checkIn,
                  checkOut: addDays(checkIn, nights),
                })
              : undefined
          }
          value={stay.checkIn}
          withTime={false}
        />
        <NumberField
          label={t("story.howManyNights")}
          min={0}
          onChange={(next) =>
            onChange({ ...stay, checkOut: addDays(stay.checkIn, next ?? 0) })
          }
          value={nights}
        />
        <div className="editor-field">
          <span className="editor-field__label">{t("story.leftOn")}</span>
          <output className="stay-card__left-on">
            {formatStoryDays(stay.checkOut, stay.checkOut, lang)}
          </output>
        </div>
        {/* Only the wonders standing in the stay's own country are offered. */}
        {WONDERS.filter(
          ({ countryId }) => countryId === cityJson?.countryId,
        ).map(({ id }) => (
          <CheckboxField
            key={id}
            label={t("story.wonder", { name: t(`common:wonders.${id}`) })}
            onChange={(isSeen) => {
              const next = isSeen
                ? [...wonders, id]
                : wonders.filter((wonder) => wonder !== id);
              onChange({ ...stay, wonders: next.length ? next : undefined });
            }}
            value={wonders.includes(id)}
          />
        ))}
      </div>
      <PhotosField
        dataset={dataset}
        onChange={(photoPath) => onChange({ ...stay, photoPath })}
        onRangeChange={(photoRange) => onChange({ ...stay, photoRange })}
        photoPath={stay.photoPath}
        photoRange={stay.photoRange}
        visit={{
          cityId: stay.cityId,
          eDate: stay.checkOut,
          sDate: stay.checkIn,
        }}
      />

      {outings.length > 0 ? (
        <h4 className="stay-card__subheading">{t("story.dayTrips")}</h4>
      ) : null}
      {outings.map((outing, outingIndex) => (
        <div
          className="stay-card__outing"
          key={`${outing.date}-${outingIndex}`}
        >
          <div className="stay-card__outing-header">
            <span className="stay-card__outing-title">
              {formatStoryDays(outing.date, outing.date, lang)} ·{" "}
              {t("common:stay.dayTrip")}
            </span>
            <DatePicker
              label={t("story.dayTripDate")}
              onChange={(date) =>
                date
                  ? onChange({
                      ...stay,
                      outings: outings.map((candidate, position) =>
                        position === outingIndex
                          ? { ...candidate, date }
                          : candidate,
                      ),
                    })
                  : undefined
              }
              value={outing.date}
              withTime={false}
            />
            <Button
              aria-label={t("story.removeDayTrip")}
              className="stay-card__remove"
              onClick={() =>
                confirm({
                  confirmLabel: t("confirm.removeDayTrip.action"),
                  isDanger: true,
                  message: t("confirm.removeDayTrip.message"),
                  onConfirm: () => setLegs(outingIndex, []),
                  title: t("confirm.removeDayTrip.title", {
                    date: outing.date,
                  }),
                })
              }
            >
              <X aria-hidden="true" />
            </Button>
          </div>
          <ol className="stay-card__legs">
            {outing.legs.map((leg, legIndex) => (
              <LegEditor
                dataset={dataset}
                date={outing.date}
                fromId={
                  legIndex === 0 ? stay.cityId : outing.legs[legIndex - 1].toId
                }
                isDayTrip
                isOpen={Boolean(
                  openLeg?.outing === outingIndex && openLeg.leg === legIndex,
                )}
                isReturn={Boolean(
                  legIndex === outing.legs.length - 1 &&
                  leg.toId === stay.cityId,
                )}
                key={`${leg.toId}-${legIndex}`}
                leg={leg}
                onChange={(next) =>
                  setLegs(
                    outingIndex,
                    outing.legs.map((candidate, position) =>
                      position === legIndex ? next : candidate,
                    ),
                  )
                }
                onRemove={() =>
                  setLegs(
                    outingIndex,
                    outing.legs.filter(
                      (_unused, position) => position !== legIndex,
                    ),
                  )
                }
                onToggle={() =>
                  onOpenLeg(
                    outingIndex,
                    openLeg?.outing === outingIndex && openLeg.leg === legIndex
                      ? null
                      : legIndex,
                  )
                }
              />
            ))}
          </ol>
          <Button
            className="stay-card__add"
            onClick={() => onAddPlace(outingIndex)}
          >
            <MapPinPlus aria-hidden="true" />
            {t("story.addPlaceToDayTrip")}
          </Button>
        </div>
      ))}

      <Button className="stay-card__add" onClick={onAddDayTrip}>
        <Route aria-hidden="true" />
        {t("story.addDayTrip", { city })}
      </Button>
    </StoryChapter>
  );
}
