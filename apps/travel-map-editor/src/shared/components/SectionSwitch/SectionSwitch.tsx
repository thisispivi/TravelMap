import { SegmentedControl } from "@travelmap/ui/components/SegmentedControl/SegmentedControl";
import { useLanguage } from "@travelmap/ui/hooks/useLanguage";
import { ReactNode } from "react";
import { useNavigate } from "react-router";

import {
  SectionedTab,
  SectionId,
  TAB_SECTIONS,
} from "./SectionSwitch.sections";

/**
 * Properties accepted by the SectionSwitch component.
 * @property {SectionedTab} tab - The rail's tab the pages belong to
 * @property {SectionId} current - The page on screen
 */
interface SectionSwitchProps {
  tab: SectionedTab;
  current: SectionId;
}

/**
 * SectionSwitch component
 * Moves between the pages that share one tab of the rail, as the site's
 * journal pages do on a phone.
 * @component
 * @param {SectionSwitchProps} props - The switch props
 * @param {SectionedTab} props.tab - The rail's tab the pages belong to
 * @param {SectionId} props.current - The page on screen
 * @returns {ReactNode} The switch
 */
export function SectionSwitch({ tab, current }: SectionSwitchProps): ReactNode {
  const { t } = useLanguage(["editor"]);
  const navigate = useNavigate();
  const sections: readonly { id: SectionId; to: string }[] = TAB_SECTIONS[tab];

  return (
    <SegmentedControl
      id={`sections-${tab}`}
      label={t(`nav.${tab}`)}
      onChange={(id) => {
        const section = sections.find((candidate) => candidate.id === id);
        if (section) void navigate(section.to);
      }}
      options={sections.map(({ id }) => ({
        label: t(`sections.${id}`),
        value: id,
      }))}
      value={current}
    />
  );
}
