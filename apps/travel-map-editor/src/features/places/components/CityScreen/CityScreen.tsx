import { CityJson, walkTripLegs } from "@travelmap/core";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode, useState } from "react";
import { useNavigate } from "react-router";

import { cityPath } from "@/data/paths";
import { snapshotBeforeChange } from "@/data/snapshots";
import { DataFile, deleteDocument, moveDocument } from "@/data/store";
import { Combobox } from "@/shared/components/Combobox/Combobox";
import {
  CheckboxField,
  NumberField,
  StringListField,
} from "@/shared/components/Fields/Fields";
import { LocalizedNames } from "@/shared/components/LocalizedNames/LocalizedNames";
import { PlaceImport } from "@/shared/components/PlaceImport/PlaceImport";
import { useMapScene } from "@/shared/context/MapScene.context";
import { useDataset } from "@/shared/hooks/useDataset";
import { isUnsaved } from "@/shared/lib/jsonEquality";
import {
  countryOptions,
  flagIconUrl,
  timeZoneOptions,
} from "@/shared/lib/placeOptions";

import { CityBackgroundPicker } from "../CityBackgroundPicker/CityBackgroundPicker";
import { DocumentScreen } from "../DocumentScreen/DocumentScreen";

/**
 * CityScreen component
 * Edits one city. Moving a city to another country also moves its file,
 * because the country id is part of the dataset path.
 * @component
 * @param {CityScreenProps} props
 * @param {DataFile<CityJson>} props.file - City source file
 * @returns {ReactNode} The city editor screen
 */
export function CityScreen({ file }: CityScreenProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const dataset = useDataset();
  const navigate = useNavigate();
  /*
   * A draft of the saved document: edits stay here until they are saved, and
   * the route keys this screen by file, so opening another file starts fresh.
   */
  const [value, setValue] = useState(() => file.value);
  const [incomplete, setIncomplete] = useState<
    [number | undefined, number | undefined] | null
  >(null);
  const [longitude, latitude] = incomplete ?? value.coordinates;

  function changeCoordinates(
    lon: number | undefined,
    lat: number | undefined,
  ): void {
    if (lon === undefined || lat === undefined) {
      setIncomplete([lon, lat]);
      return;
    }
    setIncomplete(null);
    setValue((current) => ({ ...current, coordinates: [lon, lat] }));
  }

  const isDirty = isUnsaved(file.path, value, file.value);
  const dependents = dataset.trips.filter(
    ({ value: trip }) =>
      trip.originCityId === file.value.id ||
      trip.steps.some(
        (step) => step.type === "stay" && step.cityId === file.value.id,
      ) ||
      walkTripLegs(trip).some(
        ({ leg }) =>
          leg.toId === file.value.id ||
          [...(leg.viaIds ?? []), ...(leg.ferry?.viaIds ?? [])].some(
            (via) => via === file.value.id,
          ),
      ),
  );
  /* The city sits on the shared map among its neighbours; a press moves it. */
  useMapScene(
    {
      frame: [value.coordinates],
      pins: [
        ...dataset.cities
          .filter(({ value: other }) => other.id !== file.value.id)
          .map(({ value: other }) => ({
            coordinates: other.coordinates,
            id: other.id,
            label: other.name,
            tone: "candidate" as const,
          })),
        {
          coordinates: value.coordinates,
          id: file.value.id,
          label: value.name,
          tone: "place" as const,
        },
      ],
      routes: [],
      selectedId: file.value.id,
    },
    {
      onPick: ([lon, lat]) =>
        changeCoordinates(Number(lon.toFixed(5)), Number(lat.toFixed(5))),
      onSelect: (id) =>
        id === file.value.id
          ? undefined
          : void navigate(`/places/cities/${encodeURIComponent(id)}`),
    },
  );
  const problems = [
    ...(incomplete ? [t("cityScreen.coordinatesRequired")] : []),
    ...(value.name.trim() ? [] : [t("cityScreen.nameRequired")]),
    ...(value.timeZone.trim() ? [] : [t("cityScreen.timezoneRequired")]),
  ];

  /**
   * Saves the city, relocating its file when the owning country changed.
   * @returns {Promise<void>} Completion after the write
   */
  async function handleSave(): Promise<void> {
    await moveDocument(file.path, cityPath(value.countryId, value.id), value);
  }

  /**
   * Removes the city document and returns to the library.
   * @returns {Promise<void>} Completion after the delete
   */
  async function handleDelete(): Promise<void> {
    await snapshotBeforeChange(`before deleting ${file.path}`);
    await deleteDocument(file.path);
    await navigate("/places");
  }
  return (
    <DocumentScreen
      backLabel={t("nav.places")}
      backTo="/places"
      deletedMessage={t("toast.cityDeleted")}
      isDirty={isDirty}
      onDelete={dependents.length === 0 ? handleDelete : undefined}
      onSave={handleSave}
      path={file.path}
      problems={problems}
      savedMessage={t("toast.citySaved")}
      title={file.value.name}
      titleIconUrl={flagIconUrl(value.countryId)}
      value={value}
    >
      <section className="editor-panel">
        <h2 className="editor-panel__legend">{t("cityScreen.position")}</h2>
        <PlaceImport
          onImport={(place) => changeCoordinates(...place.coordinates)}
        />
        <p className="editor-panel__hint editor__map-hint">
          {t("cityScreen.pickOnMap")}
        </p>
        <div className="editor-panel__row">
          <NumberField
            label={t("cityScreen.longitude")}
            onChange={(next) => changeCoordinates(next, latitude)}
            step="any"
            value={longitude}
          />
          <NumberField
            label={t("cityScreen.latitude")}
            onChange={(next) => changeCoordinates(longitude, next)}
            step="any"
            value={latitude}
          />
        </div>
      </section>
      <section className="editor-panel">
        <h2 className="editor-panel__legend">{t("cityScreen.names")}</h2>
        <LocalizedNames
          canonicalHint={t("cityScreen.namesHint")}
          label={t("cityScreen.name")}
          onChange={(names) => setValue({ ...value, ...names })}
          value={value}
        />
      </section>
      <section className="editor-panel">
        <h2 className="editor-panel__legend">{t("cityScreen.details")}</h2>
        <div className="editor-panel__row">
          <Combobox
            label={t("cityScreen.country")}
            onChange={(countryId) => setValue({ ...value, countryId })}
            options={countryOptions()}
            value={value.countryId}
          />
          <Combobox
            hint={t("cityScreen.timezoneHint")}
            label={t("cityScreen.timezone")}
            onChange={(timeZone) => setValue({ ...value, timeZone })}
            options={timeZoneOptions()}
            value={value.timeZone}
          />
        </div>
        <div className="editor-panel__row">
          <NumberField
            hint={t("cityScreen.populationHint")}
            label={t("cityScreen.population")}
            min={0}
            onChange={(population) => setValue({ ...value, population })}
            value={value.population}
          />
          <NumberField
            label={t("cityScreen.minMarkerScale")}
            min={0}
            onChange={(minMarkerScale) =>
              setValue({ ...value, minMarkerScale })
            }
            step="any"
            value={value.minMarkerScale}
          />
        </div>
        <CheckboxField
          label={t("cityScreen.formerHome")}
          onChange={(isLived) => setValue({ ...value, isLived })}
          value={value.isLived}
        />
      </section>
      <section className="editor-panel">
        <h2 className="editor-panel__legend">
          {t("cityScreen.backgroundImages")}
        </h2>
        <p className="editor-panel__hint">
          {t("cityScreen.placesBackgroundHint")}
        </p>
        <CityBackgroundPicker
          cityId={value.id}
          dataset={dataset}
          key={value.id}
          onChange={(backgroundImages) =>
            setValue({ ...value, backgroundImages })
          }
          value={value.backgroundImages}
        />
        <StringListField
          hint={t("cityScreen.pathsHint")}
          label={t("cityScreen.paths")}
          onChange={(backgroundImages) =>
            setValue({
              ...value,
              backgroundImages:
                backgroundImages.length > 0 ? backgroundImages : undefined,
            })
          }
          value={value.backgroundImages}
        />
        {dependents.length > 0 ? (
          <p className="editor-panel__hint">
            {t("cityScreen.cannotDelete", { count: dependents.length })}
          </p>
        ) : null}
      </section>
    </DocumentScreen>
  );
}

/**
 * Props for CityScreen.
 * @property {DataFile<CityJson>} file - City source file
 */
interface CityScreenProps {
  file: DataFile<CityJson>;
}
